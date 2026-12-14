import assert from 'node:assert/strict';
import { test } from 'node:test';
import { derive, serializeOutput } from '../src/core/projections.ts';
import { verify, verifyRecord } from '../src/core/verify.ts';
import { candidate, sourceOf } from './fixtures/candidates.ts';

test('first-person approval keeps the literal guard and names the client in the question', () => {
  for (const pronoun of ['we', 'I']) {
    const guard = 'only after ' + pronoun + ' approve the proof';
    const task = 'Print 40 sponsor cards';
    const source = task + ' ' + guard + '.';
    const records = [candidate({ id: 'cards', type: 'deliverable', quote: task, statement: task + '.' })];
    const open = verify(sourceOf(source), { records });
    assert.equal(open.records[0].guard, guard);
    const [question] = derive(open, {}).questions;
    assert.equal(question.text, 'Has the client approved the proof?');
    assert.equal(question.record.statement, 'Approval from the client is unconfirmed.');
    assert.equal(question.record.evidence?.quote, guard);
    const closed = verify(sourceOf(source + ' ' + (pronoun === 'we' ? 'We' : 'I') + ' have approved the proof.'), { records });
    assert.equal(derive(closed, {}).questions.length, 0);
  }
});

test('an exception narrows the positive instruction and only the exception object is excluded', () => {
  for (const [text, task, exception, target] of [
    ['Allow 2 renewals per book except for reserved titles.', 'Allow 2 renewals per book', 'except for reserved titles.', 'reserved titles'],
    ['Import active accounts except trial accounts.', 'Import active accounts', 'except trial accounts.', 'trial accounts'],
    ['Export receipts without customer names.', 'Export receipts', 'without customer names.', 'customer names'],
    ['Prepare the filing package excluding originals.', 'Prepare the filing package', 'excluding originals.', 'originals'],
    ['Print 20 tickets, no badges.', 'Print 20 tickets', 'no badges.', 'badges'],
    ['Design a dashboard with no login at launch.', 'Design a dashboard', 'no login at launch.', 'login'],
  ]) {
    for (const quote of [task, text]) {
      const source = sourceOf(text);
      const review = verify(source, { records: [
        candidate({ id: 'task', type: 'deliverable', quote, statement: task + '.' }),
        candidate({ id: 'omission', type: 'feature', quote: target, statement: 'Include ' + target + '.' }),
      ] });
      const [positive, negative] = review.records;
      assert.equal(positive.commitment, 'required', text);
      assert.equal(positive.type, 'deliverable');
      assert.equal(positive.statement, text);
      assert.equal(negative.commitment, 'excluded', text);
      assert.equal(negative.statement, exception);
      assert.equal(negative.evidence?.quote, target);
      for (const record of [positive, negative]) {
        assert(record.evidence);
        assert.equal(text.slice(record.evidence.clauseStart, record.evidence.clauseEnd), text);
      }
      const { lines } = derive(review, {});
      assert.deepEqual(lines.map(line => line.category), ['Builder tasks', 'Exclusions']);
      for (const surface of ['brief', 'checklist'] as const) {
        const exported = serializeOutput(lines, surface);
        assert(exported.includes(text) && exported.includes(exception));
      }
    }
  }
});

test('a broad exact source quote can substantiate only a separately supported negative subject', () => {
  const text = 'At launch, export up to 12 invoices without customer names.';
  const source = sourceOf(text);
  const task = candidate({ id: 'export', type: 'deliverable', quote: 'export up to 12 invoices', statement: 'Export 12 invoices.', quantity: '12 invoices' });
  const omission = candidate({ id: 'omit', type: 'exclusion', commitment: 'excluded', quote: text, statement: 'No customer names.' });
  const [affirmative, restriction] = verify(source, { records: [task, omission] }).records;
  assert.equal(affirmative.statement, text);
  assert.equal(affirmative.quantity, 'up to 12 invoices');
  assert.equal(affirmative.phase, 'launch');
  assert.equal(restriction.type, 'exclusion');
  assert.equal(restriction.statement, 'At launch, without customer names.');
  assert.equal(restriction.phase, 'launch');
  assert.equal(restriction.evidence?.quote, text);
  assert.throws(() => verifyRecord(source, { ...omission, statement: 'No invoices.' }), /exclusion-not-supported/u);
});

test('approval affects both a bounded task and its restriction without becoming the quantity', () => {
  const text = 'If 3 editors approve, print up to 12 flyers excluding prices.';
  const source = sourceOf(text);
  const run = (quote: string, quantity: string) => verifyRecord(source,
    candidate({ id: 'flyers', type: 'deliverable', quote, quantity, statement: 'Print 12 flyers with prices.' }))!;
  const work = run('flyers', '12');
  assert.equal(work.commitment, 'conditional');
  assert.equal(work.type, 'deliverable');
  assert.equal(work.statement, text);
  assert.equal(work.quantity, 'up to 12');
  assert.equal(work.guard, 'If 3 editors approve');
  assert.equal(run('flyers', '3').quantity, null);
  const omitted = run('prices', '12');
  assert.equal(omitted.type, 'exclusion');
  assert.equal(omitted.guard, work.guard);
  assert.equal(omitted.quantity, null);
});

test('quantity ceilings, allocation units and frequency stay attached to the correct task', () => {
  for (const [text, fragment, expected] of [
    ['Allow 2 renewals per book except for reserved titles.', '2 renewals', '2 renewals per book'],
    ['Design 3 flyers with no more than 4 colours each.', '4 colours', 'no more than 4 colours each'],
    ['Return no fewer than 10 results per page.', '10 results', 'no fewer than 10 results per page'],
    ['Return no less than 5 rows.', '5 rows', 'no less than 5 rows'],
  ]) {
    const row = verifyRecord(sourceOf(text), candidate({ id: 'limit', type: 'constraint', statement: text, quote: text, quantity: fragment }))!;
    assert.equal(row.quantity, expected);
    assert.equal(row.commitment, 'required');
  }
  for (const text of ['Retry failed deliveries once.', 'Refresh once per day.', 'Print the receipt only once.']) {
    const record = verifyRecord(sourceOf(text), candidate({ id: 'task', statement: text, quote: text }))!;
    assert.equal(record.commitment, 'required');
    assert.equal(record.guard, null);
  }
  const approval = 'Publish the notice only once the owner approves.';
  assert.equal(verifyRecord(sourceOf(approval), candidate({ id: 'task', statement: approval, quote: approval }))!.guard,
    'only once the owner approves');
});

test('standalone prohibitions, exceptions to exclusions and literal text retain their direction', () => {
  for (const text of ['At launch, no payments.', 'For the order, no delivery on Sundays.',
    'For the print version, no animation.', 'In the final design, no branding.',
    'Do not export invoices without permission.', 'Exclude all fees except delivery charges.']) {
    const row = verifyRecord(sourceOf(text), candidate({ id: 'item', statement: text, quote: text.includes('delivery charges') ? 'delivery charges' : text }))!;
    assert.equal(row.commitment, 'excluded');
    assert.equal(row.statement, text);
  }
  for (const text of ['Leave out expired members except honorary members.', 'No other text needs changing.', 'Leave everything else unchanged.']) {
    const row = verifyRecord(sourceOf(text), candidate({ id: 'rule', type: 'constraint', statement: text, quote: text }))!;
    assert.equal(row.type, 'constraint');
    assert.equal(row.statement, text);
  }
  const copy = 'Replace “Welcome, no exceptions” with “Sign up without a fee”.';
  const row = verifyRecord(sourceOf(copy), candidate({ id: 'copy', statement: copy, quote: 'without a fee' }))!;
  assert.equal(row.statement, copy);
  assert.equal(row.commitment, 'required');
});
