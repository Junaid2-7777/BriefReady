import assert from 'node:assert/strict';
import test from 'node:test';
import type { CandidateRecord } from '../src/core/model.ts';
import { derive, serializeOutput, serializeQuestions } from '../src/core/projections.ts';
import { verify } from '../src/core/verify.ts';
import { candidate, sourceOf } from './fixtures/candidates.ts';

const pageWork = 'Build up to 12 catalogue pages.';
const logo = 'We will supply the logo.';
const payment = 'No payments at launch.';
const map = 'Include a venue map only if the council approves publication.';
const source = sourceOf([pageWork, logo, payment, map].join(' '));

function reviewOf(revision = 1) {
  const candidates: CandidateRecord[] = [
    candidate({ id: 'pages', type: 'deliverable', statement: pageWork, quote: pageWork, quantity: 'up to 12', field: 'pages' }),
    candidate({ id: 'logo', type: 'responsibility', statement: logo, quote: logo, actor: 'client', field: 'client.logo' }),
    candidate({ id: 'payment', type: 'exclusion', statement: payment, quote: payment, commitment: 'excluded', phase: 'launch', field: 'payment' }),
    candidate({ id: 'map', statement: map, quote: map, commitment: 'conditional', guard: 'the council approves publication', field: 'map' }),
  ];
  return verify(sourceOf(source.text, revision), { records: candidates });
}

test('checklist keeps client inputs, launch exclusion and the map prerequisite visible', () => {
  const { lines } = derive(reviewOf(), {});
  const locate = (id: string) => lines.find(line => line.recordId === id);
  assert.equal(locate('pages')?.category, 'Builder tasks');
  assert.equal(locate('logo')?.category, 'Client inputs');
  assert.equal(locate('payment')?.category, 'Exclusions');
  assert.match(locate('payment')?.text ?? '', /at launch/i);
  assert.match(locate('map')?.text ?? '', /only if.+council approves publication/i);
  assert(serializeOutput(lines, 'brief').includes(logo));
  assert(serializeOutput(lines, 'checklist').includes(payment));
});

test('stronger quantity stays a user note and previous quantity leaves active scope', () => {
  const review = reviewOf();
  const edit = { recordId: 'pages', sourceRevision: 1, text: 'Build up to 20 catalogue pages.' };
  const { lines, questions } = derive(review, { pages: edit });
  const pageLines = lines.filter(line => line.recordId === 'pages');
  assert(pageLines.some(line => line.category === 'User notes' && line.provenance === 'user' && /\b20\b/.test(line.text)));
  assert(pageLines.some(line => line.category === 'Builder tasks' && /catalogue pages/.test(line.text)));
  assert(pageLines.some(line => line.category === 'To be confirmed'));
  assert(!pageLines.filter(line => line.category !== 'User notes').some(line => /\b(?:12|20)\b/.test(line.text)));
  assert(!/\b20\b/.test(serializeOutput(lines, 'checklist')));
  assert.match(serializeQuestions(questions), /quantity/i);
  const restored = serializeOutput(derive(review, {}).lines, 'checklist');
  const stale = serializeOutput(derive(reviewOf(2), { pages: edit }).lines, 'checklist');
  assert.match(restored, /up to 12/);
  assert.equal(stale, restored);
});

test('holding a checked record moves it out of commitments until source status is restored', () => {
  const review = reviewOf();
  const original = review.records.find(record => record.id === 'pages');
  assert(original?.evidence);
  const hold = { recordId: 'pages', sourceRevision: 1, text: original.statement, status: 'unclear' as const };
  const { lines, questions } = derive(review, { pages: hold });
  assert(lines.some(line => line.recordId === 'pages' && line.category === 'To be confirmed'));
  assert(!lines.some(line => line.recordId === 'pages' && line.category === 'Builder tasks'));
  assert(questions.some(question => question.record.id === 'pages'));
  assert.equal(review.source.text.slice(original.evidence.start, original.evidence.end), pageWork);
  assert(derive(review, {}).lines.some(line => line.recordId === 'pages' && line.category === 'Builder tasks'));
});
