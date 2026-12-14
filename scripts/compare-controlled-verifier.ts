import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import type * as projections from '../src/core/projections.ts';
import type * as verifier from '../src/core/verify.ts';
import { candidate, sourceOf } from '../tests/fixtures/candidates.ts';

const revisions = [
  'bb454f90841758696362dca3959775e7fb3544d0',
  '837cd95b451c9c6ffeaca4f8dc0d9c438e2b6ac9',
  '3038bac553fac72ee831621a835233cf0da9632a',
  'b15d05d9666252e1016b2f388f71c31e6f6dc1ca',
] as const;
const mode = process.argv[6] ?? '--show';
const paths = process.argv.slice(2, 6);
assert(paths.length === revisions.length && ['--show', '--check', '--write'].includes(mode),
  'Usage: node scripts/compare-controlled-verifier.ts <guarded checkout> <first assist checkout> <later assist checkout> <punctuation fix checkout> [--check|--write]');

async function loadTree(path: string, revision: string) {
  const git = (...args: string[]) => execFileSync('git', ['-C', path, ...args], { encoding: 'utf8' }).trim();
  assert.equal(git('rev-parse', 'HEAD'), revision, path);
  assert.equal(git('status', '--porcelain', '--', 'src/core'), '', 'Use an unchanged verifier source tree.');
  const load = (name: string) => import(pathToFileURL(join(path, 'src/core', name)).href);
  const [checking, formats] = await Promise.all([load('verify.ts'), load('projections.ts')]) as [typeof verifier, typeof projections];
  return { revision, ...checking, ...formats };
}

const details = [
  ['Export the audit totals as a TSV for payroll.', 'Export the audit totals.', ['TSV', 'payroll']],
  ['Draw the curb plan in DXF for the south entrance.', 'Draw the curb plan.', ['DXF', 'south entrance']],
  ['Prepare the label proof with the approved icon set.', 'Prepare the label proof.', ['approved icon set']],
  ['Send the order sheet to the regional depot.', 'Send the order sheet.', ['regional depot']],
  ['Ship the display sample from the Leeds studio.', 'Ship the display sample.', ['Leeds studio']],
  ['Write an assembly guide for first-time installers.', 'Write an assembly guide.', ['first-time installers']],
  ['Export a PNG preview with a transparent background.', 'Export a PNG preview.', ['transparent background']],
  ['Deliver the final cabinet drawing as a CAD file.', 'Deliver the final cabinet drawing.', ['CAD file']],
] as const;
const punctuation = [
  ['Prepare an onboarding guide!', 'Prepare an onboarding guide', 'required'],
  ['Update the printed tax table', 'Update the printed tax table', 'required'],
  ['Send the signed booklet?', 'Send the signed booklet', 'undecided'],
  ['Export the quarterly balances;', 'Export the quarterly balances', 'required'],
] as const;
const title = 'Create a worksheet titled “Suppose a client asks for posters”.';
const reported = [
  ['In a classroom quiz, suppose a client asks a designer to print two posters for a festival.', 'print two posters for a festival', 'context', 'Context'],
  ['A fictional customer asks the builder to install a new screen.', 'install a new screen', 'context', 'Context'],
  ['For a training scenario, imagine a company needs you to write an invoice template.', 'write an invoice template', 'context', 'Context'],
  [title, title, 'required', 'Builder tasks'],
  ['Imagine you are the designer and build a label for our classroom kit.', 'build a label for our classroom kit', 'required', 'Builder tasks'],
  ['Install the screen if the venue approves the bracket.', 'Install the screen', 'conditional', 'Builder tasks'],
] as const;
const coordinated = [
  ['In a classroom quiz, suppose a client asks a designer to print two posters and the designer must mail copies.', 'the designer must mail copies', 'context', 'Context'],
  ['For a training scenario, imagine a company needs you to write an invoice template and you must deliver the workbook.', 'you must deliver the workbook', 'context', 'Context'],
  ['A fictional customer asks the builder to install a screen while staff must collect the old unit.', 'staff must collect the old unit', 'context', 'Context'],
  ['Suppose a client asks you to produce two signs, but please create one poster for our event.', 'create one poster for our event', 'required', 'Builder tasks'],
  ['Suppose a client asks you to produce two signs, but please create one poster for our event and we will send the artwork.', 'we will send the artwork', 'required', 'Client inputs'],
  ['Imagine you are the designer and you must create the name cards for our actual event.', 'you must create the name cards for our actual event', 'required', 'Builder tasks'],
] as const;

const embedded = [
  'The example screen shows how to change the invoice currency!',
  'Support mentioned that they would normally change the invoice currency!',
  'The example screen shows:\nChange the invoice currency!',
];

const [guarded, firstAssist, laterAssist, punctuationFix] = await Promise.all(paths.map((path, index) => loadTree(path, revisions[index])));
type Tree = Awaited<ReturnType<typeof loadTree>>;
function verify(tree: Tree, text: string, statement: string, quote: string, retainSourceDetails: boolean) {
  try {
    return tree.verify(sourceOf(text), { records: [candidate({ id: 'task', type: 'deliverable', statement, quote })] }, { retainSourceDetails });
  } catch (error) {
    if (error instanceof tree.VerificationError) return null;
    throw error;
  }
}

function firstPass(tree: Tree, assisted: boolean) {
  let retainedAtoms = 0;
  let completeTasks = 0;
  let exactQuotes = 0;
  let correctPunctuationDisposition = 0;
  for (const [text, statement, keys] of details) {
    const review = verify(tree, text, statement, text, assisted);
    const lines = review ? tree.derive(review, {}).lines.filter(line => line.category === 'Builder tasks') : [];
    const outputs = (['brief', 'checklist'] as const).map(view => tree.serializeOutput(lines, view));
    const kept = keys.filter(key => outputs.every(output => output.includes(key))).length;
    retainedAtoms += kept;
    completeTasks += Number(kept === keys.length);
  }
  for (const [passage, words, expected] of punctuation) {
    const text = '📎 Notes\r\n' + passage;
    const record = verify(tree, text, words + '.', words + '.', assisted)?.records[0];
    const span = record?.evidence;
    exactQuotes += Number(Boolean(span && span.quote === words && text.slice(span.start, span.end) === words &&
      text.slice(span.clauseStart, span.clauseEnd) === passage));
    correctPunctuationDisposition += Number(record?.commitment === expected);
  }
  return {
    revision: tree.revision,
    retainSourceDetails: assisted,
    retainedDetailAtoms: [retainedAtoms, details.flatMap(item => item[2]).length],
    completeDetailTasks: [completeTasks, details.length],
    terminalPunctuationExactEvidence: [exactQuotes, punctuation.length],
    terminalPunctuationCorrectDisposition: [correctPunctuationDisposition, punctuation.length],
    ...classify(tree, reported),
  };
}

function classify(tree: Tree, cases: typeof reported | typeof coordinated) {
  let correctReported = 0;
  let correctGenuine = 0;
  let exactQuotes = 0;
  for (const [text, quote, expected, expectedCategory] of cases) {
    const review = verify(tree, text, quote, quote, false);
    const record = review?.records[0];
    const line = review ? tree.derive(review, {}).lines.find(item => item.recordId === 'task') : null;
    const correctDisposition = record?.commitment === expected && line?.category === expectedCategory;
    if (expected === 'context') correctReported += Number(correctDisposition);
    else correctGenuine += Number(correctDisposition);
    const span = record?.evidence;
    exactQuotes += Number(Boolean(span && span.quote === quote && text.slice(span.start, span.end) === quote));
  }
  return {
    reportedAssignmentsCorrectlyContextual: [correctReported, cases.filter(item => item[2] === 'context').length],
    genuineWorkCorrectlyRetained: [correctGenuine, cases.filter(item => item[2] !== 'context').length],
    exactReportedAndGenuineEvidence: [exactQuotes, cases.length],
  };
}

function embeddedPunctuation(tree: Tree) {
  const statement = 'Change the invoice currency.';
  const footer = 'Fix the footer capitalization.';
  let falseCommits = 0;
  let rejections = 0;
  for (const text of embedded) {
    const records = [footer, statement].map((value, index) =>
      candidate({ id: `record-${index}`, type: 'deliverable', statement: value, quote: value }));
    try {
      const review = tree.verify(sourceOf(`${footer} ${text}`), { records });
      falseCommits += Number(review.records.some(record => record.id === 'record-1' && record.status === 'confirmed'));
    } catch (error) {
      if (!(error instanceof tree.VerificationError) || error.message !== 'quote-not-found') throw error;
      rejections++;
    }
  }
  return {
    revision: tree.revision,
    embeddedStatementsConfirmed: [falseCommits, embedded.length],
    invalidEmbeddedQuotesRejected: [rejections, embedded.length],
    terminalPunctuationExactEvidence: firstPass(tree, false).terminalPunctuationExactEvidence,
  };
}

const result = {
  study: '2026-12-14-scope-retention-controlled-verifier',
  evidenceType: 'Developer-visible paired fixed-candidate verifier replay',
  reproduction: {
    command: 'node scripts/compare-controlled-verifier.ts <bb454f9 checkout> <837cd95 checkout> <3038bac checkout> <b15d05d checkout> --check',
    currentAssertions: 'node --test tests/hardening.test.ts',
    fixtures: ['scripts/compare-controlled-verifier.ts', 'tests/hardening.test.ts'],
  },
  notes: [
    'Every pair receives the same synthetic request and the same supplied candidate record. No provider calls, private sources, held-out inputs or model grading are used.',
    'The first pair uses 18 cases: 8 tasks with 10 keyed delivery details, 4 terminal-punctuation cases and 6 scenario controls. A detail counts only when present in both the copied brief and checklist under Builder tasks. Complete tasks retain all keyed details.',
    'The terminal-punctuation check requires the exact UTF-16 source span and enclosing passage. Three cases should remain required and one should remain an open question.',
    'The second pair uses six additional requests with coordinated clauses. Three reported assignments should appear as context, two genuine builder tasks should stay confirmed, and one actual client promise should stay under Client inputs. Exact evidence is checked independently of the disposition.',
    'The pairs share scenario families, including a classroom poster request, a simulated invoice and genuine role-framed work. The 24 request texts are distinct. The classroom poster and literal title patterns also appeared in the earlier published qualification diagnostic.',
    'Three additional cases check an example, reported work and a colon-introduced illustration. Their full supplied batch also contains one genuine task. The patched verifier rejects the invalid batch so the existing bounded repair can request valid quotes. The independent punctuation positives are reused.',
    'These controls isolate mechanics with known candidate records. They do not estimate extraction coverage, actual customer outcomes, intake safety or a deployed application effect.',
  ],
  comparisons: {
    sourceDetailsAndEvidence: {
      cases: details.length + punctuation.length + reported.length,
      guarded: firstPass(guarded, false),
      firstAssist: firstPass(firstAssist, true),
    },
    coordinatedReportedAssignments: {
      cases: coordinated.length,
      firstCandidate: { revision: firstAssist.revision, ...classify(firstAssist, coordinated) },
      coordinatedFix: { revision: laterAssist.revision, ...classify(laterAssist, coordinated) },
    },
    embeddedPunctuation: {
      cases: embedded.length,
      semanticCandidate: embeddedPunctuation(laterAssist),
      punctuationFix: embeddedPunctuation(punctuationFix),
    },
  },
};
const receipt = new URL('../benchmarks/runs/2026-12-14-scope-retention/controlled-verifier.json', import.meta.url);
const serialized = JSON.stringify(result, null, 2) + '\n';
if (mode === '--write') writeFileSync(receipt, serialized);
else if (mode === '--check') assert.equal(readFileSync(receipt, 'utf8').replaceAll('\r\n', '\n'), serialized);
console.log(JSON.stringify(result.comparisons));
