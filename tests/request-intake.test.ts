import assert from 'node:assert/strict';
import { test } from 'node:test';
import { assessRequest, maskExcluded, restoreProjectSource } from '../src/core/request-intake.ts';
import { sparseProjectIntake } from '../src/core/sparse-project-intake.ts';
import { createApiHandler } from '../src/server/api.ts';
import { parseReviewResponse } from '../src/ui/reviewRequest.ts';
import { candidate, sourceOf } from './fixtures/candidates.ts';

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
