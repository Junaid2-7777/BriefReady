import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import type * as projections from '../src/core/projections.ts';
import type * as verifier from '../src/core/verify.ts';
import type { CandidateRecord } from '../src/core/model.ts';
import { candidate, sourceOf } from '../tests/fixtures/candidates.ts';

const baselinePin = '76f450800e92f414a2d823f4c4d075dc998fbfc6';
const candidatePin = '159028168dd43276658516b95cd9529aa12ec136';
const command = 'node scripts/compare-quality-verifier.ts <76f4508 checkout> <1590281 checkout> --check';
const [baselinePath, candidatePath, mode = '--show'] = process.argv.slice(2);
assert(baselinePath && candidatePath && ['--show', '--write', '--check'].includes(mode), command);

async function loadTree(path: string, revision: string) {
  const git = (...args: string[]) => execFileSync('git', ['-C', path, ...args], { encoding: 'utf8' }).trim();
  assert.equal(git('rev-parse', 'HEAD'), revision, path);
  assert.equal(git('status', '--porcelain', '--', 'src/core'), '', 'Use an unchanged core source tree.');
  const load = (name: string) => import(pathToFileURL(join(path, 'src/core', name)).href);
  const [checking, formats] = await Promise.all([load('verify.ts'), load('projections.ts')]) as [typeof verifier, typeof projections];
  return { ...checking, ...formats };
}

type Tree = Awaited<ReturnType<typeof loadTree>>;
type Observation = { passed: boolean; observed: string[] | string };
type Witness = { id: string; group: string; evaluate: (tree: Tree) => Observation };
const witnesses: Witness[] = [];

function review(tree: Tree, text: string, records: CandidateRecord[]) {
  return tree.verify(sourceOf(text), { records });
}

function observe(tree: Tree, text: string, records: CandidateRecord[], score: (result: ReturnType<typeof review>) => Observation): Observation {
  try {
    return score(review(tree, text, records));
  } catch (caught) {
    if (!(caught instanceof tree.VerificationError)) throw caught;
    return { passed: false, observed: caught.message };
  }
}

for (const [id, text, primary, secondary, type, category] of [
  ['negative-and', 'Build an intake form and do not expose the customer ID.', 'Build an intake form.', 'Do not expose the customer ID.', 'exclusion', 'Exclusions'],
  ['separate-owner', 'Design an invitation, and we will provide the school crest.', 'Design an invitation.', 'We will provide the school crest.', 'responsibility', 'Client inputs'],
  ['exclude-after-contrast', 'Draw the pavilion site map, but exclude the caretaker apartment.', 'Draw the pavilion site map.', 'Exclude the caretaker apartment.', 'exclusion', 'Exclusions'],
  ['multiple-passages', 'Publish a programme. Staff must approve the venue notes.', 'Publish a programme.', 'Staff must approve the venue notes.', 'responsibility', 'Constraints'],
] as const) {
  const records = [candidate({ id: 'task', statement: primary, quote: text }), candidate({ id: 'secondary', type,
    statement: secondary, quote: text, commitment: type === 'exclusion' ? 'excluded' : 'required' })];
  witnesses.push({ id, group: 'dualObligations', evaluate: tree => observe(tree, text, records, result => {
    const observed = tree.derive(result, {}).lines.map(line => `${line.category}: ${line.text}`);
    const exactEvidence = result.records.every(record => record.evidence != null && record.evidence.quote.length < text.length &&
      text.slice(record.evidence.start, record.evidence.end) === record.evidence.quote);
    return { passed: exactEvidence && observed.join('\n') === `Builder tasks: ${primary}\n${category}: ${secondary}`, observed };
  }) });
}

const scanner = 'Install the ticket scanner by Tuesday.';
for (const commitment of ['conditional', 'excluded'] as const) {
  const records = [candidate({ id: 'task', type: 'exclusion', statement: scanner, quote: scanner, commitment })];
  witnesses.push({ id: `exact-positive-marked-${commitment}`, group: 'positiveRecovery', evaluate: tree =>
    observe(tree, scanner, records, result => ({
      passed: result.records[0]?.commitment === 'required' && result.records[0]?.type === 'deliverable' &&
        result.records[0]?.statement === scanner && result.records[0]?.evidence?.quote === scanner,
      observed: result.records.map(record => `${record.commitment}: ${record.statement}`),
    })) });
}

for (const [id, text, statement, commitment, grade] of [
  ['condition-retained', 'Install the ticket scanner only after the safety officer signs off.', 'Install the ticket scanner.', 'required', 'conditional'],
  ['prohibition-retained', 'Do not install the old ticket scanner before the venue reopens.', 'Install the old ticket scanner.', 'required', 'excluded'],
  ['contradiction-refused', scanner, 'Do not install the ticket scanner by Tuesday.', 'excluded', 'exclusion-not-supported'],
  ['unrepresented-exclusion-needs-repair', 'Build an intake form and do not expose the customer ID.', 'Build an intake form.', 'required', 'claim-does-not-match-clause'],
  ['ordering-retained', 'Build an intake form and then publish the privacy notice.', 'Build an intake form.', 'required', 'original'],
] as const) {
  const records = [candidate({ id: 'task', statement, quote: text, commitment, type: commitment === 'excluded' ? 'exclusion' : 'deliverable' })];
  witnesses.push({ id, group: 'scopeControls', evaluate: tree => {
    const result = observe(tree, text, records, checked => ({
      passed: grade === 'original' ? checked.records[0]?.statement === text : checked.records[0]?.commitment === grade,
      observed: checked.records.map(record => `${record.commitment}: ${record.statement}`),
    }));
    return typeof result.observed === 'string' ? { ...result, passed: result.observed === grade } : result;
  } });
}

for (const [id, work, context, field, question, shouldAsk] of [
  ['complete-brief', 'Build a landing page showing museum opening hours.', 'The brief is complete.', 'schedule.launch', 'When should it launch?', false],
  ['bounded-edit', 'Replace the label on the landing page with “Visit”.', 'Keep everything else the same.', 'schedule.launch', 'When should it launch?', false],
  ['unrelated-detail', 'Design the poster.', 'We are waiting for tenant permission.', 'poster.length', 'How long should the poster be?', false],
  ['same-artifact-unrelated-dimension', 'Design the poster.', 'We are waiting for the poster photo.', 'poster.size', 'What size should the poster be?', false],
  ['real-open-dimension', 'Design the poster.', 'We still need to specify the poster size.', 'poster.size', 'What size should the poster be?', true],
  ['quoted-completion', 'Build a landing page titled “No other work”.', '', 'schedule.launch', 'When should it launch?', true],
] as const) {
  const text = [work, context].filter(Boolean).join(' ');
  const records = [candidate({ id: 'task', type: 'deliverable', statement: work, quote: work }),
    candidate({ id: 'gap', commitment: 'missing', statement: field, quote: null, question, field, affects: ['task'] })];
  witnesses.push({ id, group: 'missingQuestionControls', evaluate: tree => observe(tree, text, records, result => {
    const questions = tree.derive(result, {}).questions;
    return { passed: questions.some(item => item.record.id === 'gap') === shouldAsk, observed: questions.map(item => item.text) };
  }) });
}

const postcard = 'Design the postcard.';
const trim = 'Which trim size should we use?';
const closedBrief = [candidate({ id: 'task', statement: postcard, quote: postcard }),
  candidate({ id: 'trim', statement: trim, quote: trim, commitment: 'undecided', field: 'postcard.trim', question: trim, affects: ['task'] })];
witnesses.push({ id: 'explicit-follow-up-in-closed-brief', group: 'missingQuestionControls', evaluate: tree =>
  observe(tree, `${postcard} The brief is complete. ${trim}`, closedBrief, result => {
    const observed = tree.derive(result, {}).questions.map(item => item.text);
    return { passed: observed[0] === trim, observed };
  }) });

const site = 'Build a website for the public exhibit.';
const map = 'Prepare a printed map.';
const common = [candidate({ id: 'site', type: 'deliverable', statement: site, quote: site }),
  candidate({ id: 'map', type: 'deliverable', statement: map, quote: map }),
  candidate({ id: 'date', type: 'date', commitment: 'missing', statement: 'Launch date', quote: null,
    field: 'schedule.launch', question: 'When should it launch?', affects: ['site', 'map'] })];
const labels = 'Which labels should appear on the printed map?';
for (const [id, tail, quote, question, expectedFirst] of [
  ['direct-first', labels, labels, labels, 'specific'],
  ['literal-question-control', 'We haven’t decided which heading to use, “Visit now?”', '“Visit now?”', 'Which heading should we use?', 'date'],
] as const) {
  const records = [...common, candidate({ id: 'specific', type: 'workflow', commitment: 'undecided', statement: question,
    quote, field: 'map.label', question, affects: ['map'] })];
  witnesses.push({ id, group: 'rankingControls', evaluate: tree => observe(tree, `${site} ${map} ${tail}`, records, result => {
    const observed = tree.derive(result, {}).questions.map(item => item.record.id);
    return { passed: observed[0] === expectedFirst, observed };
  }) });
}

const [baseline, updated] = await Promise.all([loadTree(baselinePath, baselinePin), loadTree(candidatePath, candidatePin)]);
const rows = witnesses.map(({ id, group, evaluate }) => ({ id, group, baseline: evaluate(baseline), candidate: evaluate(updated) }));
const count = (items: typeof rows) => ({
  baseline: [items.filter(item => item.baseline.passed).length, items.length],
  candidate: [items.filter(item => item.candidate.passed).length, items.length],
});
const result = {
  study: '2026-12-14-quality-follow-up-verifier-controls',
  baseline: baselinePin, candidate: candidatePin, reproduction: command,
  notes: [
    'Both revisions receive the same synthetic sources and supplied candidates. No provider calls or private holdout material are used.',
    'The pass counts describe these developer-authored examples. They isolate verifier and ranking behavior and provide no estimate of production extraction or unseen performance.',
    'A rejected broad quote is a safety control only where its supplied records fail to cover a distinct sibling obligation.'
  ],
  results: { all: count(rows), ...Object.fromEntries([...new Set(rows.map(row => row.group))]
    .map(group => [group, count(rows.filter(row => row.group === group))])) },
  rows,
};
const output = JSON.stringify(result, null, 2) + '\n';
const receipt = new URL('../benchmarks/runs/2026-12-14-quality-follow-up/verifier-controls.json', import.meta.url);
if (mode === '--write') writeFileSync(receipt, output);
if (mode === '--check') assert.equal(readFileSync(receipt, 'utf8').replaceAll('\r\n', '\n'), output);
console.log(JSON.stringify(result.results));
