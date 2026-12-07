import assert from 'node:assert/strict';
import test from 'node:test';
import type { CandidateRecord } from '../src/core/model.ts';
import { verify } from '../src/core/verify.ts';
import { candidate, sourceOf } from './fixtures/candidates.ts';

function read(source: string, change: Partial<CandidateRecord> & Pick<CandidateRecord, 'statement' | 'quote'>) {
  return verify(sourceOf(source), { records: [candidate({ id: 'focus', ...change })] }).records[0];
}

test('preserves the requested field order when the candidate swaps it', () => {
  const source = 'Use SKU before Quantity.';
  const checked = read(source, { statement: 'Use Quantity before SKU.', quote: source });
  assert.equal(checked.status, 'confirmed');
  assert.equal(checked.statement, source);
});

test('indirect uncertainty stays open beside permission to use the same feature', () => {
  const hedge = "I'm not sure whether people need SMS alerts.";
  assert.equal(read(hedge, { statement: 'Include SMS alerts.', quote: 'need SMS alerts' }).status, 'unclear');
  const directive = 'Customers can receive SMS alerts.';
  assert.equal(read(directive, { statement: directive, quote: directive }).status, 'confirmed');
});

test('an example and a past launch fact stay contextual while a fresh directive is confirmed', () => {
  const source = 'At our last launch, the home page had a carousel. Add a navigation menu, such as a drawer.';
  const review = verify(sourceOf(source), { records: [
    candidate({ id: 'old', statement: 'Include a carousel.', quote: 'a carousel' }),
    candidate({ id: 'menu', statement: 'Add a navigation menu.', quote: 'Add a navigation menu' }),
    candidate({ id: 'example', statement: 'Add a drawer.', quote: 'a drawer' }),
  ] });
  assert.deepEqual(review.records.map(({ status }) => status), ['context', 'confirmed', 'context']);
});

test('triggers and negative restrictions keep source guards attached', () => {
  const approval = 'Staff must publish the page when the client approves the wording.';
  const publish = read(approval, { statement: 'Staff must publish the page.', quote: 'Staff must publish the page', actor: 'staff' });
  assert.equal(publish.commitment, 'conditional');
  assert.match(publish.guard ?? '', /when the client approves the wording/u);
  const restricted = 'Do not use the new checkout until the owner approves.';
  const checkout = read(restricted, { statement: 'Do not use the new checkout.', quote: 'Do not use the new checkout', commitment: 'excluded' });
  assert.equal(checkout.commitment, 'conditional');
  assert.equal(checkout.type, 'exclusion');
  assert.match(checkout.guard ?? '', /until the owner approves/u);
});

test('a quoted question and a client-supplied input retain their intended roles', () => {
  const heading = 'Replace the heading with “When should we call?”';
  const headingRecord = read(heading, { statement: heading, quote: heading });
  assert.equal(headingRecord.status, 'confirmed');
  assert.equal(headingRecord.guard, null);
  const input = 'Use the product names I send.';
  const inputRecord = read(input, { statement: 'The client supplies the product names.', quote: 'the product names I send', type: 'responsibility' });
  assert.equal(inputRecord.type, 'responsibility');
  assert.equal(inputRecord.actor, 'client');
});

test('a specified customer outcome prevents a second booking question', () => {
  const booking = 'Let customers book a class online.';
  const authority = 'Only staff can confirm a place.';
  const outcome = 'When they press Book, show a pending notice.';
  const records = [
    candidate({ id: 'booking', statement: booking, quote: booking, type: 'feature' }),
    candidate({ id: 'staff', statement: authority, quote: authority, type: 'constraint', actor: 'staff' }),
    candidate({ id: 'notice', statement: outcome, quote: outcome, type: 'feature' }),
  ];
  const review = verify(sourceOf([booking, authority, outcome].join(' ')), { records });
  assert(!review.records.some((record) => record.field === 'booking.feedback'));
  assert(review.records.find((record) => record.id === 'notice')?.guard);
});

test('an explicit request to leave checkout unchanged is a valid exclusion of changes', () => {
  const source = '🌿 Spring update\r\nAdd   a “Café” tab.\r\nLeave checkout as it is.';
  const review = verify(sourceOf(source), { records: [
    candidate({ id: 'tab', statement: 'Add a “Café” tab.', quote: 'Add   a “Café” tab.', context: '🌿 Spring update Add   a “Café” tab.' }),
    candidate({ id: 'checkout', type: 'exclusion', commitment: 'excluded', statement: 'Leave checkout as it is.', quote: 'Leave checkout as it is.',
      context: '🌿 Spring update Add   a “Café” tab. Leave checkout as it is.' }),
  ] });
  const checkout = review.records.find((record) => record.id === 'checkout');
  assert.equal(checkout?.commitment, 'excluded');
  assert(checkout.evidence);
  assert.equal(source.slice(checkout.evidence.start, checkout.evidence.end), 'Leave checkout as it is.');
  assert(review.records.some((record) => record.id === 'tab' && record.status === 'confirmed'));
});
