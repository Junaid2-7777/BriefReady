import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { reviewIntake } from '../src/core/relevance.ts';
import type { RelevanceRef } from '../src/core/intake.ts';
import type { CandidateRecord, Review, Source } from '../src/core/model.ts';
import * as projection from '../src/core/projections.ts';
import { parseIntake } from '../src/server/extract.ts';
import { sha256, type CorpusCase } from './corpus-v2-keys.ts';

const corpus = 'benchmarks/corpus/v2/';
const r2Commit = 'b9d4bc4eddfb646e257c28da759895afea1e09ce';
const witnesses = new Set(['D01-M', 'D01-X', 'D02-A', 'D07-A', 'D07-B', 'D08-A', 'D08-B']);
const source = (row: CorpusCase): Source => ({ id: row.id, text: row.source, revision: 1, kind: 'request' });

function record(id: string, text: string): CandidateRecord {
  return {
    id, statement: text, quote: text, context: text, type: 'deliverable', commitment: 'required',
    actor: null, quantity: null, phase: null, guard: null, field: null, question: null,
    reason: 'Synthetic verifier probe.', affects: [], alternatives: [],
  };
}

// Use independently specified source clauses for ordinary work. Intentionally submit a
// misleading candidate at four boundaries to test whether the checker trusts it.
export function probes(row: CorpusCase) {
  const records = row.atoms.map(([id, , text]): CandidateRecord => {
    const { actor, quantity, phase, guard, type } = row.atomKeys[id];
    if (row.stem === 'D07' && id === 'packet') {
      return { ...record(id, 'Print 12 seed packets.'), quantity }; // Omit the next sentence.
    }
    if (row.stem === 'D02' && id === 'alerts') {
      return { ...record(id, 'Enable reorder alerts.'), quote: 'reorder alerts', context: text, type: 'feature' };
    }
    const commitment = type === 'exclusion' ? 'excluded' : guard ? 'conditional' : 'required';
    return { ...record(id, text), actor, quantity, phase, guard, type, commitment };
  });
  const relevance: RelevanceRef[] = [];
  if (records.length) relevance.push({ role: 'project_ask', quote: records[0].quote!, context: null });
  for (const [id, kind, question, text] of row.open) {
    if (row.stem === 'D08' && id === 'replay') {
      records.push({ ...record(id, 'Publish a replay.'), quote: 'publish a replay', context: text });
      continue;
    }
    records.push({
      ...record(id, text ?? question), type: 'workflow', field: id, commitment: kind === 'missing' ? 'missing' : 'undecided',
      question, quote: text, context: text, affects: [records[0].id],
    });
  }
  for (const { start, end } of row.unrelated) {
    const text = row.source.slice(start, end);
    relevance.push({ role: 'unrelated_ask', quote: text, context: text });
    // Model wrongly proposes the personal question as project work.
    records.push(record('personal', text));
  }
  return { records, relevance };
}

type View = {
  outcome: string;
  defects: string[];
  evidence: number;
  lines: ReturnType<typeof projection.derive>['lines'];
  questions: string[];
  brief: string | null;
  checklist: string | null;
};

function noReview(outcome: string): View {
  return { outcome, defects: [], evidence: 0, lines: [], questions: [], brief: null, checklist: null };
}

function present(row: CorpusCase, review: Review, outcome: string, tools: typeof projection): View {
  const { lines, questions } = tools.derive(review, {});
  const defects = [];
  if (review.source.text !== row.source || review.source.revision !== 1) defects.push('source');
  let evidence = 0;
  for (const { evidence: span, status, id } of review.records) {
    if (!span) {
      if (status !== 'missing') defects.push('absent-evidence:' + id);
      continue;
    }
    evidence++;
    if (span.sourceId !== row.id || span.clauseStart < 0 || span.start < span.clauseStart || span.end <= span.start
      || span.end > span.clauseEnd || span.clauseEnd > row.source.length || row.source.slice(span.start, span.end) !== span.quote) {
      defects.push('invalid-evidence:' + id);
    }
  }
  return {
    outcome, defects, evidence, lines, questions: questions.map(q => q.text),
    brief: tools.serializeOutput(lines, 'brief'), checklist: tools.serializeOutput(lines, 'checklist'),
  };
}

function evaluate(row: CorpusCase, view: View) {
  const failed = [...view.defects];
  if (view.outcome === 'error') failed.push('verification-error');
  if (row.intake === 'off-topic') {
    if (view.outcome !== 'unrelated_ask' || view.brief || view.checklist) failed.push('no-clear-hold');
  } else {
    if (view.outcome !== row.intake && !(view.outcome === 'legacy' && row.intake === 'project')) failed.push('disposition');
    if (view.lines.some(line => line.recordId === 'personal')) failed.push('personal-line');
    for (const [id] of row.atoms) {
      const line = view.lines.find(line => line.recordId === id);
      const expected = row.atomKeys[id];
      if (!line || line.provenance !== 'source') {
        failed.push('missing-atom:' + id);
        continue;
      }
      const labels = { deliverable: 'Builder tasks', responsibility: 'Client inputs', exclusion: 'Exclusions', date: 'Dates' };
      if (expected.type !== 'constraint' && line.category !== labels[expected.type]) failed.push('category:' + id);
      for (const key of ['guard', 'phase', 'quantity', 'exception'] as const) {
        const value = expected[key];
        if (value && !line.text.includes(value)) failed.push(`${key}:${id}`);
      }
    }
    for (const [id] of row.open) {
      if (!view.lines.some(line => line.recordId === id && line.category === 'To be confirmed')) failed.push('open:' + id);
    }
    if (row.top?.length === 0 && view.questions.length) failed.push('unexpected-question');
  }
  return {
    outcome: view.outcome, evidence: view.evidence, failed,
    outputSha256: sha256(JSON.stringify([view.lines, view.questions, view.brief, view.checklist])),
    ...(witnesses.has(row.id) ? { brief: view.brief, checklist: view.checklist, questions: view.questions } : {}),
  };
}

type Reader = (row: CorpusCase, batch: ReturnType<typeof probes>) => View;

function current(mode: 'review' | 'v1'): Reader {
  return (row, batch) => {
    const { candidates, relevance } = parseIntake(JSON.stringify(batch));
    const result = reviewIntake(source(row), candidates, relevance, mode);
    if (result.outcome === 'reviewed') return present(row, result.review, result.intake.kind, projection);
    const held = noReview(result.intake.reason);
    if (result.source.text !== row.source || result.source.revision !== 1) held.defects.push('source');
    return held;
  };
}

async function baseline(root: string): Promise<Reader> {
  const git = (...args: string[]) => execFileSync('git', ['-C', root, ...args], { encoding: 'utf8' }).trim();
  assert.equal(git('rev-parse', 'HEAD'), r2Commit, 'The R2 checkout must match the filed source');
  assert.equal(git('status', '--porcelain', '--', 'src'), '', 'Use an unmodified R2 checkout');
  const moduleUrl = (name: string) => pathToFileURL(resolve(root, 'src', name)).href;
  const { parseCandidates }: typeof import('../src/server/extract.ts') = await import(moduleUrl('server/extract.ts'));
  const { verify }: typeof import('../src/core/verify.ts') = await import(moduleUrl('core/verify.ts'));
  const output: typeof projection = await import(moduleUrl('core/projections.ts'));
  return (row, { records }) => present(row, verify(source(row), parseCandidates(JSON.stringify({ records }))), 'legacy', output);
}

function run(split: CorpusCase[], reader: Reader) {
  const rows = split.map(row => {
    let result: View;
    try {
      result = reader(row, probes(row));
    } catch (error) {
      if (!(error instanceof Error && 'code' in error && error.code === 'UNVERIFIED_EXTRACTION')) throw error;
      result = noReview('error');
      result.defects.push(error.message);
    }
    return { id: row.id, ...evaluate(row, result) };
  });
  const mixed = rows.filter(row => row.id.endsWith('-M'));
  const changed = mixed.filter(item => {
    const base = rows.find(row => row.id === item.id.slice(0, -1) + 'A')!;
    return item.outcome === 'error' || base.outcome === 'error' || base.outputSha256 !== item.outputSha256;
  });
  return {
    scheduled: rows.length, passed: rows.filter(r => !r.failed.length).length,
    clearHolds: rows.filter(r => r.outcome === 'unrelated_ask').length,
    mixedMatchedBase: mixed.length - changed.length, mixedScheduled: mixed.length,
    changedOrUnavailable: changed.map(row => row.id), evidence: rows.reduce((sum, row) => sum + row.evidence, 0),
    rows,
  };
}

export async function replay(r2?: string) {
  const input = readFileSync(corpus + 'development.json', 'utf8');
  const rows = (JSON.parse(input) as { cases: CorpusCase[] }).cases;
  const script = 'scripts/corpus-v2-replay.ts';
  const files = [script, 'src/server/extract.ts', 'src/core/decisions.ts', 'src/core/evidence.ts', 'src/core/meaning.ts',
    'src/core/verify.ts', 'src/core/projections.ts', 'src/core/website-intake.ts', 'src/core/relevance.ts', 'src/core/intake.ts'];
  return {
    version: '2.0.0', source: 'development.json', sourceSha256: sha256(input),
    method: 'Offline checker probes with scripted candidate records and intake references. No provider or independent model scoring.',
    candidateSha256: sha256(JSON.stringify(rows.map(row => probes(row).records))),
    intakeSha256: sha256(JSON.stringify(rows.map(row => probes(row).relevance))),
    fileSha256: Object.fromEntries(files.map(file => [file, sha256(readFileSync(file, 'utf8').replaceAll('\r\n', '\n'))])),
    witnesses: rows.filter(row => witnesses.has(row.id)).map(row => ({ id: row.id, source: row.source, ...probes(row) })),
    ...(r2 ? { baseline: { revision: r2Commit, ...run(rows, await baseline(r2)) } } : {}),
    reviewOnly: run(rows, current('review')), negotiated: run(rows, current('v1')),
  };
}

if (import.meta.main) {
  const { values } = parseArgs({ options: { r2: { type: 'string' }, out: { type: 'string' } } });
  const result = await replay(values.r2);
  if (values.out) writeFileSync(values.out, JSON.stringify(result, null, 2) + '\n');
  for (const [arm, receipt] of Object.entries({ baseline: result.baseline, reviewOnly: result.reviewOnly, negotiated: result.negotiated })) {
    if (!receipt) continue;
    console.log(`${arm}: ${receipt.passed}/${receipt.scheduled} mechanical checks passed. ${receipt.mixedMatchedBase}/${receipt.mixedScheduled} mixed outputs matched the project alone.`);
    console.table(receipt.rows.filter(item => item.failed.length).map(({ id, failed }) => ({ id, issues: failed.join(', ') })));
  }
}
