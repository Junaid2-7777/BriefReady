import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { IntakeSpan } from '../src/core/intake.ts';
import type { CandidateRecord, Review, Source } from '../src/core/model.ts';

type Range = { start: number; end: number };
type Case = {
  id: string;
  domain: string;
  intake: 'project' | 'mixed' | 'off-topic';
  source: string;
  parent: string | null;
  unrelated: Range[];
  refs: ({ role: 'unrelated_ask' | 'governing_context' | 'project_ask' } & Range)[];
  atoms: [id: string, statement: string, quote: string][];
  atomKeys: Record<string, Pick<CandidateRecord, 'type' | 'actor' | 'quantity' | 'phase' | 'guard' | 'commitment'>>;
  open: [id: string, disposition: 'missing' | 'unclear', question: string, quote: string | null][];
};

const [guardedCheckout, assistCheckout, action] = process.argv.slice(2);
const command = 'node scripts/compare-public-routing.ts <guarded checkout> <assist checkout> --check';
if (!guardedCheckout || !assistCheckout || (action && action !== '--check' && action !== '--write')) {
  throw new Error(`Usage: ${command}`);
}

const specs = [
  { mode: 'guarded', revision: 'bb454f90841758696362dca3959775e7fb3544d0', checkout: guardedCheckout },
  { mode: 'assist', revision: '837cd95b451c9c6ffeaca4f8dc0d9c438e2b6ac9', checkout: assistCheckout },
] as const;

async function loadArm({ mode, revision, checkout }: typeof specs[number]) {
  const git = (args: string[]) => execFileSync('git', args, { cwd: checkout, encoding: 'utf8' });
  if (git(['rev-parse', 'HEAD']).trim() !== revision) throw new Error(`${mode} checkout must be at ${revision}`);
  git(['diff', '--quiet', revision, '--', 'src/core']);
  const coreUrl = pathToFileURL(resolve(checkout, 'src', 'core') + '/');
  const readModule = (file: string) => import(new URL(file, coreUrl).href);
  const [guarded, intake, verifier, projections] = await Promise.all([
    readModule('guarded-request-intake.ts') as Promise<typeof import('../src/core/guarded-request-intake.ts')>,
    readModule('request-intake.ts') as Promise<typeof import('../src/core/request-intake.ts')>,
    readModule('verify.ts') as Promise<typeof import('../src/core/verify.ts')>,
    readModule('projections.ts') as Promise<typeof import('../src/core/projections.ts')>,
  ]);
  return { mode, revision, ...guarded, ...intake, ...verifier, ...projections };
}

const corpusPath = 'benchmarks/corpus/v3/development.json';
const corpus = readFileSync(new URL(`../${corpusPath}`, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const { version, cases } = JSON.parse(corpus) as { version: string; cases: Case[] };
const casesById = new Map(cases.map(item => [item.id, item]));
const domains = [...new Set(cases.map(item => item.domain))].sort();
const overlaps = (a: Range, b: Range) => a.start < b.end && b.start < a.end;

function sourceFor(item: Case): Source {
  return { id: item.id, text: item.source, revision: 1, kind: 'request' };
}

function spansMatchSource(source: Source, spans: IntakeSpan[]): boolean {
  return spans.every(span => span.sourceId === source.id &&
    0 <= span.clauseStart && span.clauseStart <= span.start && span.start < span.end &&
    span.end <= span.clauseEnd && span.clauseEnd <= source.text.length &&
    source.text.slice(span.start, span.end) === span.quote);
}

function maskMatchesSource(source: Source, masked: Source, spans: IntakeSpan[]): boolean {
  return masked.text.length === source.text.length && spansMatchSource(source, spans) &&
    source.text.split('').every((unit, i) => masked.text[i] ===
      (unit !== '\n' && unit !== '\r' && spans.some(span => span.start <= i && i < span.end) ? ' ' : unit));
}

function scriptedRecords(item: Case): CandidateRecord[] {
  const shared = { context: null, field: null, reason: 'Public scripted candidate.', question: null, affects: [], alternatives: [] };
  const atoms = item.atoms.map(([id, statement, quote]) => ({ ...shared, ...item.atomKeys[id], id, statement, quote }));
  const decisions = item.open.map(([id, disposition, question, quote]): CandidateRecord => ({
    ...shared, id: `decision-${id}`, type: 'workflow', commitment: disposition === 'missing' ? 'missing' : 'undecided',
    statement: quote ?? question, quote, field: id, question, actor: null, phase: null, guard: null, quantity: null,
    affects: item.atoms.slice(0, 1).map(([key]) => key),
  }));
  return [...atoms, ...decisions];
}

type Arm = Awaited<ReturnType<typeof loadArm>>;
function sameProjectOnlyOutput(arm: Arm, item: Case, source: Source, masked: Source, excluded: IntakeSpan[]): boolean {
  const parent = item.parent && casesById.get(item.parent);
  if (!parent) throw new Error(`Missing project control for ${item.id}`);
  const candidates = { records: scriptedRecords(item) };
  const options = { retainSourceDetails: arm.mode === 'assist' };
  const output = (review: Review) => {
    const { lines, questions } = arm.derive(review, {});
    return JSON.stringify([arm.serializeOutput(lines, 'brief'), arm.serializeOutput(lines, 'checklist'), arm.serializeQuestions(questions)]);
  };
  try {
    const gated = arm.restoreProjectSource(arm.verify(masked, candidates, options), source, excluded);
    return output(gated) === output(arm.verify(sourceFor(parent), candidates, options));
  } catch {
    return false;
  }
}

function measure(arm: Arm, item: Case) {
  const source = sourceFor(item);
  const guarded = arm.assessGuardedRequest(source);
  const result = arm.mode === 'assist' && !('outcome' in guarded) ? arm.assessRequest(source, true, true) : guarded;
  const held = 'outcome' in result;
  const excluded = held ? [] : result.excluded;
  const masked = arm.maskExcluded(source, excluded);
  const protectedRefs = item.refs.filter(ref => ref.role !== 'unrelated_ask');
  const protectedRefsRemaining = held ? [] : protectedRefs.filter(ref => !excluded.some(span => overlaps(ref, span)));
  const allProtectedRefsPreserved = protectedRefs.length === protectedRefsRemaining.length;
  const exactMixedMask = item.intake === 'mixed' && allProtectedRefsPreserved &&
    item.unrelated.length === excluded.length && item.unrelated.every(ref => excluded.some(span =>
      span.start === ref.start && span.end === ref.end));
  return {
    id: item.id, domain: item.domain, expected: item.intake,
    heldReason: held ? result.intake.reason : null,
    exactHoldEvidence: held && result.intake.evidence.length > 0 && spansMatchSource(source, result.intake.evidence),
    exclusions: excluded.map(({ start, end }) => ({ start, end })),
    exactMixedMask,
    protectedRefs: [protectedRefsRemaining.length, protectedRefs.length],
    allProtectedRefsPreserved,
    maskMatchesSource: maskMatchesSource(source, masked, excluded),
    fixedCandidateProjectionMatch: exactMixedMask ? sameProjectOnlyOutput(arm, item, source, masked, excluded) : null,
  };
}

type Row = ReturnType<typeof measure>;
function summarize(rows: Row[]) {
  const unrelated = rows.filter(row => row.expected === 'off-topic');
  const project = rows.filter(row => row.expected === 'project');
  const mixed = rows.filter(row => row.expected === 'mixed');
  const reviewable = [...project, ...mixed];
  const held = rows.filter(row => row.heldReason !== null);
  const checkedProjections = mixed.filter(row => row.fixedCandidateProjectionMatch !== null);
  const score = (group: Row[], predicate: (row: Row) => boolean) => [group.filter(predicate).length, group.length];
  return {
    cases: rows.length,
    unrelatedHeld: score(unrelated, row => row.heldReason !== null),
    holdsWithExactSourceEvidence: score(held, row => row.exactHoldEvidence),
    falseHolds: score(reviewable, row => row.heldReason !== null),
    cleanProjectsWithExclusions: score(project, row => row.exclusions.length > 0),
    mixedWithExclusions: score(mixed, row => row.exclusions.length > 0),
    exactMixedMasks: score(mixed, row => row.exactMixedMask),
    preservedSourceRefs: [0, 1].map(index => reviewable.reduce((count, row) => count + row.protectedRefs[index], 0)),
    reviewableWithAllSourceRefs: score(reviewable, row => row.allProtectedRefsPreserved),
    maskingInvariants: score(rows, row => row.maskMatchesSource),
    identicalFixedCandidateProjectionsOnExactMasks: score(checkedProjections, row => row.fixedCandidateProjectionMatch === true),
  };
}

const arms = await Promise.all(specs.map(async spec => {
  const arm = await loadArm(spec);
  const rows = cases.map(item => measure(arm, item));
  return [arm.mode, { revision: arm.revision, counts: summarize(rows), domains: Object.fromEntries(domains.map(domain =>
    [domain, summarize(rows.filter(row => row.domain === domain))])), rows }] as const;
}));
const receipt = {
  study: '2026-12-14-scope-retention-public-routing',
  evidenceType: 'developer-visible deterministic comparison',
  corpus: { path: corpusPath, version, sha256: createHash('sha256').update(corpus).digest('hex') },
  command,
  notes: [
    'Both pinned policies receive the original text. Labels only score the routing result. No model calls or blind cases.',
    'An exact mixed mask reproduces each labelled exclusion range without touching any labelled project ask or governing context.',
    'The projection check uses the same public answer-key candidate batch for a mixed request with an exact mask and its project-only sibling. It compares the brief, checklist and ordered questions.',
    'Equal projections rule out changes caused by the mask for those supplied candidates. They do not establish extraction quality or completeness, semantic accuracy, holdout performance or production behavior.',
  ],
  arms: Object.fromEntries(arms),
};
const output = JSON.stringify(receipt, null, 2) + '\n';
const directory = new URL('../benchmarks/runs/2026-12-14-scope-retention/', import.meta.url);
const target = new URL('public-routing.json', directory);
if (action === '--write') {
  mkdirSync(directory, { recursive: true });
  writeFileSync(target, output);
} else if (action === '--check') {
  if (readFileSync(target, 'utf8').replaceAll('\r\n', '\n') !== output) throw new Error('Saved public routing comparison differs.');
  console.log(JSON.stringify(Object.fromEntries(arms.map(([mode, { counts }]) => [mode, counts]))));
} else process.stdout.write(output);
