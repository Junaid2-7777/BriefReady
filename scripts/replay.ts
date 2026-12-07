import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import type { CandidateRecord, CheckedRecord, Review, Source } from '../src/core/model.ts';
import { derive, serializeOutput } from '../src/core/projections.ts';
import { VerificationError, verify, verifyRecord } from '../src/core/verify.ts';
import { abstentionReplay, hedgeReplay } from '../tests/fixtures/replay-cases.ts';

function quoteOnly(source: Source, candidate: CandidateRecord): CheckedRecord[] {
  if (!candidate.quote) return [];
  const start = source.text.indexOf(candidate.quote);
  if (start < 0) return [];
  const end = start + candidate.quote.length;
  const { id, type, statement, commitment, actor, quantity, phase, guard, field } = candidate;
  return [{ id, type, statement, commitment, actor, quantity, phase, guard, field, status: 'confirmed', reason: 'Quote located',
    evidence: { sourceId: source.id, start, end, clauseStart: start, clauseEnd: end, quote: candidate.quote, reason: 'Quote located' }, decision: null }];
}

function present(review: Review) {
  const { lines, questions } = derive(review, {});
  return {
    records: review.records.map(({ id, status, commitment, evidence, reason }) => ({ id, status, commitment, evidence, reason })),
    brief: serializeOutput(lines, 'brief'),
    checklist: serializeOutput(lines, 'checklist'),
    builderTasks: lines.filter(line => line.category === 'Builder tasks').map(({ recordId, text }) => ({ recordId, text })),
    questions: questions.map(({ text }) => text),
  };
}

const { source, candidates } = hedgeReplay;
const quoteArm = present({ source, records: candidates.records.flatMap(candidate => quoteOnly(source, candidate)) });
const clauseArm = present({ source, records: candidates.records.flatMap(candidate => {
  const record = verifyRecord(source, candidate);
  return record ? [record] : [];
}) });
const fullArm = present(verify(source, candidates));

const quotePayment = quoteArm.records.find(record => record.id === 'payment');
const clausePayment = clauseArm.records.find(record => record.id === 'payment');
const fullPayment = fullArm.records.find(record => record.id === 'payment');
assert.equal(quotePayment?.status, 'confirmed');
assert.equal(clausePayment?.status, 'unclear');
assert.equal(fullPayment?.status, 'unclear');
assert(quoteArm.builderTasks.some(task => task.recordId === 'payment'));
assert(!clauseArm.builderTasks.some(task => task.recordId === 'payment'));
assert(!fullArm.builderTasks.some(task => task.recordId === 'payment'));
assert(fullArm.questions.some(question => /\bpay(?:ment)?\b/i.test(question)));
for (const arm of [quoteArm, clauseArm, fullArm]) {
  assert(arm.builderTasks.some(task => task.recordId === 'booking-page'));
}

let refusal: string | null = null;
try {
  verify(abstentionReplay.source, abstentionReplay.candidates);
} catch (error) {
  if (!(error instanceof VerificationError)) throw error;
  refusal = error.code;
}
assert.equal(refusal, 'UNVERIFIED_EXTRACTION');

const hashed = ['src/core/evidence.ts', 'src/core/meaning.ts', 'src/core/verify.ts', 'src/core/decisions.ts', 'src/core/projections.ts'];
const trace = {
  provenance: 'Offline replay of fictional requests and hand-constructed candidates',
  sha256: Object.fromEntries(hashed.map(path => [path, createHash('sha256').update(readFileSync(path)).digest('hex')])),
  runs: [
    { ...hedgeReplay, firstDivergence: { recordId: 'payment', gate: 'Enclosing clause and commitment', quoteOnly: quotePayment?.status, clauseAware: clausePayment?.status, full: fullPayment?.status },
      quoteOnly: quoteArm, clauseAware: clauseArm, full: fullArm, assertions: ['Payment is a builder task only in the deliberately weakened quote arm', 'All three arms retain the unrelated booking page', 'The full checker exposes payment as a question'] },
    { ...abstentionReplay, fullError: refusal, assertions: ['An unlocatable candidate rejects the entire review'] },
  ],
};

if (process.argv.includes('--json')) {
  console.log(JSON.stringify(trace, null, 2));
} else {
  console.log('Offline replay · fictional inputs and hand-constructed candidates');
  console.log(`Source: ${source.text}`);
  console.log('Enclosing clause check: payment changed from a confirmed builder task to an open decision.');
  console.log(`Full checklist:\n${fullArm.checklist}\n`);
  console.log(`First client question: ${fullArm.questions[0]}`);
  console.log(`Negative control: ${abstentionReplay.id} → ${refusal}. No review was returned.`);
}
