import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { assessGuardedRequest } from '../src/core/guarded-request-intake.ts';
import type { IntakeSpan } from '../src/core/intake.ts';
import type { Source } from '../src/core/model.ts';
import { assessRequest, maskExcluded } from '../src/core/request-intake.ts';

type Range = { start: number; end: number };
type Intake = 'project' | 'mixed' | 'off-topic';
type Case = {
  id: string;
  domain: string;
  intake: Intake;
  source: string;
  unrelated: Range[];
  refs: ({ role: 'unrelated_ask' | 'governing_context' | 'project_ask' } & Range)[];
};
const corpusPath = new URL('../benchmarks/corpus/v3/development.json', import.meta.url);
const receiptPath = new URL('../benchmarks/runs/2026-12-14-request-intake/controlled.json', import.meta.url);
const input = readFileSync(corpusPath);
const corpus = JSON.parse(input.toString()) as { version: string; cases: Case[] };
const hash = (data: Buffer | string) => createHash('sha256').update(data).digest('hex');
const overlaps = (a: Range, b: Range) => a.start < b.end && b.start < a.end;

function checkMask(source: Source, exclusions: IntakeSpan[]): boolean {
  const { text } = source;
  const masked = maskExcluded(source, exclusions).text;
  return masked.length === text.length && exclusions.every(span =>
    text.slice(span.start, span.end) === span.quote && span.sourceId === source.id) &&
    Array.from({ length: text.length }, (_, i) => i).every(i =>
      exclusions.some(span => span.start <= i && i < span.end) && text[i] !== '\r' && text[i] !== '\n'
        ? masked[i] === ' ' : masked[i] === text[i]);
}

const outcomes = corpus.cases.map(item => {
  const source: Source = { id: item.id, text: item.source, kind: 'request', revision: 1 };
  const result = assessRequest(source);
  const held = 'outcome' in result ? result : null;
  const reason = held?.intake.reason ?? null;
  const excluded = 'excluded' in result ? result.excluded : [];
  const preserved = item.refs.filter(ref => ref.role !== 'unrelated_ask').every(ref =>
    !excluded.some(span => overlaps(span, ref)));
  const exact = excluded.length === item.unrelated.length && item.unrelated.every(ref =>
    excluded.some(span => span.start === ref.start && span.end === ref.end));
  return {
    id: item.id, domain: item.domain, expected: item.intake,
    reason, guardedHeld: 'outcome' in assessGuardedRequest(source),
    mixedMask: excluded.map(({ start, end }) => ({ start, end })),
    exactMixedMask: item.intake === 'mixed' && exact && preserved,
    governingRefsPreserved: preserved,
    sourceMaskVerified: checkMask(source, excluded),
  };
});

function tally(cases: typeof outcomes) {
  const unrelated = cases.filter(item => item.expected === 'off-topic');
  const reviewable = cases.filter(item => item.expected !== 'off-topic');
  const mixed = cases.filter(item => item.expected === 'mixed');
  return {
    cases: cases.length,
    unrelatedHeld: [unrelated.filter(item => item.reason !== null).length, unrelated.length],
    guardedUnrelatedHeld: [unrelated.filter(item => item.guardedHeld).length, unrelated.length],
    falseHolds: [reviewable.filter(item => item.reason !== null).length, reviewable.length],
    guardedFalseHolds: [reviewable.filter(item => item.guardedHeld).length, reviewable.length],
    exactMixedMasks: [mixed.filter(item => item.exactMixedMask).length, mixed.length],
    maskedMixed: [mixed.filter(item => item.mixedMask.length !== 0).length, mixed.length],
    reviewableWithGoverningRefsPreserved: [reviewable.filter(item => item.governingRefsPreserved).length, reviewable.length],
    caseMaskInvariants: [cases.filter(item => item.sourceMaskVerified).length, cases.length],
  };
}

const receipt = {
  study: '2026-12-14-request-intake-public-v3',
  evidenceType: 'developer-visible deterministic intake replay',
  corpus: { path: 'benchmarks/corpus/v3/development.json', version: corpus.version, sha256: hash(input) },
  matcherSha256: hash(readFileSync(new URL('../src/core/request-intake.ts', import.meta.url), 'utf8').replaceAll('\r\n', '\n')),
  guardedMatcherSha256: hash(readFileSync(new URL('../src/core/guarded-request-intake.ts', import.meta.url), 'utf8').replaceAll('\r\n', '\n')),
  command: 'npm run eval:intake:v3',
  notes: [
    'No model calls, model outputs or blind inputs. The rule pass is evaluated before any extraction.',
    'Holds measure v2/screen preflight and the revised guarded route. Masks measure v2 only.',
    'Exact mixed masks require a one-to-one span match with the labelled exclusions and preserve every labelled project or governing span. Harmless boundary deviations count as misses.',
    'Preserved source spans do not establish that a model or verifier retained those requirements in its output.',
  ],
  totals: tally(outcomes),
  domains: Object.fromEntries([...new Set(outcomes.map(item => item.domain))].sort().map(domain =>
    [domain, tally(outcomes.filter(item => item.domain === domain))])),
  cases: outcomes,
};
const output = JSON.stringify(receipt, null, 2) + '\n';
if (process.argv.includes('--write')) writeFileSync(receiptPath, output);
else if (process.argv.includes('--check')) {
  if (output !== readFileSync(receiptPath, 'utf8').replaceAll('\r\n', '\n')) {
    throw new Error('The committed intake replay differs from the current replay.');
  }
  console.log(JSON.stringify(receipt.totals));
} else process.stdout.write(output);
