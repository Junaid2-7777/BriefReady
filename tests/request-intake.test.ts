import assert from 'node:assert/strict';
import { test } from 'node:test';
import { assessGuardedRequest } from '../src/core/guarded-request-intake.ts';
import { assessRequest, guardedRelevance, maskExcluded, possibleConversationalHold, restoreProjectSource } from '../src/core/request-intake.ts';
import { sparseProjectIntake } from '../src/core/sparse-project-intake.ts';
import { createApiHandler } from '../src/server/api.ts';
import { parseReviewResponse } from '../src/ui/reviewRequest.ts';
import { candidate, sourceOf } from './fixtures/candidates.ts';

test('broad guarded screening preserves word boundaries in unmarked scope fragments', () => {
  const aside = 'When did paper maps first appear?';
  const samples = [
    ['[7]\u00a0βeta\u2003𐐀lpha', true],
    ['[7] βeta 98 𐐀lpha', true],
    ['[7] βeta 98𐐀lpha', false],
    ['[7] βeta \u0301𐐀lpha', false],
    ['ενα δυο', false],
    ['# ξα βη', false],
    ['λ'.repeat(12_000 - aside.length - 1), false],
  ] as const;
  for (const [fragment, hasScope] of samples) {
    const source = sourceOf(`${fragment}\n${aside}`);
    const { supplemental } = guardedRelevance(source, true);
    assert.equal(supplemental.some(span => span.quote === aside), hasScope, fragment.slice(0, 40));
    if (hasScope) assert(supplemental.every(span => source.text.slice(span.start, span.end) === span.quote));
  }
});

test('whole-message outcomes carry exact evidence and never call inference', async () => {
  const api = createApiHandler({
    env: { BRIEFREADY_INTAKE: 'v2' },
    extract: async () => assert.fail('local outcomes must not use the provider'),
  });
  for (const [text, reason] of [
    ['I want a car', 'personal_request'], ['What’s 2+2', 'arithmetic_question'],
    ['How much is 25 × 17?', 'arithmetic_question'], ['asdfghjkl', 'unreadable_input'],
    ['Hello! Thanks.', 'social_only'], ['Which SUV should I buy for my commute?', 'personal_request'],
    ['What is the difference between SQLite and PostgreSQL?', 'general_question'],
    ['Give me a funny joke.', 'general_question'], ['Please help', 'needs_context'],
  ]) {
    const response = await api(post(text));
    assert.equal(response.status, 200, text);
    const raw = await response.json();
    const result = parseReviewResponse(raw, text, 1);
    assert.equal(result.outcome, 'held', text);
    assert.equal(result.intake.reason, reason, text);
    assert.equal(raw.meta.attempts, 0);
    assert.equal('review' in raw, false);
  }
});

const work = 'Build a booking app for our car dealership.';
const side = 'What’s 2+2?';

test('commissioned services, quoted directions and ambiguous references stay reviewable', () => {
  for (const text of [
    'I want a car booking app.', 'I want a car logo', 'I want a car design for a customer',
    'I need a house plan.', 'Compare three used cars and prepare a written shortlist under ₹10 lakh for us.',
    'Create a brochure titled “What’s 2+2?”.', 'Design our clinic entrance with a step-free path.',
    'What’s the API deadline for our project?', 'बैनर बनाना है।', 'Draft the loading text that reads “asdf”.',
    'Translate this prompt into French: What is the capital of France?',
  ]) assert.deepEqual(assessRequest(sourceOf(text)), { excluded: [] }, text);
  for (const text of [
    `${work} Use the following as the headline. ${side}`,
    `${work} ${side} Use this as the title.`,
    `${work} Unrelated. Can you design a workshop leaflet?`,
    'I want a car. Build a dashboard that helps me compare borrowing costs.',
  ]) assert.deepEqual(assessRequest(sourceOf(text)), { excluded: [] }, text);
});

test('guarded intake holds whole named facts locally and preserves commissioned and scoped near-misses', async () => {
  const api = createApiHandler({ env: { BRIEFREADY_INTAKE: 'guarded' },
    extract: async () => assert.fail('a local fact hold must not use the provider') });
  for (const text of [
    'Who invented basketball?',
    'Who discovered Neptune?',
    'Who wrote The Hobbit?',
    'What is the capital of Manitoba?',
    '  📚 What is the chemical symbol for tin?  ',
  ]) {
    const response = await api(post(text));
    const body = await response.json();
    assert.equal(response.status, 200, text);
    assert.equal(body.outcome, 'held', text);
    assert.equal(body.intake.reason, 'general_question', text);
    assert.equal(body.meta.attempts, 0, text);
    const [span] = body.intake.evidence;
    assert.equal(span.quote, text.trim(), text);
    assert.equal(span.quote, text.slice(span.start, span.end), text);
  }
  for (const text of [
    'Create a quiz with the question “Who invented basketball?”',
    'Who invented basketball? Write this on the quiz card.',
    'Who wrote the draft?',
    'Who wrote the source code?',
    'Who wrote this installation guide?',
    'What is the currency of our invoice?',
    'Who discovered the issue in the previous release?',
  ]) assert.deepEqual(assessGuardedRequest(sourceOf(text)), { excluded: [] }, text);
});

test('assisted intake nominates bounded independent passages for model agreement', () => {
  for (const [text, expected] of [
    ['🗄️ Import the signed waivers.\r\nSwitching topics.\r\nWhat causes an eclipse?', 'Switching topics.\r\nWhat causes an eclipse?'],
    ['Build a booking form. On a different subject, can you tell me how echoes work?', 'On a different subject, can you tell me how echoes work?'],
    ['Correct the search icon in the portal. Which keyboard should I get for my music lessons?', 'Which keyboard should I get for my music lessons?'],
    ['Convert the inventory list to CSV. What is the difference between sewing and quilting?', 'What is the difference between sewing and quilting?'],
    ['- Revise the permission table.\nWhat is the capital of Alberta?', 'What is the capital of Alberta?'],
  ]) {
    const result = assessRequest(sourceOf(text), true, true);
    assert('excluded' in result, text);
    assert.deepEqual(result.excluded.map(span => span.quote), [expected], text);
    const [span] = result.excluded;
    assert.equal(text.slice(span.start, span.end), expected, text);
  }
  for (const text of [
    'Build an onboarding form. By the way, how long should the access invitation be valid?',
    'Create a mural using oil and acrylic paint. What is the difference between oil and acrylic paint?',
    'Create a quiz card. Use the following question:\nWhat is the capital of Alberta?',
    'Build a capacity dashboard. On a different subject, who will approve the capacity?',
    'Export the waiting list.\nSwitching topics.\nWhat is the capital of Alberta?\nUse this as the final title.',
    'Create a quiz card. Who invented basketball? That is the prompt.',
  ]) assert.deepEqual(assessRequest(sourceOf(text), true, true), { excluded: [] }, text);
});

test('guarded intake holds standalone release-history facts while keeping actual work eligible', async () => {
  const api = createApiHandler({ env: { BRIEFREADY_INTAKE: 'guarded' },
    extract: async () => assert.fail('a local history hold must not use the provider') });
  for (const text of [
    'Which version of Node.js introduced the built-in test runner?',
    'What release of Python first added type hints?',
    'Which version of C++ introduced structured bindings?',
  ]) {
    const response = await api(post(text));
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.outcome, 'held');
    assert.equal(body.intake.reason, 'general_question');
    assert.equal(body.intake.evidence[0].quote, text);
    assert.equal(body.meta.attempts, 0);
  }
  for (const text of [
    'Which release of our portal introduced exports?',
    'Which version of Python introduced type hints? Include the answer in the setup guide.',
    'Replace the quiz-page headline with “Which version of C++ introduced structured bindings?”',
    'Which version of Python should the worker support?',
    'Which version of Python added internal support for the client?',
  ]) assert.deepEqual(assessGuardedRequest(sourceOf(text)), { excluded: [] }, text);
});

test('explicitly informational framing invites a checked hold without hiding actual assignments', () => {
  const source = sourceOf('Out of curiosity, what is the difference between a project brief and an invoice?');
  const possible = possibleConversationalHold(source);
  assert.equal(possible?.intake.reason, 'unrelated_ask');
  assert.equal(possible?.source.text, source.text);
  assert.equal(possible?.intake.evidence[0].quote, source.text);
  for (const text of [
    'Out of curiosity, can you draw a floor plan for this warehouse?',
    'In general, what is a project brief? Make an editable version for our partner by Friday.',
    'Project brief: our inventory needs a searchable list.',
    'Out of curiosity, how long should it take to validate the entries for our project?',
  ]) assert.equal(possibleConversationalHold(sourceOf(text)), null, text);
});

test('a direct scoring assignment rules out a whole-message hold even with a personal aside', () => {
  const text = 'Score the three catering bids in a table. Should I take the tram to my hotel?';
  const source = sourceOf(text);
  assert.equal(possibleConversationalHold(source), null);
  const intake = assessRequest(source, true, true);
  assert('excluded' in intake);
  assert.deepEqual(intake.excluded.map(({ quote }) => quote), ['Should I take the tram to my hotel?']);
});

test('verified mixed review keeps full source and exact UTF-16 offsets while withholding the aside from inference', async () => {
  const opening = 'Design a patio plan.';
  const timing = 'Send the concept by Friday.';
  const text = `${opening}\r\n🚗 Unrelated. Should I buy a diesel car on Tuesday?\r\n${timing}`;
  let observed = '';
  const api = createApiHandler({
    env: { BRIEFREADY_INTAKE: 'v2', ADAPTION_API_KEY: 'synthetic-test-key' },
    extract: async (input, _config, options) => {
      observed = input;
      assert.equal(options?.scopeOnly, true);
      return { model: 'glm-5.3-flash', usage: null, candidates: { records: [
        candidate({ id: 'plan', type: 'deliverable', quote: opening, statement: opening }),
        candidate({ id: 'deadline', type: 'date', quote: timing, statement: timing }),
      ] } };
    },
  });
  const response = await api(post(text));
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.intake.kind, 'mixed');
  assert.equal(body.review.source.text, text);
  assert.equal(observed.length, text.length);
  assert.ok(!observed.includes('Tuesday'));
  assert.equal(observed.indexOf(timing), text.indexOf(timing));
  assert.deepEqual(parseReviewResponse(body, text, 1), { outcome: body.outcome, intake: body.intake, review: body.review });

  const source = sourceOf(text);
  const screen = assessRequest(source);
  assert('excluded' in screen);
  assert.equal(maskExcluded(source, screen.excluded).text.length, text.length);
  assert.throws(() => restoreProjectSource({ source, records: [{ evidence: {
    ...screen.excluded[0], reason: 'fixture',
  } } as never] }, source, screen.excluded), /overlapping-intake-evidence/u);
});

test('a bare scoped artifact asks a specific question on the local route', async () => {
  for (const [text, expected] of [
    ['I want an API.', 'What should the API let its callers do?'],
    ['Build a dashboard.', 'What decisions should the dashboard help people make?'],
    ['Design a floor plan.', 'What space should the floor plan cover, and how will it be used?'],
  ]) {
    const review = sparseProjectIntake(sourceOf(text));
    assert.equal(review?.records[1].decision?.question, expected);
    assert.equal(review?.records[0].status, 'confirmed');
  }
  assert.equal(sparseProjectIntake(sourceOf('Design a floor plan with two access routes.')), null);
  const api = createApiHandler({ env: { BRIEFREADY_INTAKE: 'v2' } });
  const response = await api(post('I want an API.'));
  assert.equal(response.status, 200);
  assert.equal((await response.json()).meta.attempts, 0);
});

function post(text: string) {
  return new Request('https://briefready.example/api/reviews', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, revision: 1, intake: 'v1' }),
  });
}
