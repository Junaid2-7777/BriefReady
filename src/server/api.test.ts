import assert from 'node:assert/strict';
import { setTimeout as wait } from 'node:timers/promises';
import { test } from 'node:test';
import type { CandidateRecord, Review } from '../core/model.ts';
import { AdaptionError, adaptionConfig, completeAdaption } from './adaption.ts';
import { createApiHandler } from './api.ts';
import { EXTRACTOR_FORMAT, parseCandidates } from './extract.ts';

const secret = 'test-only-secret';
const env = { ADAPTION_API_KEY: secret };
const config = adaptionConfig(env);
const message = 'Add a contact page.';
const candidate: CandidateRecord = {
  id: 'contact', type: 'deliverable', statement: message, quote: message, context: message,
  commitment: 'required', actor: null, quantity: null, phase: null, guard: null, field: null,
  reason: 'The client requests a contact page.', question: null, affects: [], alternatives: [],
};
const extraction = { candidates: { records: [candidate] }, model: config.model, usage: null };

function request(text: string, revision = 1): Request {
  return new Request('https://briefready.example/api/reviews', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ text, revision }),
  });
}

function completion(message: object, finishReason = 'stop'): Response {
  return Response.json({
    model: config.model,
    usage: { prompt_tokens: 10, completion_tokens: 6, completion_tokens_details: { reasoning_tokens: 2 } },
    choices: [{ finish_reason: finishReason, message }],
  });
}

test('Adaption sends the strict schema, cap and storage option and returns numeric usage', async () => {
  const result = await completeAdaption([{ role: 'user', content: message }], config, {
    format: EXTRACTOR_FORMAT,
    fetchImpl: async (_url, init) => {
      assert.equal(new Headers(init?.headers).get('authorization'), `Bearer ${secret}`);
      assert.equal(init?.redirect, 'error');
      const body = JSON.parse(String(init?.body));
      assert.equal(body.store, false);
      assert.equal(body.stream, false);
      assert.equal(body.max_completion_tokens, config.maxCompletionTokens);
      assert.deepEqual(body.response_format, EXTRACTOR_FORMAT);
      return completion({ content: '{"records":[]}' });
    },
  });
  assert.equal(result.content, '{"records":[]}');
  assert.deepEqual(result.usage, { promptTokens: 10, completionTokens: 6, cachedTokens: null, reasoningTokens: 2 });
});

test('Provider busy, allowance, malformed data, refusal and truncation become typed errors', async () => {
  const cases = [
    { response: Response.json({ secret }, { status: 429 }), code: 'provider_busy' },
    { response: new Response(null, { status: 402 }), code: 'provider_quota' },
    { response: new Response('not JSON'), code: 'provider_invalid_output' },
    { response: completion({ refusal: secret, content: ' ' }), code: 'provider_invalid_output' },
    { response: completion({ content: secret }, 'length'), code: 'provider_invalid_output' },
  ];
  for (const { response, code } of cases) {
    await assert.rejects(completeAdaption([], config, { fetchImpl: async () => response }),
      (error: unknown) => error instanceof AdaptionError && error.code === code && !error.message.includes(secret));
  }
});

test('Deadline aborts the provider call', async () => {
  await assert.rejects(completeAdaption([], { ...config, timeoutMs: 5 }, {
    fetchImpl: async (_url, init) => {
      await wait(100, undefined, { signal: init?.signal ?? undefined });
      return completion({ content: '{}' });
    },
  }), { code: 'timeout' });
});

test('Candidate parser rejects shape errors, extra fields and broken references', () => {
  assert.deepEqual(parseCandidates(JSON.stringify({ records: [candidate] })), { records: [candidate] });
  for (const records of [
    [{ ...candidate, type: 'unknown' }],
    [{ ...candidate, invented: 'extra property' }],
    [{ ...candidate, affects: ['unknown'] }],
    [{ ...candidate, quote: null }],
    [candidate, candidate],
  ]) {
    assert.throws(() => parseCandidates(JSON.stringify({ records })), TypeError);
  }
  const proposedGap = { ...candidate, commitment: 'missing' };
  assert.deepEqual(parseCandidates(JSON.stringify({ records: [proposedGap] })), {
    records: [{ ...proposedGap, quote: null, context: null }],
  });
});

test('Review route validates input and health never performs inference', async () => {
  const api = createApiHandler({ env, extract: async () => assert.fail('Unexpected inference') });
  const health = await api(new Request('https://briefready.example/api/health'));
  assert.equal(health.status, 200);
  assert.equal((await health.json()).status, 'ready');
  assert.equal((await api(request('   '))).status, 400);
  assert.equal((await api(request(message, -1))).status, 400);
  assert.equal((await api(request('x'.repeat(12_001)))).status, 413);
  assert.equal((await api(request('x'.repeat(74_000)))).status, 413);
  const missingKey = createApiHandler({ env: {} });
  assert.equal((await missingKey(request(message))).status, 503);
});

test('Review round-trips the submitted revision and exact UTF-16 source', async () => {
  const text = `🌿\r\n${message}`;
  const api = createApiHandler({ env, extract: async (submitted) => {
    assert.equal(submitted, text);
    return extraction;
  } });
  const response = await api(request(text, 7));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  const { review } = await response.json() as { review: Review };
  assert.equal(review.source.text, text);
  assert.equal(review.source.revision, 7);
  const evidence = review.records[0]?.evidence;
  assert.ok(evidence);
  assert.equal(evidence.start, 4);
  assert.equal(text.slice(evidence.start, evidence.end), message);
});

test('A review with one unlocatable candidate returns no partial review or source text', async () => {
  const unrelated = { ...candidate, id: 'bad', quote: 'A disconnected citation.' };
  const api = createApiHandler({ env, extract: async () => ({
    ...extraction, candidates: { records: [candidate, unrelated] },
  }) });
  const response = await api(request(message));
  assert.equal(response.status, 422);
  const publicResult = await response.text();
  assert.equal(JSON.parse(publicResult).error.retryable, true);
  assert.doesNotMatch(publicResult, /Add a contact page|disconnected citation|"review":/);
});

test('Service bounds simultaneous calls and accepts a new request after failure', async () => {
  let started!: () => void;
  let released!: () => void;
  const start = new Promise<void>((resolve) => { started = resolve; });
  const release = new Promise<void>((resolve) => { released = resolve; });
  let attempt = 0;
  const api = createApiHandler({ env: { ...env, BRIEFREADY_MAX_CONCURRENT_REVIEWS: '1' }, extract: async () => {
    attempt += 1;
    if (attempt > 1) return extraction;
    started();
    await release;
    throw new AdaptionError('provider_unavailable');
  } });
  const first = api(request(message));
  await start;
  assert.equal((await api(request(message))).status, 429);
  released();
  const failed = await first;
  assert.equal(failed.status, 502);
  assert.equal((await failed.json()).error.retryable, true);
  assert.equal((await api(request(message))).status, 200);
});
