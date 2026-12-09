import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { setTimeout as wait } from 'node:timers/promises';
import { test } from 'node:test';
import type { CandidateRecord, Review } from '../core/model.ts';
import { derive, serializeOutput } from '../core/projections.ts';
import { retryAfterSeconds } from '../retry-after.ts';
import { AdaptionError, adaptionConfig, completeAdaption } from './adaption.ts';
import { createApiHandler } from './api.ts';
import { EXTRACTOR_FORMAT, parseCandidates } from './extract.ts';
import { productionSecurityHeaders } from './security-headers.ts';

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

function request(text: string, revision = 1, additionalHeaders: HeadersInit = {}): Request {
  const headers = new Headers(additionalHeaders);
  headers.set('content-type', 'application/json');
  return new Request('https://briefready.example/api/reviews', {
    method: 'POST', headers,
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

test('Retry-After dates use UTC and elapsed, absent and invalid delays stay distinct', () => {
  const receipt = Date.UTC(2025, 0, 7, 10, 0, 0, 500);
  for (const date of ['Tue, 07 Jan 2025 10:03:00 GMT', 'Tuesday, 07-Jan-25 10:03:00 GMT', 'Tue Jan  7 10:03:00 2025']) {
    assert.equal(retryAfterSeconds(date, receipt), 180);
  }
  assert.equal(retryAfterSeconds('Tue, 07 Jan 2025 10:00:00 GMT', receipt), 0);
  for (const value of [null, '', 'tomorrow', '-1', '2.5', '999999999999999999']) {
    assert.equal(retryAfterSeconds(value, receipt), null);
  }
});

test('Provider bodies rejected by the declared length are cancelled', async () => {
  let cancelled = false;
  const stream = new ReadableStream({ cancel() { cancelled = true; } });
  await assert.rejects(completeAdaption([], config, {
    fetchImpl: async () => new Response(stream, { headers: { 'content-length': '262145' } }),
  }), { code: 'provider_invalid_output' });
  assert.equal(cancelled, true);
});

test('Provider stream interruptions and invalid UTF-8 are classified separately', async () => {
  const partial = new TextEncoder().encode('{"choices":');
  let first = true;
  const interrupted = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (first) { first = false; controller.enqueue(partial); }
      else controller.error(new Error(secret));
    },
  });
  await assert.rejects(completeAdaption([], config, {
    fetchImpl: async () => new Response(interrupted),
  }), (error) => error instanceof AdaptionError && error.code === 'provider_unavailable' && !error.message.includes(secret));
  await assert.rejects(completeAdaption([], config, {
    fetchImpl: async () => new Response(Uint8Array.of(0xff)),
  }), { code: 'provider_invalid_output' });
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

test('Explicit sparse websites get checked scope and questions without sending the request to Adaption', async () => {
  const api = createApiHandler({ env: {}, extract: async () => assert.fail('Unexpected inference') });
  for (const [text, expectedTask] of [
    ['\r\n  I want a good website \r\n', 'Build a website.'],
    ['Could you make us a decent site?', 'Make a website.'],
    ['We’d like a new clean website soon.', 'Build a new website.'],
  ]) {
    const response = await api(request(text, 7));
    assert.equal(response.status, 200);
    const { review, meta } = await response.json() as { review: Review; meta: { provider: string; model: string | null; attempts: number } };
    assert.equal(review.source.text, text);
    assert.equal(review.source.revision, 7);
    assert.equal(meta.provider, 'BriefReady');
    assert.equal(meta.model, null);
    assert.equal(meta.attempts, 0);
    const { lines, questions } = derive(review, {});
    assert.deepEqual(lines.filter(({ category }) => category === 'Builder tasks').map(({ text }) => text), [expectedTask]);
    assert.equal(questions[0]?.text, 'What should the website help visitors do?');
    assert.match(serializeOutput(lines, 'checklist'), /To be confirmed/u);
    const quality = review.records.find((record) => record.type === 'quality');
    assert.equal(quality?.status, 'unclear');
    assert.ok(quality.evidence);
    assert.equal(text.slice(quality.evidence.start, quality.evidence.end), quality.evidence.quote);
  }
});

test('Uncertain requests and specific changes stay on the provider path', async () => {
  const api = createApiHandler({ env: {}, extract: async () => assert.fail('Unconfigured provider was called') });
  for (const text of [
    'The website.', 'I need the website.', 'A website?!', 'Maybe we should build a website.', 'I don’t know if I want a website.',
    'I want a good website. We will supply the copy.', 'Add a form to the website.',
  ]) {
    const response = await api(request(text));
    assert.equal(response.status, 503, text);
    assert.equal((await response.json()).error.code, 'not_configured');
  }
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

test('Same-origin browser submissions and headerless API clients can review; other browser origins are denied', async () => {
  let attempts = 0;
  const api = createApiHandler({ env, extract: async () => { attempts += 1; return extraction; } });
  assert.equal((await api(request(message, 1, { origin: 'https://briefready.example', 'sec-fetch-site': 'same-origin' }))).status, 200);
  assert.equal((await api(request(message))).status, 200);

  const deniedOrigins: HeadersInit[] = [
    { origin: 'https://design.briefready.example' },
    { 'sec-fetch-site': 'same-site' },
    { 'sec-fetch-site': 'cross-site' },
    { origin: 'null' },
  ];
  for (const headers of deniedOrigins) {
    const response = await api(request(message, 1, headers));
    assert.equal(response.status, 403);
    assert.equal((await response.json()).error.code, 'cross_site');
    assert.equal(response.headers.has('access-control-allow-origin'), false);
  }
  assert.equal(attempts, 2);
});

test('Client rate limit is lenient by default, isolates peers and expires a full rolling minute later', async () => {
  let time = 0;
  let attempts = 0;
  const api = createApiHandler({ env, now: () => time, extract: async () => { attempts += 1; return extraction; } });
  const firstPeer = { address: '192.0.2.4' };
  for (let start = 0; start < 30; start++) assert.equal((await api(request(message), firstPeer)).status, 200);
  const limited = await api(request(message, 1, { 'x-vercel-forwarded-for': '192.0.2.18' }), firstPeer);
  assert.equal(limited.status, 429);
  assert.equal(limited.headers.get('retry-after'), '60');
  assert.equal((await limited.json()).error.code, 'review_rate_limited');
  assert.equal((await api(request(message), { address: '192.0.2.18' })).status, 200);
  time = 59_999;
  const stillLimited = await api(request(message), firstPeer);
  assert.equal(stillLimited.status, 429);
  assert.equal(stillLimited.headers.get('retry-after'), '1');
  time = 60_000;
  assert.equal((await api(request(message), firstPeer)).status, 200);
  assert.equal(attempts, 32);
});

test('A configurable instance limit bounds accepted peers, including absent identity, without counting invalid bodies', async () => {
  let time = 0;
  let attempts = 0;
  const api = createApiHandler({
    env: { ...env, BRIEFREADY_MAX_REVIEWS_PER_MINUTE: '2', BRIEFREADY_MAX_REVIEWS_PER_CLIENT_PER_MINUTE: '1' },
    now: () => time,
    extract: async () => { attempts += 1; return extraction; },
  });
  assert.equal((await api(request('  '))).status, 400);
  assert.equal((await api(request(message))).status, 200);
  assert.equal((await api(request(message, 1, { 'x-forwarded-for': '192.0.2.2' }))).status, 429);
  assert.equal((await api(request(message), { address: '::ffff:192.0.2.8' })).status, 200);
  const samePeer = await api(request(message), { address: '192.0.2.8' });
  assert.equal((await samePeer.json()).error.code, 'review_rate_limited');
  const instanceLimited = await api(request(message), { address: '192.0.2.9' });
  assert.equal(instanceLimited.status, 429);
  assert.equal((await instanceLimited.json()).error.code, 'service_busy');
  assert.equal(instanceLimited.headers.get('retry-after'), '60');
  assert.equal(attempts, 2);
  time = 60_000;
  assert.equal((await api(request(message), { address: '192.0.2.9' })).status, 200);
});

test('Request body limits reject malformed lengths, unsupported encodings and interrupted reads', async () => {
  const api = createApiHandler({ env, extract: async () => assert.fail('Invalid input reached inference') });
  const malformedLength = await api(request(message, 1, { 'content-length': 'erred' }));
  assert.equal(malformedLength.status, 400);
  const encoded = await api(request(message, 1, { 'content-encoding': 'gzip' }));
  assert.equal(encoded.status, 415);
  assert.equal((await encoded.json()).error.code, 'unsupported_content_encoding');

  const abort = new AbortController();
  let cancelled = false;
  const body = new ReadableStream<Uint8Array>({ cancel() { cancelled = true; } });
  const incoming = new Request('https://briefready.example/api/reviews', {
    method: 'POST', body, signal: abort.signal, headers: { 'content-type': 'application/json' },
    ...{ duplex: 'half' },
  });
  const pending = api(incoming);
  abort.abort();
  const interrupted = await pending;
  assert.equal(interrupted.status, 408);
  assert.equal((await interrupted.json()).error.code, 'cancelled');
  assert.equal(cancelled, true);
});

test('Vercel headers and JSON replies match the shared production security policy', async () => {
  const hosted = JSON.parse(await readFile(new URL('../../vercel.json', import.meta.url), 'utf8')) as {
    headers: { source: string; headers: { key: string; value: string }[] }[];
  };
  const declared = hosted.headers.find(({ source }) => source === '/(.*)')?.headers;
  assert.ok(declared);
  assert.deepEqual(Object.fromEntries(declared.map(({ key, value }) => [key, value])), productionSecurityHeaders);
  const api = createApiHandler({ env });
  const result = await api(new Request('https://briefready.example/api/health'));
  for (const [key, value] of Object.entries(productionSecurityHeaders)) assert.equal(result.headers.get(key), value);
});
