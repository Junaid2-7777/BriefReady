import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { IntakeResult, IntakeSpan } from '../src/core/intake.ts';
import type { CandidateRecord, Review, Source } from '../src/core/model.ts';
import type {
  derive as deriveReview, serializeOutput as serializeReviewOutput, serializeQuestions as serializeReviewQuestions,
} from '../src/core/projections.ts';
import type { verify as verifyReview } from '../src/core/verify.ts';
import type { maskExcluded as maskSource, restoreProjectSource as restoreSource } from '../src/core/request-intake.ts';

type Passage = IntakeSpan & { id: string };
type PassageRole = 'work' | 'context' | 'aside' | 'aside_context' | 'social' | 'unclear';
const directoryIndex = process.argv.indexOf('--checkout');
const implementation = directoryIndex === -1 ? new URL('../src/core/scope-routing.ts', import.meta.url)
  : pathToFileURL(resolve(process.argv[directoryIndex + 1], 'src/core/scope-routing.ts'));
const { scopePassages, checkScopeRouting } = await import(implementation.href) as {
  scopePassages: (source: Source) => Passage[];
  checkScopeRouting: (source: Source, units: Passage[], roles: readonly PassageRole[]) =>
    Extract<IntakeResult, { outcome: 'held' }> | { excluded: IntakeSpan[] } | null;
};
const [{ maskExcluded, restoreProjectSource }, { verify }, { derive, serializeOutput, serializeQuestions }] = await Promise.all([
  import(new URL('request-intake.ts', implementation).href) as Promise<{ maskExcluded: typeof maskSource; restoreProjectSource: typeof restoreSource }>,
  import(new URL('verify.ts', implementation).href) as Promise<{ verify: typeof verifyReview }>,
  import(new URL('projections.ts', implementation).href) as Promise<{
    derive: typeof deriveReview; serializeOutput: typeof serializeReviewOutput; serializeQuestions: typeof serializeReviewQuestions;
  }>,
]);

type Span = { start: number; end: number };
type Case = {
  id: string;
  source: string;
  intake: 'project' | 'mixed' | 'off-topic';
  atoms: [key: string, statement: string, quote: string][];
  atomKeys: Record<string, Pick<CandidateRecord, 'type' | 'actor' | 'quantity' | 'phase' | 'guard' | 'commitment'>>;
  open: [key: string, disposition: 'missing' | 'unclear', question: string, quote: string | null][];
  unrelated: Span[];
  refs: ({ role: 'project_ask' | 'governing_context' | 'unrelated_ask' } & Span)[];
};
const corpus = readFileSync(new URL('../benchmarks/corpus/v3/development.json', import.meta.url));
const { cases } = JSON.parse(corpus.toString()) as { cases: Case[] };
const overlaps = (a: Span, b: Span) => a.start < b.end && b.start < a.end;

function comparable(review: Review) {
  const { lines, questions } = derive(review, {});
  return JSON.stringify([
    serializeOutput(lines, 'brief'), serializeOutput(lines, 'checklist'), serializeQuestions(questions),
  ]);
}

function compareProjection(item: Case, source: Source, exclusions: IntakeSpan[]) {
  const shared = { context: null, field: null, reason: 'Public scripted input.', question: null, affects: [], alternatives: [] };
  const records: CandidateRecord[] = item.atoms.map(([id, statement, quote]) => ({
    ...shared, ...item.atomKeys[id], id, statement, quote,
  }));
  for (const [id, disposition, question, quote] of item.open) records.push({
    ...shared, id: `decision-${id}`, type: 'workflow', commitment: disposition === 'missing' ? 'missing' : 'undecided',
    statement: quote ?? question, quote, field: id, question, actor: null, phase: null, guard: null, quantity: null,
    affects: item.atoms.slice(0, 1).map(([key]) => key),
  });
  const stripped = [...item.unrelated].reverse().reduce((text, { start, end }) =>
    text.slice(0, start) + text.slice(end), source.text);
  try {
    const withoutAside = verify({ ...source, text: stripped }, { records });
    const gated = restoreProjectSource(verify(maskExcluded(source, exclusions), { records }), source, exclusions);
    return comparable(withoutAside) === comparable(gated);
  } catch {
    return false;
  }
}

const rows = cases.map(item => {
  const source: Source = { id: item.id, text: item.source, revision: 1, kind: 'request' };
  const units = scopePassages(source);
  const roles: PassageRole[] = units.map(unit => {
    const refs = item.refs.filter(ref => overlaps(unit, ref));
    if (refs.some(ref => ref.role === 'project_ask')) return 'work';
    if (refs.some(ref => ref.role === 'governing_context')) return 'context';
    if (refs.some(ref => ref.role === 'unrelated_ask')) return 'aside';
    return 'unclear';
  });
  const result = checkScopeRouting(source, units, roles);
  const held = result !== null && 'outcome' in result;
  const exclusions = result && 'excluded' in result ? result.excluded : [];
  const protectsScope = item.refs.filter(ref => ref.role !== 'unrelated_ask').every(ref =>
    !exclusions.some(span => overlaps(ref, span)));
  const exactAsides = item.intake === 'mixed' && exclusions.length === item.unrelated.length &&
    item.unrelated.every(ref => exclusions.some(span => span.start === ref.start && span.end === ref.end));
  return {
    id: item.id, expected: item.intake, roles, held, protectsScope, exactAsides,
    matchesProjectOnlyProjection: item.intake === 'mixed' && exactAsides ? compareProjection(item, source, exclusions) : null,
    exclusions: exclusions.map(({ start, end }) => ({ start, end })),
  };
});
const unrelated = rows.filter(row => row.expected === 'off-topic');
const mixed = rows.filter(row => row.expected === 'mixed');
const reviewable = rows.filter(row => row.expected !== 'off-topic');
const diagnostic = [
  {
    source: 'In a classroom quiz, suppose a client asks a designer to print two posters for a festival. What kind of job is this?',
    quote: 'print two posters for a festival', statement: 'Print two posters for a festival.',
    expectedBuilderTasks: 0,
  },
  {
    source: 'Create a worksheet titled “Suppose a client asks for posters”.',
    quote: 'Create a worksheet titled “Suppose a client asks for posters”.',
    statement: 'Create a worksheet titled “Suppose a client asks for posters”.',
    expectedBuilderTasks: 1,
  },
].map((item, i) => {
  const source: Source = { id: `hypothetical-${i}`, text: item.source, revision: 1, kind: 'request' };
  const review = verify(source, { records: [{
    id: 'focus', type: 'deliverable', commitment: 'required', statement: item.statement, quote: item.quote,
    actor: null, context: null, quantity: null, phase: null, guard: null, field: null, question: null,
    affects: [], alternatives: [], reason: 'Scripted public control.',
  }] });
  const builderTasks = derive(review, {}).lines.filter(line => line.category === 'Builder tasks').map(line => line.text);
  return { ...item, builderTasks, passed: builderTasks.length === item.expectedBuilderTasks };
});
const report = {
  type: 'developer-visible fixed-label check of the candidate router boundaries',
  testedRevision: '4fa698c19021d66ab9d2dd691e454155f4cb2520',
  corpusSha256: createHash('sha256').update(corpus).digest('hex'),
  scorerCommand: 'node scripts/check-scope-routing.ts --checkout <candidate checkout> --check',
  notes: 'Roles and candidate records come from public keys. There are no model calls or holdout cases. Exact mixed exclusions require a one-to-one range match. For exact mixed exclusions, the scripted candidate records are verified twice, with the keyed span removed and with the intake mask over the original. Exports and ordered questions must match.',
  counts: {
    unrelatedHeld: [unrelated.filter(row => row.held).length, unrelated.length],
    falseHolds: [reviewable.filter(row => row.held).length, reviewable.length],
    mixedExclusionsExact: [mixed.filter(row => row.exactAsides).length, mixed.length],
    protectedProjectSpans: [reviewable.filter(row => row.protectsScope).length, reviewable.length],
    identicalProjectOnlyProjections: [mixed.filter(row => row.matchesProjectOnlyProjection).length, mixed.length],
  },
  diagnostic: {
    kind: 'new public synthetic witness for hypothetical work, authored from an aggregate failure category',
    cases: diagnostic,
  },
  rows,
};
const data = JSON.stringify(report, null, 2) + '\n';
const target = new URL('../benchmarks/runs/2026-12-14-routed-qualification/controlled.json', import.meta.url);
if (process.argv.includes('--write')) writeFileSync(target, data);
else if (process.argv.includes('--check')) {
  if (readFileSync(target, 'utf8').replaceAll('\r\n', '\n') !== data) throw new Error('Saved routing check differs.');
  console.log(JSON.stringify(report.counts));
} else process.stdout.write(data);
