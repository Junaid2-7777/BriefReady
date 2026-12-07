import assert from 'node:assert/strict';
import test from 'node:test';
import { VerificationError, verify } from '../src/core/verify.ts';
import { candidate, sourceOf } from './fixtures/candidates.ts';
import { abstentionReplay, hedgeReplay } from './fixtures/replay-cases.ts';

test('surrounding undecided clause overrides a plausible payment candidate', () => {
  const { source, candidates } = hedgeReplay;
  const review = verify(source, candidates);
  const payment = review.records.find(record => record.id === 'payment');
  assert(payment?.evidence);
  assert.equal(payment.status, 'unclear');
  assert.equal(payment.commitment, 'undecided');
  assert.equal(source.text.slice(payment.evidence.start, payment.evidence.end), 'customers can pay online');
  assert.match(source.text.slice(payment.evidence.clauseStart, payment.evidence.clauseEnd), /haven’t decided/i);
  assert(review.records.some(record => record.id === 'booking-page' && record.status === 'confirmed'));
});

test('unlocatable evidence fails the entire review', () => {
  const { source, candidates } = abstentionReplay;
  assert.throws(() => verify(source, candidates), (error: unknown) => error instanceof VerificationError && error.code === 'UNVERIFIED_EXTRACTION');
});

test('same words in two clauses resolve to the occurrence with the correct speaker', () => {
  const source = sourceOf('Staff can export reports. We haven’t decided whether clients can export reports.');
  const review = verify(source, { records: [candidate({
    id: 'client', statement: 'Clients can export reports.', quote: 'export reports', context: 'whether clients can export reports', actor: 'clients', field: 'client.report-export', question: 'Should clients be able to export reports?',
  })] });
  const record = review.records.find(({ id }) => id === 'client');
  assert(record?.evidence);
  assert.equal(record.evidence.start, source.text.lastIndexOf('export reports'));
  assert.equal(record.status, 'unclear');
  assert.match(source.text.slice(record.evidence.clauseStart, record.evidence.clauseEnd), /whether clients/);
});

test('normalized evidence still addresses the original UTF-16 source across whitespace and punctuation', () => {
  const source = sourceOf('🌿 Spring update\r\nAdd   a “Café” tab.\r\nLeave checkout as it is.');
  const review = verify(source, { records: [candidate({
    id: 'tab', statement: 'Add a “Café” tab.', quote: 'add a "Café" tab', field: 'cafe-tab',
  })] });
  const record = review.records[0];
  assert(record?.evidence);
  assert.equal(record.status, 'confirmed');
  assert.equal(record.evidence.start, source.text.indexOf('Add'));
  assert.equal(record.evidence.end, source.text.indexOf('.'));
  assert.equal(record.evidence.quote, 'Add   a “Café” tab');
  assert.equal(source.text.slice(record.evidence.start, record.evidence.end), record.evidence.quote);
});

test('canonically equivalent accent forms keep the original visible quote and offsets', () => {
  const source = sourceOf('📎 Update the label to “Cafe\u0301”.');
  const record = verify(source, { records: [candidate({
    id: 'label', statement: 'Update the label to “Café”.', quote: 'Update the label to "Café"', type: 'deliverable',
  })] }).records[0];
  assert.equal(record.status, 'confirmed');
  assert(record.evidence);
  assert.equal(record.evidence.start, source.text.indexOf('Update'));
  assert.equal(record.evidence.quote, 'Update the label to “Cafe\u0301”');
  assert.equal(source.text.slice(record.evidence.start, record.evidence.end), record.evidence.quote);
});

test('model role metadata cannot resolve a quote repeated in clauses with different commitments', () => {
  const source = sourceOf('Staff can export reports. We haven’t decided whether clients can export reports.');
  assert.throws(() => verify(source, { records: [candidate({
    id: 'export', statement: 'Export reports.', quote: 'export reports', actor: 'staff',
  })] }), (error: unknown) => error instanceof VerificationError && error.message === 'quote-occurrence-ambiguous');
});

test('required map keeps a prerequisite in the next clause', () => {
  const source = sourceOf('Include a map on the venue page. Only if the council approves publication.');
  const review = verify(source, { records: [candidate({
    id: 'map', statement: 'Include a map on the venue page.', quote: 'Include a map on the venue page.', field: 'map',
  })] });
  const record = review.records[0];
  assert(record?.evidence);
  assert.equal(record.status, 'confirmed');
  assert.equal(record.commitment, 'conditional');
  assert.match(record.guard ?? '', /the council approves publication/i);
  assert.match(source.text.slice(record.evidence.clauseStart, record.evidence.clauseEnd), /only if/i);
});

test('vague website qualifiers stay open while the explicitly requested website remains confirmed', () => {
  const sentence = 'Build a modern website quickly.';
  const review = verify(sourceOf(sentence), { records: [
    candidate({ id: 'D1', type: 'deliverable', statement: 'Build a modern website.', quote: 'Build a modern website', context: sentence }),
    candidate({ id: 'C1', type: 'constraint', statement: 'The website build should be done quickly.', quote: 'quickly', context: sentence, field: 'schedule.speed' }),
    candidate({ id: 'Q1', type: 'quality', statement: 'The website should be modern.', quote: 'modern', context: sentence, field: 'design.style' }),
  ] });
  assert.equal(review.records.find(record => record.id === 'D1')?.status, 'confirmed');
  const pace = review.records.find(record => record.id === 'C1');
  assert.equal(pace?.status, 'unclear');
  assert.equal(pace.evidence?.quote, 'quickly');
  assert.match(pace.decision?.question ?? '', /deadline|timing|how soon/i);
  const look = review.records.find(record => record.id === 'Q1');
  assert.equal(look?.status, 'unclear');
  assert.equal(look.evidence?.quote, 'modern');
  assert.match(look.decision?.question ?? '', /modern/i);
});

test('a longer style quote stays open and an explicitly named theme remains source-backed', () => {
  const vague = 'Build a modern website quickly.';
  const result = verify(sourceOf(vague), { records: [
    candidate({ id: 'W', statement: 'Build a modern website.', quote: 'Build a modern website', type: 'deliverable' }),
    candidate({ id: 'S', statement: 'The website should be modern.', quote: 'modern website', type: 'constraint', field: 'style.modern' }),
  ] });
  assert.equal(result.records[0]?.status, 'confirmed');
  assert.equal(result.records[1]?.status, 'unclear');
  assert.equal(result.records[1]?.evidence?.quote, 'modern website');
  assert.match(result.records[1]?.decision?.question ?? '', /modern look/i);

  const named = 'Apply the modern website theme called Harbour.';
  const review = verify(sourceOf(named), { records: [
    candidate({ id: 'S', statement: named, quote: 'modern website', type: 'constraint', field: 'style.modern' }),
  ] });
  assert.equal(review.records[0]?.status, 'confirmed');
});

test('deduplicates equivalent builder lines and asks about an unspecified reservation method', () => {
  const landing = 'Build one workshop landing page with the existing mailing-list signup.';
  const booking = 'Visitors should be able to reserve a spot.';
  const records = [
    candidate({ id: 'D', statement: landing, quote: landing, type: 'deliverable' }),
    candidate({ id: 'F', statement: landing, quote: landing, type: 'feature' }),
    candidate({ id: 'B', statement: booking, quote: booking, type: 'feature' }),
  ];
  const open = verify(sourceOf(`${landing} ${booking}`), { records });
  assert.equal(open.records.filter((record) => record.statement === landing).length, 1);
  const method = open.records.find((record) => record.field === 'reservation.method');
  assert.equal(method?.evidence?.quote, booking);
  assert.deepEqual(method?.decision?.affects, ['B']);
  assert.equal(method?.decision?.question, 'How should people reserve a spot?');
  const settled = verify(sourceOf(`${landing} ${booking} Embed the existing reservation widget.`), { records });
  assert.equal(settled.records.some((record) => record.field === 'reservation.method'), false);
});

test('a separate location on the approval clause becomes a question alongside the conditional map', () => {
  const map = 'Include a map only if the council approves publication.';
  const guard = 'only if the council approves publication';
  const page = 'Build the venue page.';
  const address = 'We will send the address.';
  const review = verify(sourceOf([page, map, address].join(' ')), { records: [
    candidate({ id: 'V1', type: 'deliverable', statement: page, quote: page, context: page }),
    candidate({ id: 'V2', statement: 'Include a map on the venue page only if the council approves publication.', quote: map, context: map, commitment: 'conditional', guard }),
    candidate({ id: 'V3', type: 'responsibility', statement: 'The client will send the address.', quote: address, context: address, actor: 'client' }),
    candidate({ id: 'V4', type: 'responsibility', statement: 'The council must approve publication of the map.', quote: guard, context: map, commitment: 'conditional', guard }),
  ] });
  const task = review.records.find(record => record.id === 'V2');
  assert.equal(task?.status, 'confirmed');
  assert.equal(task.guard, guard);
  const approval = review.records.find(record => record.id === 'V4');
  assert.equal(approval?.status, 'unclear');
  assert.equal(approval.evidence?.quote, guard);
  assert.equal(approval.decision?.question, 'Has the council approved publication?');
  assert(approval.decision.affects.includes('V2'));
  assert.equal(review.records.find(record => record.id === 'V3')?.actor, 'client');
});

test('an exclusion keeps its launch phase when the model drops the qualifier', () => {
  const source = sourceOf('No payments at launch.');
  const review = verify(source, { records: [candidate({
    id: 'payments', statement: 'Exclude payments.', quote: 'payments', field: 'payment', type: 'exclusion', commitment: 'excluded',
  })] });
  const record = review.records[0];
  assert.equal(record.commitment, 'excluded');
  assert.match(record.phase ?? '', /launch/i);
  assert.match(record.statement, /at launch/i);
});

test('a present approval constraint eliminates a conflicting booking alternative', () => {
  const partial = 'Let customers book a class online.';
  const amendment = 'Only staff can confirm a place.';
  const records = [
    candidate({ id: 'booking', statement: partial, quote: partial, field: 'booking', actor: 'customers' }),
    candidate({
      id: 'confirmation', type: 'workflow', statement: 'What happens after a customer books?', quote: 'book a class online', commitment: 'undecided', field: 'confirmation', question: 'What should happen after a customer presses Book?', affects: ['booking'],
      alternatives: [
        { title: 'Instant reservation', description: 'The system immediately confirms the place.', effects: [{ field: 'confirmation.actor', value: 'system' }, { field: 'confirmation.timing', value: 'immediate' }] },
        { title: 'Request a place', description: 'Staff reviews the request and then confirms the place.', effects: [{ field: 'confirmation.actor', value: 'staff' }, { field: 'confirmation.timing', value: 'after_approval' }] },
      ],
    }),
  ];
  const before = verify(sourceOf(partial), { records });
  assert.equal(before.records.find(({ id }) => id === 'confirmation')?.decision?.alternatives.length, 2);

  const after = verify(sourceOf(`${partial} ${amendment}`, 2), { records: [...records, candidate({
    id: 'authority', type: 'constraint', statement: amendment, quote: amendment, actor: 'staff', field: 'confirmation.actor',
  })] });
  const decision = after.records.find(({ id }) => id === 'confirmation')?.decision;
  assert(after.records.some(record => record.id === 'authority' && record.status === 'confirmed'));
  assert(!decision?.alternatives.some(alternative => alternative.title === 'Instant reservation'));
  assert.equal(decision?.alternatives.length ?? 0, 0);
});

test('compatible-build filtering responds to staff authority with timing still open', () => {
  const booking = 'Let customers book a class online.';
  const authority = 'Staff must confirm reservations.';
  const source = sourceOf(`${booking} ${authority}`);
  const review = verify(source, { records: [
    candidate({ id: 'booking', statement: booking, quote: booking, field: 'booking' }),
    candidate({ id: 'authority', statement: authority, quote: authority, field: 'confirmation.actor', actor: 'staff', type: 'constraint' }),
    candidate({ id: 'confirmation', type: 'workflow', statement: 'What happens after a customer books?', quote: 'book a class online',
      commitment: 'undecided', field: 'confirmation', question: 'What should happen after a customer presses Book?', affects: ['booking'], alternatives: [
        { title: 'Instant reservation', description: 'The system immediately confirms the place.', effects: [{ field: 'confirmation.actor', value: 'system' }, { field: 'confirmation.timing', value: 'immediate' }] },
        { title: 'Staff queue', description: 'Staff confirms the request after review.', effects: [{ field: 'confirmation.actor', value: 'staff' }, { field: 'confirmation.timing', value: 'after_approval' }] },
      ] }),
  ] });
  const decision = review.records.find(record => record.id === 'confirmation')?.decision;
  assert(decision, 'the timing question remains relevant');
  assert.deepEqual(decision.alternatives, []);
  const rejected = decision.excludedAlternatives.find(alternative => alternative.title === 'Instant reservation');
  assert.equal(rejected?.evidence?.quote, authority);
});
