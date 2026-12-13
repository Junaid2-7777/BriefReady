import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { RelevanceRef } from '../src/core/intake.ts';
import { derive, serializeOutput, serializeQuestions } from '../src/core/projections.ts';
import { reviewIntake } from '../src/core/relevance.ts';
import { verify } from '../src/core/verify.ts';
import { parseReviewResponse } from '../src/ui/reviewRequest.ts';
import { candidate, sourceOf } from './fixtures/candidates.ts';

const ref = (quote: string, role: RelevanceRef['role'] = 'unrelated_ask', context: string | null = null) => ({ role, quote, context });
const record = (quote: string, id = 'task') => candidate({ id, quote, statement: quote, type: 'deliverable' });
const empty = { records: [] };
const task = 'Build a booking site for our dealership.';
const ask = 'Separately, when can I collect my car on Tuesday?';

test('direct requests for advice, generic facts and greetings need locally supported whole-message coverage', () => {
  for (const text of [
    'I’m buying a car. Should I choose a hatchback or an SUV for my commute?',
    'Which phone should I buy?', 'Compare prices for my own purchase', 'What does this SUV cost?',
    'What if the moon were made of cheese?', 'How many days are in a year?', 'What is 2+2?',
  ]) {
    const source = sourceOf(text);
    const result = reviewIntake(source, empty, [ref(text)]);
    assert.equal(result.outcome, 'held', text);
    assert.equal(result.intake.reason, 'unrelated_ask');
    assert.equal(result.source, source);
    assert.ok(!('review' in result));
    assert.deepEqual(parseReviewResponse(result, text, 1), result);
  }
  const greeting = 'Hello! Good morning 👋';
  const social = reviewIntake(sourceOf(greeting), empty, [ref(greeting, 'social')]);
  assert.equal(social.outcome, 'held');
  assert.equal(social.intake.reason, 'social_only');
  const help = reviewIntake(sourceOf('Please help'), empty, [ref('Please help', 'uncertain')]);
  assert.equal(help.outcome, 'held');
  assert.equal(help.intake.reason, 'needs_context');
  assert.throws(() => reviewIntake(sourceOf('Please help'), { records: [record('No match')] }, []), /quote-not-found/);
});

test('ambiguous proof, anchored context, missing coverage and plausible assignments veto unsupported holds', () => {
  for (const text of [
    'Could you build a brochure page using the existing price list?',
    'Create a poster titled “Which car should I buy?”',
    'Produce a price comparison spreadsheet for our sales team.',
    'Compare prices for a spreadsheet for our sales team.',
    'What should I call our new website?',
    'Can you make our existing site faster?',
    'Should I buy a ticket and can you design the flyer?',
    'Уточнить цену макета?', 'बैनर बनाना है।',
  ]) {
    assert.throws(() => reviewIntake(sourceOf(text), empty, [ref(text)]), /no-checkable-records/, text);
  }
  for (const [text, refs] of [
    [task + ' ' + ask, [ref(ask)]],
    [task + ' ' + ask, [ref('No such source quote')]],
    [task + ' ' + ask + ' ' + ask, [ref(ask)]],
    [task + ' ' + ask, [ref(ask, 'unrelated_ask', 'missing context')]],
    [task + ' ' + ask, [ref(ask), ref(ask, 'governing_context')]],
    [task + ' Use the following as the exact headline. ' + ask, [ref(ask)]],
    [task + ' ' + ask + ' Use this as the FAQ title.', [ref(ask)]],
  ] as const) {
    const result = reviewIntake(sourceOf(text), { records: [record(task)] }, [...refs]);
    assert.equal(result.outcome, 'reviewed');
    if (refs.length === 1 && refs[0].quote === ask && !refs[0].context && text === task + ' ' + ask) {
      assert.equal(result.intake.kind, 'mixed');
    } else assert.deepEqual(result.intake.excluded, []);
  }
  assert.throws(() => reviewIntake(sourceOf(task + ' ' + ask), empty, [ref(ask)]), /no-checkable-records/);
  assert.throws(() => reviewIntake(sourceOf(ask), empty, [ref('absent')]), /no-checkable-records/);
});

test('mixed review keeps exact UTF-16 spans, owner, exclusion and question order with personal dates anywhere', () => {
  const date = candidate({ id: 'due', type: 'date', field: 'date', statement: 'Target date',
    quote: null, commitment: 'missing', question: 'When is the site due?', affects: ['task'] });
  const constraints = ['Only staff can confirm a slot.', 'We’ll supply the photos.', 'No payments at launch.'];
  const records = [record(task), ...constraints.map((text, i) => ({ ...record(text, 'item' + i),
    type: (['constraint', 'responsibility', 'exclusion'] as const)[i] })), date];
  const lines = ['🎟️ Cafe\u0301', task, ...constraints];
  const project = verify(sourceOf(lines.join('\r\n')), { records });
  const expected = derive(project, {});
  const stray = { ...record('Tuesday', 'stray'), type: 'date' as const };
  const gap = { ...date, id: 'stray-date', question: 'When should I collect my car?', affects: ['stray'] };
  for (const pos of [0, 3, lines.length]) {
    const source = sourceOf(lines.toSpliced(pos, 0, ask).join('\r\n'));
    const result = reviewIntake(source, { records: [...records, stray, gap] }, [ref(task, 'project_ask'), ref(ask)]);
    assert.equal(result.outcome, 'reviewed');
    assert.equal(result.intake.kind, 'mixed');
    assert.equal(result.review.source, source);
    assert.equal(result.intake.excluded[0].start, source.text.indexOf(ask));
    assert.deepEqual(parseReviewResponse(result, source.text, source.revision), result);
    const actual = derive(result.review, {});
    assert.equal(serializeOutput(actual.lines, 'brief'), serializeOutput(expected.lines, 'brief'));
    assert.equal(serializeOutput(actual.lines, 'checklist'), serializeOutput(expected.lines, 'checklist'));
    assert.equal(serializeQuestions(actual.questions), serializeQuestions(expected.questions));
    assert.doesNotMatch(JSON.stringify(result.review.records), /collect my car|Tuesday/);
  }
});

test('a governing reference across a proposed cut keeps the full project eligible', () => {
  const source = sourceOf(task + ' ' + ask);
  const recordWithContext = { ...record(task), context: source.text };
  const result = reviewIntake(source, { records: [recordWithContext] }, [ref(ask)]);
  assert.equal(result.outcome, 'reviewed');
  assert.equal(result.intake.kind, 'unclassified');
  assert.deepEqual(result.review, verify(source, { records: [recordWithContext] }));
  for (const mode of ['review', 'mixed'] as const) {
    assert.throws(() => reviewIntake(sourceOf(ask), empty, [ref(ask)], mode), /no-checkable-records/);
  }
});

test('personal preferences remain independent with leading emoji, dates or a noun that can also be a task', () => {
  const project = verify(sourceOf(task), { records: [record(task)] });
  for (const text of [
    'On a personal note, is a sleeper train worth the extra money for me?',
    'Which timetable is easiest for me to follow on holiday?',
    'Do you think I should go hiking this weekend?',
    'By the way, should I get a record player for home?',
    '☕ Which café should I visit for lunch today?',
  ]) {
    const held = reviewIntake(sourceOf(text), empty, [ref(text)]);
    assert.equal(held.outcome, 'held', text);
    assert.equal(held.intake.reason, 'unrelated_ask');
    const source = sourceOf(task + '\r\n' + text);
    const mixed = reviewIntake(source, { records: [record(task), record(text, 'stray')] },
      [ref(task, 'project_ask'), ref(text)]);
    assert.equal(mixed.outcome, 'reviewed');
    assert.equal(mixed.intake.kind, 'mixed');
    assert.equal(mixed.intake.excluded[0].quote, text);
    assert.deepEqual(mixed.review.records, project.records);
  }
});

test('a personal-sounding line can still specify copy or a second requested job', () => {
  const title = 'Should I go hiking this weekend?';
  const instruction = 'Use this exact headline on every card.';
  const source = sourceOf(instruction + ' ' + title);
  const records = [record(source.text)];
  const result = reviewIntake(source, { records }, [ref(instruction, 'project_ask'), ref(title)]);
  assert.equal(result.outcome, 'reviewed');
  assert.deepEqual(result.intake.excluded, []);
  assert.deepEqual(result.review, verify(source, { records }));
  assert.equal(result.review.records[0].evidence?.quote, source.text);

  const separateWork = 'By the way, record the client interview this weekend.';
  const jobs = reviewIntake(sourceOf(task + ' ' + separateWork),
    { records: [record(task), record(separateWork, 'recording')] }, [ref(task, 'project_ask'), ref(separateWork)]);
  assert.equal(jobs.outcome, 'reviewed');
  assert.deepEqual(jobs.intake.excluded, []);
  assert.deepEqual(jobs.review.records.map(item => item.evidence?.quote), [task, separateWork]);
  for (const plausible of ['Can I have a menu card for my café?', 'Which colour is best for my logo?',
    'Do you think I should add a deposit option to our booking form?']) {
    assert.throws(() => reviewIntake(sourceOf(plausible), empty, [ref(plausible)]), /no-checkable-records/);
  }
});

test('browser rejects contradictory successes and damaged original, span or disposition before showing export', () => {
  const source = sourceOf(task + ' ' + ask);
  const review = verify(source, { records: [record(task)] });
  assert.equal(parseReviewResponse({ review }, source.text, 1).outcome, 'reviewed');
  const span = { quote: ask, sourceId: source.id, start: source.text.indexOf(ask), clauseStart: source.text.indexOf(ask),
    end: source.text.length, clauseEnd: source.text.length };
  const mixed = { outcome: 'reviewed', review, intake: { kind: 'mixed', excluded: [span] } };
  const held = { outcome: 'held', source, intake: { reason: 'needs_context', evidence: [] } };
  const reject = (result: unknown) => assert.throws(() => parseReviewResponse(result, source.text, 1), /unreadable|didn’t match/);
  reject({ ...held, review });
  reject({ ...held, source: { ...source, revision: 2 } });
  reject({ ...held, intake: { reason: 'model_says_no', evidence: [span] } });
  reject({ ...held, intake: { reason: 'social_only', evidence: [] } });
  reject({ ...mixed, outcome: 'other' });
  reject({ ...mixed, source });
  reject({ ...mixed, intake: { kind: 'project', excluded: [span] } });
  reject({ ...mixed, intake: { kind: 'mixed', excluded: [] } });
  for (const excluded of [[span, span], [{ ...span, quote: 'Invented quote' }], [{ ...span, start: -1 }],
    [{ ...span, sourceId: 'different' }], [{ ...span, clauseStart: 0 }], [{ ...span, clauseEnd: span.end + 1 }]]) {
    reject({ ...mixed, intake: { kind: 'mixed', excluded } });
  }
});
