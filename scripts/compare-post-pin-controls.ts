import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import type * as projections from '../src/core/projections.ts';
import type * as verifier from '../src/core/verify.ts';
import { candidate, sourceOf } from '../tests/fixtures/candidates.ts';

const semanticPin = '159028168dd43276658516b95cd9529aa12ec136';
const postPin = 'ec7a0cc63f633ae426519947ee4826ac35bd9cc0';
const command = 'node scripts/compare-post-pin-controls.ts <1590281 checkout> <ec7a0cc checkout> --check';
const [baselinePath, postPinPath, mode = '--show'] = process.argv.slice(2);
assert(baselinePath && postPinPath && ['--show', '--write', '--check'].includes(mode), command);

async function loadTree(path: string) {
  const git = (...args: string[]) => execFileSync('git', ['-C', path, ...args], { encoding: 'utf8' }).trim();
  assert.equal(git('status', '--porcelain', '--', 'src/core'), '', 'Use an unchanged core source tree.');
  const load = (name: string) => import(pathToFileURL(join(path, 'src/core', name)).href);
  const [checking, formats] = await Promise.all([load('verify.ts'), load('projections.ts')]) as [typeof verifier, typeof projections];
  return { revision: git('rev-parse', 'HEAD'), ...checking, ...formats };
}

const [baseline, patched] = await Promise.all([loadTree(baselinePath), loadTree(postPinPath)]);
assert.equal(baseline.revision, semanticPin);
assert.equal(patched.revision, postPin);

type Tree = Awaited<ReturnType<typeof loadTree>>;
type Observation = { passed: boolean; observed: string[] };
const cases: { id: string; group: string; evaluate: (tree: Tree) => Observation }[] = [];

for (const [verb, text, paraphrase] of [
  ['send', 'Send the volunteer pack without home addresses.', 'Send the volunteer pack.'],
  ['print', 'Print the direction cards without the sponsor logo.', 'Print the direction cards.'],
  ['publish', 'Publish the site map excluding the service entrance.', 'Publish the site map.'],
  ['translate', 'Translate the public guide except for the emergency contact card.', 'Translate the public guide.'],
  ['install', 'Install the route signs without adhesive.', 'Install the route signs.'],
  ['export', 'Export the donation totals without donor IDs.', 'Export the donation totals.'],
] as const) {
  cases.push({ id: verb, group: 'qualifiedDeliveries', evaluate: tree => {
    const checked = tree.verify(sourceOf(text), { records: [candidate({ id: 'task', type: 'deliverable', statement: paraphrase, quote: text })] });
    const lines = tree.derive(checked, {}).lines;
    return {
      passed: checked.records[0]?.commitment === 'required' && lines.some(line => line.category === 'Builder tasks' && line.text === text),
      observed: lines.map(line => `${line.category}: ${line.text}`),
    };
  } });
}

for (const [id, text, expected, category] of [
  ['explicit-prohibition', 'Do not print the direction cards without approval.', 'excluded', 'Exclusions'],
  ['no-export', 'No export without staff approval.', 'excluded', 'Exclusions'],
  ['permission', 'You may publish the optional directory without the extended index.', 'outside-required-work', ''],
  ['conditional', 'If the site lead approves, install the route signs without adhesive.', 'conditional', 'Builder tasks'],
  ['hypothetical', 'Imagine a developer asks you to export the donation totals without donor IDs.', 'context', 'Context'],
] as const) {
  cases.push({ id, group: 'qualificationControls', evaluate: tree => {
    const checked = tree.verify(sourceOf(text), { records: [candidate({ id: 'task', type: 'deliverable', statement: text, quote: text })] });
    const lines = tree.derive(checked, {}).lines;
    const passed = expected === 'outside-required-work' ? !lines.some(line => line.category === 'Builder tasks') :
      checked.records[0]?.commitment === expected && lines.some(line => line.category === category && line.text === text);
    return { passed, observed: lines.map(line => `${line.category}: ${line.text}`) };
  } });
}

const website = 'Build a website for the public exhibit.';
const map = 'Prepare a printed map.';
const labels = 'Which labels should appear on the printed map?';
const adjacent = 'We haven’t decided which map heading to use. Who is running the setup?';
for (const [id, tail, quote, context, question, desired] of [
  ['full-question', labels, labels, null, labels, 'open'],
  ['exact-subspan', labels, 'labels', null, labels, 'open'],
  ['literal-quote', 'We haven’t decided which heading to use, “Visit now?”', '“Visit now?”', null, 'Which heading should we use?', 'date'],
  ['adjacent-question', adjacent, 'map heading', adjacent, 'Which map heading should we use?', 'date'],
] as const) {
  cases.push({ id, group: 'rankingControls', evaluate: tree => {
    const records = [
      candidate({ id: 'site', type: 'deliverable', statement: website, quote: website }),
      candidate({ id: 'map', type: 'deliverable', statement: map, quote: map }),
      candidate({ id: 'date', type: 'date', commitment: 'missing', statement: 'Launch date', quote: null,
        field: 'schedule.launch', question: 'When should it launch?', affects: ['site', 'map'] }),
      candidate({ id: 'open', type: 'workflow', commitment: 'undecided', field: 'map.label', quote, context,
        statement: question, question, affects: ['map'] }),
    ];
    const checked = tree.verify(sourceOf(`${website} ${map} ${tail}`), { records });
    const observed = tree.derive(checked, {}).questions.map(item => item.record.id);
    return { passed: observed.length === 2 && observed[0] === desired, observed };
  } });
}

const rows = cases.map(({ id, group, evaluate }) => ({ id, group, frozenCandidate: evaluate(baseline), postPin: evaluate(patched) }));
const count = (item: typeof rows) => ({
  frozenCandidate: [item.filter(row => row.frozenCandidate.passed).length, item.length],
  postPin: [item.filter(row => row.postPin.passed).length, item.length],
});
const result = {
  study: '2026-12-14-quality-follow-up-post-pin-controls',
  frozenCandidate: baseline.revision, postPin: patched.revision, reproduction: command,
  notes: [
    'These public supplied-candidate witnesses compare the frozen blind branch with separate post-pin changes.',
    'Both arms receive identical source and candidates. The check uses no provider or blind holdout material.',
    'Qualified delivery passes only if the affirmed task and exact limitation appear together under Builder tasks. Ranking uses the first displayed question.',
  ],
  results: { all: count(rows), ...Object.fromEntries([...new Set(rows.map(row => row.group))]
    .map(group => [group, count(rows.filter(row => row.group === group))])) },
  rows,
};
const path = new URL('../benchmarks/runs/2026-12-14-quality-follow-up/post-pin-controls.json', import.meta.url);
const serialized = JSON.stringify(result, null, 2) + '\n';
if (mode === '--write') writeFileSync(path, serialized);
if (mode === '--check') assert.equal(readFileSync(path, 'utf8').replaceAll('\r\n', '\n'), serialized);
console.log(JSON.stringify(result.results));
