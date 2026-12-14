import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const directory = dirname(fileURLToPath(import.meta.url));
const repo = resolve(directory, '../../..');
const fixtureBytes = (await readFile(join(directory, 'targeted-cases.json'), 'utf-8')).replace(/\r\n/g, '\n');
const fixtureHash = createHash('sha256').update(fixtureBytes).digest('hex');
const frozenHash = '4f3c89a3487800883fbd3ee77374511203a472f02cdd01a4cbeb1d8d6e69ece3';
if (fixtureHash !== frozenHash) throw new Error('The preregistered targeted fixture has changed.');
const suite = JSON.parse(fixtureBytes);
const snapshotParent = resolve(tmpdir());
const snapshot = await mkdtemp(join(snapshotParent, 'briefready-targeted-'));
const archive = join(snapshot, 'source.tar');

const reasons = {
  arithmetic: 'arithmetic_question',
  'personal-wish': 'personal_request',
  noise: 'unreadable_input',
  social: 'social_only',
  'help-only': 'needs_context',
};

const purposeLanguage = /\b(?:able to|let its callers do|decisions?|represent|what .{1,65}cover|how .{1,65} used|who .{1,50}for)\b/i;

function record(id, type, quote, fields = {}) {
  return {
    id, type, quote, statement: quote, context: quote, commitment: 'required',
    actor: null, quantity: null, phase: null, guard: null, field: null,
    reason: 'Source-backed fixture for the in-process extractor.', question: null, affects: [], alternatives: [], ...fields,
  };
}

function fixtureRecords(entry) {
  if (!entry.task) return [];
  const task = record('task', 'deliverable', entry.task);
  if (entry.question === 'none') {
    const unchanged = entry.scope.at(-1) + '.';
    return [task, record('unchanged', 'exclusion', unchanged, { commitment: 'excluded' })];
  }
  if (entry.id === 'TI23') {
    const approval = 'only if the garden committee approves it';
    const canopy = 'Show a removable canopy only if the garden committee approves it.';
    return [task, record('canopy', 'feature', canopy, { commitment: 'conditional', guard: approval }),
      record('accessible-path', 'constraint', 'Keep the existing accessible path clear.')];
  }
  return [task];
}

function exactSpan(span, source) {
  return span.sourceId === source?.id && [span.start, span.end, span.clauseStart, span.clauseEnd].every(Number.isInteger)
    && 0 <= span.clauseStart && span.clauseStart <= span.start && span.start < span.end && span.end <= span.clauseEnd
    && span.clauseEnd <= source.text.length && source.text.slice(span.start, span.end) === span.quote;
}

try {
  execFileSync('git', ['archive', '--format=tar', `--output=${archive}`, suite.pinnedCode, 'package.json', 'src'], { cwd: repo });
  execFileSync('tar', ['-xf', archive, '-C', snapshot]);
  let networkAttempts = 0;
  globalThis.fetch = async () => {
    networkAttempts++;
    throw new Error('The local-only smoke must not call fetch.');
  };
  const { createApiHandler } = await import(pathToFileURL(join(snapshot, 'src/server/api.ts')));
  const { derive, serializeOutput } = await import(pathToFileURL(join(snapshot, 'src/core/projections.ts')));
  const rows = [];
  for (const entry of suite.cases) {
    const extractedTexts = [];
    const handler = createApiHandler({
      env: { ADAPTION_API_KEY: 'targeted-fixture', BRIEFREADY_INTAKE: 'guarded' },
      allowRepair: false,
      extract: async (text) => {
        extractedTexts.push(text);
        return { candidates: { records: fixtureRecords(entry) }, model: 'injected-fixture', usage: null };
      },
    });
    const response = await handler(new Request('https://briefready.invalid/api/reviews', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text: entry.text, revision: 1, intake: 'v1' }),
    }));
    const body = await response.json();
    const held = body.outcome === 'held';
    const reviewed = body.outcome === 'reviewed';
    const source = body.review?.source ?? body.source;
    const sourceExact = source?.text === entry.text && source?.revision === 1 && source?.kind === 'request';
    const recordEvidence = (body.review?.records ?? []).flatMap((row) => row.evidence ? [row.evidence] : []);
    const intakeEvidence = held ? body.intake.evidence : body.intake?.excluded ?? [];
    const exactRecordSpans = recordEvidence.filter(span => exactSpan(span, source)).length;
    const exactIntakeSpans = intakeEvidence.filter(span => exactSpan(span, source)).length;
    const recordSpansExact = exactRecordSpans === recordEvidence.length;
    const intakeSpansExact = exactIntakeSpans === intakeEvidence.length;
    const { lines, questions } = reviewed ? derive(body.review, {}) : { lines: [], questions: [] };
    const builderLines = lines.filter(line => line.category === 'Builder tasks' && line.provenance === 'source').map(line => line.text);
    const firstQuestion = questions[0]?.text ?? null;
    const questionPassed = entry.question === 'none' ? firstQuestion === null
      : entry.question === 'purpose' ? firstQuestion !== null && purposeLanguage.test(firstQuestion) && !!questions[0].affected.length : null;
    const brief = reviewed ? serializeOutput(lines, 'brief') : '';
    const checklist = reviewed ? serializeOutput(lines, 'checklist') : '';
    const missingExportPhrases = (entry.scope ?? []).filter(phrase => ![brief, checklist].every(text => text.toLowerCase().includes(phrase.toLowerCase())));
    const holdPassed = response.status === 200 && held && body.intake.reason === reasons[entry.class] && !body.review
      && extractedTexts.length === 0 && body.meta?.attempts === 0 && sourceExact && intakeSpansExact;
    const reviewPassed = response.status === 200 && reviewed && sourceExact && body.intake.kind === 'project' && !intakeEvidence.length
      && builderLines.length > 0 && recordSpansExact && extractedTexts.every(text => text === entry.text);
    rows.push({
      id: entry.id, class: entry.class, gate: entry.gate, expected: entry.expect,
      expectedReason: reasons[entry.class] ?? null, http: response.status,
      outcome: body.outcome ?? 'error', observedReason: body.intake?.reason ?? body.error?.code ?? null,
      path: extractedTexts.length ? 'injected-extractor' : 'no-extractor', extractorInvocations: extractedTexts.length,
      expectedIntakePassed: entry.expect === 'hold' ? holdPassed : reviewPassed,
      sourceExact, evidence: { exactRecordSpans, recordSpans: recordEvidence.length, exactIntakeSpans, intakeSpans: intakeEvidence.length },
      firstQuestion, questionPassed, missingExportPhrases, builderLines,
    });
  }
  const tally = (group, predicate) => ({ passed: group.filter(predicate).length, scheduled: group.length });
  const controls = rows.filter(row => row.expected === 'review');
  const clearHolds = rows.filter(row => row.expected === 'hold' && row.gate === 'clear');
  const probes = rows.filter(row => row.gate === 'probe');
  const lane = {
    clearHolds: tally(clearHolds, row => row.expectedIntakePassed),
    genuineWorkReviews: tally(controls, row => row.expectedIntakePassed),
    unsupportedFalseHolds: controls.filter(row => row.outcome === 'held').map(row => row.id),
    alternateMethodProbes: tally(probes, row => row.expectedIntakePassed),
    sparseFirstQuestions: tally(controls.filter(row => suite.cases.find(entry => entry.id === row.id).question === 'purpose'), row => row.questionPassed),
    completeControls: tally(controls.filter(row => suite.cases.find(entry => entry.id === row.id).question === 'none'), row => row.questionPassed && !row.missingExportPhrases.length),
    keyedExportControls: tally(controls, row => !row.missingExportPhrases.length),
    missedClearMethods: clearHolds.filter(row => !row.expectedIntakePassed).map(row => row.id),
    missedProbes: probes.filter(row => !row.expectedIntakePassed).map(row => row.id),
  };
  const receipt = {
    id: suite.id, pin: suite.pinnedCode, frozenCaseSha256: fixtureHash, node: process.version,
    terminalRows: rows.length, networkAttempts, retries: 0,
    protocol: 'In-process negotiated POST /api/reviews in guarded mode. Exact Git archive of the pinned tree, no live extraction. A local extraction fixture supplies affirmative records for genuine work and an empty batch for other fallthroughs.',
    guardedIntakeGate: lane.clearHolds.passed === lane.clearHolds.scheduled && !lane.unsupportedFalseHolds.length ? 'passed' : 'failed',
    summary: lane, rows,
  };
  if (networkAttempts) throw new Error(`Expected no external fetches. Observed ${networkAttempts}.`);
  const output = process.argv[2] ? resolve(process.argv[2]) : join(directory, 'targeted-receipt.json');
  await writeFile(output, JSON.stringify(receipt, null, 2) + '\n');
  console.log(JSON.stringify({ terminalRows: receipt.terminalRows, guardedIntakeGate: receipt.guardedIntakeGate, networkAttempts, ...lane }));
  if (receipt.guardedIntakeGate === 'failed') process.exitCode = 1;
} finally {
  if (dirname(snapshot) !== snapshotParent || !snapshot.startsWith(join(snapshotParent, 'briefready-targeted-'))) {
    throw new Error('Expected a dedicated temporary snapshot directory.');
  }
  await rm(snapshot, { recursive: true, force: true });
}
