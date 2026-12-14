import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { IntakeSpan } from '../src/core/intake.ts';
import type { Source } from '../src/core/model.ts';

type Range = { start: number; end: number };
type PublicCase = {
  id: string;
  intake: 'project' | 'mixed' | 'off-topic';
  source: string;
  unrelated: Range[];
  refs: ({ role: 'project_ask' | 'governing_context' | 'unrelated_ask' } & Range)[];
};

const command = 'node scripts/compare-intake-controls.ts <3038bac checkout> <3e65cca checkout> --check';
const [previousPath, currentPath, action = '--show'] = process.argv.slice(2);
if (!previousPath || !currentPath || !['--show', '--check', '--write'].includes(action)) {
  throw new Error(`Usage: ${command}`);
}

const revisions = {
  previous: '3038bac553fac72ee831621a835233cf0da9632a',
  current: '3e65cca127ef7a587af91356e74e3eade4f35b3b',
};

async function load(checkout: string, revision: string) {
  const git = (...args: string[]) => execFileSync('git', args, { cwd: checkout, encoding: 'utf8' }).trim();
  if (git('rev-parse', 'HEAD') !== revision) throw new Error(`Checkout must be at ${revision}`);
  git('diff', '--quiet', revision, '--', 'src/core');
  const [guarded, intake] = await Promise.all([
    import(pathToFileURL(resolve(checkout, 'src/core/guarded-request-intake.ts')).href) as
      Promise<typeof import('../src/core/guarded-request-intake.ts')>,
    import(pathToFileURL(resolve(checkout, 'src/core/request-intake.ts')).href) as
      Promise<typeof import('../src/core/request-intake.ts')>,
  ]);
  return { revision, ...guarded, ...intake };
}

const corpusPath = 'benchmarks/corpus/v3/development.json';
const corpus = readFileSync(new URL(`../${corpusPath}`, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const { version, cases } = JSON.parse(corpus) as { version: string; cases: PublicCase[] };

const factControls = [
  'Who invented basketball?',
  'Who discovered Neptune?',
  'Who wrote The Hobbit?',
  'What is the capital of Manitoba?',
  '  📚 What is the chemical symbol for tin?  ',
];

const scopeControls = [
  'Create a quiz with the question “Who invented basketball?”',
  'Who invented basketball? Write this on the quiz card.',
  'Who wrote the draft?',
  'Who wrote the source code?',
  'Who wrote this installation guide?',
  'What is the currency of our invoice?',
  'Who discovered the issue in the previous release?',
];

type Arm = Awaited<ReturnType<typeof load>>;

function toSource(text: string, id: string): Source {
  return { id, text, revision: 1, kind: 'request' };
}

function exactEvidence(source: Source, spans: IntakeSpan[]) {
  return spans.length > 0 && spans.every(span => span.sourceId === source.id &&
    0 <= span.clauseStart && span.clauseStart <= span.start && span.start < span.end &&
    span.end <= span.clauseEnd && span.clauseEnd <= source.text.length &&
    source.text.slice(span.start, span.end) === span.quote);
}

function replay(arm: Arm, item: PublicCase) {
  const source = toSource(item.source, item.id);
  const guarded = arm.assessGuardedRequest(source);
  const assist = 'outcome' in guarded ? guarded : arm.assessRequest(source, true, true);
  const held = 'outcome' in assist;
  const nominated = held ? [] : assist.excluded;
  const exact = nominated.length === item.unrelated.length && item.unrelated.every(expected =>
    nominated.some(span => span.start === expected.start && span.end === expected.end));
  const protectedRefs = item.refs.filter(ref => ref.role !== 'unrelated_ask');
  const preserved = held ? [] : protectedRefs.filter(ref => !nominated.some(span =>
    span.start < ref.end && ref.start < span.end));
  return {
    id: item.id,
    expected: item.intake,
    guardedHold: 'outcome' in guarded ? guarded.intake.reason : null,
    assistedLocalHold: held ? assist.intake.reason : null,
    eligibleForModelHold: !held && !nominated.length && arm.possibleConversationalHold(source) !== null,
    nominatedAsides: nominated.map(({ start, end }) => ({ start, end })),
    exactAsideOffsets: item.intake === 'mixed' ? exact : null,
    nominationsOutsideGold: nominated.some(span => !item.unrelated.some(expected => expected.start <= span.start && span.end <= expected.end)),
    protectedRefsPreserved: [preserved.length, protectedRefs.length],
    nominationEvidenceExact: nominated.length ? exactEvidence(source, nominated) : null,
  };
}

function guardedControl(arm: Arm, text: string, id: string) {
  const source = toSource(text, id);
  const result = arm.assessGuardedRequest(source);
  return 'outcome' in result ? { reason: result.intake.reason, exactEvidence: exactEvidence(source, result.intake.evidence) }
    : { reason: null, exactEvidence: null };
}

function summarize(arm: Arm) {
  const rows = cases.map(item => replay(arm, item));
  const facts = factControls.map((text, i) => ({ text, ...guardedControl(arm, text, `fact-${i}`) }));
  const scope = scopeControls.map((text, i) => ({ text, ...guardedControl(arm, text, `scope-${i}`) }));
  const unrelated = rows.filter(row => row.expected === 'off-topic');
  const project = rows.filter(row => row.expected === 'project');
  const mixed = rows.filter(row => row.expected === 'mixed');
  const reviewable = [...project, ...mixed];
  return {
    revision: arm.revision,
    publicV3: {
      counts: {
        exactMixedNominations: [mixed.filter(row => row.exactAsideOffsets).length, mixed.length],
        mixedWithAnyNomination: [mixed.filter(row => row.nominatedAsides.length).length, mixed.length],
        mixedWithNominationsOutsideGold: [mixed.filter(row => row.nominationsOutsideGold).length, mixed.length],
        pureProjectWithAnyNomination: [project.filter(row => row.nominatedAsides.length).length, project.length],
        reviewableLocalFalseHolds: [reviewable.filter(row => row.assistedLocalHold !== null).length, reviewable.length],
        reviewableEligibleForModelHold: [reviewable.filter(row => row.eligibleForModelHold).length, reviewable.length],
        guardedStandaloneHolds: [unrelated.filter(row => row.guardedHold !== null).length, unrelated.length],
        assistedStandaloneLocalHolds: [unrelated.filter(row => row.assistedLocalHold !== null).length, unrelated.length],
        protectedRefsPreserved: [0, 1].map(index => reviewable.reduce((total, row) => total + row.protectedRefsPreserved[index], 0)),
      },
      rows,
    },
    guardedNamedFactControls: {
      counts: {
        exactTypedLocalHolds: [facts.filter(row => row.reason === 'general_question' && row.exactEvidence).length, facts.length],
        scopedNearMissesHeld: [scope.filter(row => row.reason !== null).length, scope.length],
      },
      facts,
      scope,
    },
  };
}

const [previous, current] = await Promise.all([load(previousPath, revisions.previous), load(currentPath, revisions.current)]);
const arms = { previous: summarize(previous), current: summarize(current) };
const receipt = {
  study: '2026-12-14-quality-follow-up-intake-controls',
  evidenceType: 'developer-visible provider-free deterministic replay',
  corpus: { path: corpusPath, version, sha256: createHash('sha256').update(corpus).digest('hex') },
  command,
  notes: [
    'Both arms see the original public v3 text. The published labels score the output and never reach the classifier.',
    'A nomination is a bounded candidate span that may be sent for model agreement. This check makes zero provider calls and does not measure approved mixed routing, masking after verification, exports, or held-out performance.',
    'Local standalone holds and nomination errors are measured separately. Model-hold eligibility is not a hold and requires an unrelated verdict with no scope candidates.',
    'The guarded named-fact probes and their seven scoped variants are authored regression controls. The guarded result occurs before any model call and applies only to those controlled inputs.',
  ],
  arms,
};
const output = JSON.stringify(receipt, null, 2) + '\n';
const directory = new URL('../benchmarks/runs/2026-12-14-quality-follow-up/', import.meta.url);
const target = new URL('intake-controls.json', directory);
if (action === '--write') {
  mkdirSync(directory, { recursive: true });
  writeFileSync(target, output);
} else if (action === '--check') {
  if (readFileSync(target, 'utf8').replaceAll('\r\n', '\n') !== output) throw new Error('Saved intake replay differs.');
  console.log(JSON.stringify(Object.fromEntries(Object.entries(arms).map(([name, arm]) =>
    [name, { publicV3: arm.publicV3.counts, guarded: arm.guardedNamedFactControls.counts }]))));
} else process.stdout.write(output);
