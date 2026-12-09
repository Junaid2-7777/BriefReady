import assert from 'node:assert/strict';
import test from 'node:test';
import type { CandidateRecord } from '../src/core/model.ts';
import { assessEdit, derive, serializeOutput, serializeQuestions } from '../src/core/projections.ts';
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

test('quantity-only edit removes an entire old cap and preserves the underlying job', () => {
  const statement = 'Build no more than 12 catalogue pages.';
  const review = verify(sourceOf(statement), { records: [candidate({
    id: 'pages', type: 'deliverable', statement, quote: statement, quantity: 'no more than 12 catalogue pages',
  })] });
  const { lines } = derive(review, { pages: { recordId: 'pages', sourceRevision: 1, text: 'Build no more than 20 catalogue pages.' } });
  assert.equal(lines.find(line => line.category === 'Builder tasks')?.text, 'Build catalogue pages.');
  assert(lines.some(line => line.category === 'To be confirmed'));
  assert(!/\b(?:12|20)\b/u.test(serializeOutput(lines, 'checklist')));
});

test('removing a cap or entering only a revised count and unit keeps the underlying task', () => {
  for (const [original, quantity, edited] of [
    [pageWork, 'up to 12', 'Build 20 catalogue pages.'],
    [pageWork, 'up to 12', '20 catalogue pages'],
    [pageWork, null, 'Build 20 catalogue pages.'],
    ['Build up to twelve catalogue pages.', 'up to twelve', 'twenty catalogue pages'],
  ] as const) {
    const review = verify(sourceOf(original), { records: [candidate({ id: 'pages', statement: original, quote: original, quantity })] });
    const { lines, questions } = derive(review, { pages: { recordId: 'pages', sourceRevision: 1, text: edited } });
    assert.equal(lines.find((line) => line.category === 'Builder tasks')?.text, 'Build catalogue pages.');
    assert.equal(lines.find((line) => line.category === 'User notes')?.text, edited);
    assert.doesNotMatch(serializeOutput(lines, 'checklist'), /\b(12|20|twelve|twenty)\b/iu);
    assert.match(serializeQuestions(questions), /quantity/iu);
  }
});

test('a changed unit, identifier, date or approval threshold cannot become a quantity-only edit', () => {
  for (const [original, quantity, edited] of [
    [pageWork, '12', 'Build 20 hours.'],
    ['Prepare the room 12 layout.', '12', 'Prepare the room 20 layout.'],
    ['Prepare the proof by 12 December.', '12', 'Prepare the proof by 20 December.'],
    ['Print the leaflet if 12 members approve.', '12', 'Print the leaflet if 20 members approve.'],
  ]) {
    const review = verify(sourceOf(original), { records: [candidate({ id: 'work', statement: original, quote: original, quantity })] });
    const edit = { recordId: 'work', sourceRevision: 1, text: edited };
    const { lines } = derive(review, { work: edit });
    assert.deepEqual(lines.map((line) => line.category), ['User notes', 'To be confirmed']);
  }
});

test('booking examples follow the active decision and its supporting task through edit and restore', () => {
  const booking = 'Let customers book a class online.';
  const review = verify(sourceOf(booking), { records: [candidate({ id: 'booking', statement: booking, quote: booking })] });
  const [original] = derive(review, {}).questions;
  assert.equal(original.record.decision?.alternatives.length, 2);
  const id = original.record.id;
  const held = derive(review, { booking: { recordId: 'booking', sourceRevision: 1, text: booking, status: 'unclear' } });
  const workflow = held.questions.find(({ record }) => record.id === id);
  assert.deepEqual(workflow?.affected, []);
  assert.deepEqual(workflow?.record.decision?.alternatives, []);
  const revised = derive(review, { [id]: { recordId: id, sourceRevision: 1, text: 'A different booking decision' } });
  assert.equal(revised.questions[0].record.decision, null);
  assert.match(revised.questions[0].text, /wording/iu);
  assert.equal(derive(review, {}).questions[0].record.decision?.alternatives.length, 2);
});

test('a change to verbatim replacement copy never inherits its original evidence', () => {
  const statement = 'Replace the label with “Spring  Sale”.';
  const review = verify(sourceOf(statement), { records: [candidate({ id: 'label', type: 'deliverable', statement, quote: statement })] });
  const edit = { recordId: 'label', sourceRevision: 1, text: 'Replace the label with “Spring Sale”.' };
  const { lines } = derive(review, { label: edit });
  assert.equal(assessEdit(review.records[0], edit, 1).state, 'note');
  assert.deepEqual(lines.map(line => line.category), ['User notes', 'To be confirmed']);
  assert.equal(assessEdit(review.records[0], { ...edit, recordId: 'other' }, 1).state, 'original');
});

test('multi-line working notes stay indented below their own output category', () => {
  const review = reviewOf();
  const edit = { recordId: 'pages', sourceRevision: 1, text: 'Ask about handoff\nReview translations separately' };
  const { lines } = derive(review, { pages: edit });
  assert.match(serializeOutput(lines, 'brief'), /User notes\n- Ask about handoff\n  Review translations separately/u);
  assert.doesNotMatch(serializeOutput(lines, 'checklist'), /Review translations/u);
});
