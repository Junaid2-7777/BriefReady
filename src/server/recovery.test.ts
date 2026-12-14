import assert from 'node:assert/strict';
import { test } from 'node:test';
import { candidate } from '../../tests/fixtures/candidates.ts';
import { derive, serializeOutput } from '../core/projections.ts';
import { AdaptionError, ExtractionShapeError, type ChatMessage } from './adaption.ts';
import { createApiHandler } from './api.ts';
import { EXTRACTOR_PROMPT, QUALITY_PROMPT, extractAdaption, type RepairReason } from './extract.ts';

const env = { ADAPTION_API_KEY: 'synthetic-test-key' };
const text = 'Build a workshop page.';
const good = candidate({ id: 'workshop', type: 'deliverable', statement: text, quote: text });
const bad = { ...good, quote: 'A synthetic quote absent from the request.' };
const model = 'glm-5.3-flash';
const usage = { promptTokens: 11, completionTokens: 18, cachedTokens: 0, reasoningTokens: 0 };

function request(signal?: AbortSignal): Request {
  return new Request('https://briefready.example/api/reviews', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, signal,
    body: JSON.stringify({ text, revision: 3 }),
  });
}

function response(message: object, finishReason = 'stop') {
  return Response.json({
    model, usage: { prompt_tokens: 11, completion_tokens: 18 }, choices: [{ finish_reason: finishReason, message }],
  });
}

test('Assisted extraction keeps exact candidates when advisory question links are invalid', async () => {
  const question = candidate({ id: 'audience', type: 'workflow', commitment: 'missing', quote: null,
    statement: 'Workshop audience', question: 'Whom is the workshop for?', affects: ['unknown', 'audience', 'workshop', 'workshop'] });
  const content = JSON.stringify({ records: [good, question] });
  const config = { apiKey: env.ADAPTION_API_KEY, model, timeoutMs: 5_000, maxCompletionTokens: 2_000 };
  const result = await extractAdaption(text, config, { quality: true, fetchImpl: async (_url, init) => {
    assert.equal(JSON.parse(String(init?.body)).messages[0].content, QUALITY_PROMPT);
    return response({ content });
  } });
  assert.deepEqual(result.candidates.records, [good, { ...question, affects: ['workshop'] }]);
  await assert.rejects(extractAdaption(text, config, { quality: true, fetchImpl: async () =>
    response({ content: JSON.stringify({ records: [{ ...good, quote: null }] }) }) }), ExtractionShapeError);
});

test('model identifiers cannot discard exact records or relink an ambiguous question', async () => {
  const source = 'Build a workshop page. Use a print layout. Supply a room diagram. We will send the agenda.';
  const batch = { records: [
    { ...good, id: 'repeat' },
    candidate({ id: 'repeat', statement: 'Use a print layout.', quote: 'Use a print layout.' }),
    candidate({ id: 'room diagram', statement: 'Supply a room diagram.', quote: 'Supply a room diagram.' }),
    candidate({ id: 'record-1', statement: 'We will send the agenda.', quote: 'We will send the agenda.' }),
    candidate({ id: 'question', commitment: 'missing', statement: 'Workshop room', quote: null, question: 'Which room is it for?',
      affects: ['repeat', 'room diagram', 'record-1', 'room diagram', 'question'] }),
  ] };
  const payload = JSON.stringify(batch);
  const config = { apiKey: env.ADAPTION_API_KEY, model, timeoutMs: 5_000, maxCompletionTokens: 2_000 };
  const fetchImpl = async () => response({ content: payload });
  const checked = await extractAdaption(source, config, { quality: true, fetchImpl });
  assert.deepEqual(checked.candidates.records.map(({ quote }) => quote), batch.records.map(({ quote }) => quote));
  assert.deepEqual(checked.candidates.records.map(({ id }) => id), ['record-2', 'record-3', 'record-4', 'record-1', 'question']);
  assert.deepEqual(checked.candidates.records.at(-1)?.affects, ['record-4', 'record-1']);
  await assert.rejects(extractAdaption(source, config, { fetchImpl }), ExtractionShapeError);
});

test('guarded review resolves advisory ID faults without retrying or changing grounded exports', async () => {
  const first = 'Publish the gate roster.';
  const second = 'We will send the signed roster.';
  const restriction = 'Do not include phone numbers.';
  const source = [first, second, restriction].join(' ');
  const expected = [
    candidate({ id: 'publish', statement: first, quote: first }),
    candidate({ id: 'supply', type: 'responsibility', statement: second, quote: second }),
    candidate({ id: 'privacy', type: 'exclusion', commitment: 'excluded', statement: restriction, quote: restriction }),
  ];
  const faulted = [
    ['collision', 'collision', 'privacy'],
    ['publish roster', 'supply', 'privacy'],
    ['record-1', 'record-1', 'record-3'],
  ];
  const run = async (records: typeof expected, guarded: boolean) => {
    let calls = 0;
    const api = createApiHandler({ env, extract: (input, config, options) => extractAdaption(input, config, {
      ...options, fetchImpl: async (_url, init) => {
        calls++;
        const prompt = JSON.parse(String(init?.body)).messages[0].content as string;
        if (calls === 1) assert.equal(prompt, EXTRACTOR_PROMPT);
        else assert.match(prompt, /Automated check result: provider_invalid_output/);
        return response({ content: JSON.stringify({ records: calls === 1 ? records : expected }) });
      },
    }) });
    const result = await api(new Request('https://briefready.example/api/reviews', { method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: source, revision: 3, ...(guarded && { intake: 'v1' }) }),
    }));
    assert.equal(result.status, 200);
    const { review, meta } = await result.json();
    const rendered = derive(review, {});
    return { calls, reason: meta.firstFailure, proof: review.records.map(({ evidence }: typeof review.records[number]) => evidence?.quote),
      brief: serializeOutput(rendered.lines, 'brief'), checklist: serializeOutput(rendered.lines, 'checklist') };
  };
  for (const ids of faulted) {
    const batch = expected.map((record, index) => ({ ...record, id: ids[index] }));
    const { calls: legacyCalls, reason: legacyReason, ...legacy } = await run(batch, false);
    const { calls, reason, ...guarded } = await run(batch, true);
    assert.equal(legacyCalls, 2);
    assert.equal(legacyReason, 'provider_invalid_output');
    assert.equal(calls, 1);
    assert.equal(reason, undefined);
    assert.deepEqual(guarded, legacy);
  }
  const broken = expected.map((record, index) => index === 0 ? { ...record, quote: null } : record);
  assert.equal((await run(broken, true)).reason, 'provider_invalid_output');
});

test('A schema failure retries with the unchanged request, strict schema and only a closed reason', async () => {
  const calls: { messages: ChatMessage[]; store: boolean; model: string; response_format: { json_schema: { strict: boolean } } }[] = [];
  const malformed = 'Invalid synthetic model output that must never be forwarded.';
  const api = createApiHandler({ env, extract: (source, config, options) => extractAdaption(source, config, {
    ...options,
    fetchImpl: async (_url, init) => {
      calls.push(JSON.parse(String(init?.body)));
      return response({ content: calls.length === 1 ? malformed : JSON.stringify({ records: [good] }) });
    },
  }) });

  const result = await api(request());
  assert.equal(result.status, 200);
  assert.equal(calls.length, 2);
  assert.deepEqual(calls[0]?.messages.slice(1), [{ role: 'user', content: JSON.stringify({ clientRequest: text }) }]);
  assert.deepEqual(calls[1]?.messages.slice(1), calls[0]?.messages.slice(1));
  assert.equal(calls[0]?.messages[0]?.content, EXTRACTOR_PROMPT);
  assert.match(calls[1]?.messages[0]?.content ?? '', /Automated check result: provider_invalid_output\./);
  assert.doesNotMatch(JSON.stringify(calls[1]), new RegExp(malformed));
  assert.ok(calls.every((call) => !call.store && call.model === model && call.response_format.json_schema.strict));

  const { review, meta } = await result.json();
  assert.equal(review.source.text, text);
  assert.equal(review.source.revision, 3);
  assert.equal(review.records[0].evidence.quote, text);
  assert.equal(meta.attempts, 2);
  assert.equal(meta.firstFailure, 'provider_invalid_output');
  assert.equal(meta.usage.promptTokens, 22);
  assert.equal(meta.usage.completionTokens, 36);
});

test('Failed evidence verification gets one repair without charging a second client review', async () => {
  const reasons: (RepairReason | undefined)[] = [];
  const hints: (string | undefined)[] = [];
  const api = createApiHandler({
    env: { ...env, BRIEFREADY_MAX_REVIEWS_PER_CLIENT_PER_MINUTE: '1' },
    extract: async (source, _config, options) => {
      assert.equal(source, text);
      reasons.push(options?.repairReason);
      hints.push(options?.repairHint);
      return { model, usage, candidates: { records: [options?.repairReason ? good : bad] } };
    },
  });
  const peer = { address: '192.0.2.4' };
  const recovered = await api(request(), peer);
  assert.equal(recovered.status, 200);
  assert.deepEqual(reasons, [undefined, 'verification_failed']);
  assert.deepEqual(hints, [undefined, 'quote-not-found']);
  const { review, meta } = await recovered.json();
  assert.equal(review.records[0].evidence.quote, text);
  assert.equal(meta.attempts, 2);
  assert.equal(meta.firstFailure, 'verification_failed');
  assert.deepEqual(meta.usage, { promptTokens: 22, completionTokens: 36, cachedTokens: 0, reasoningTokens: 0 });
  assert.equal((await api(request(), peer)).status, 429);
});

test('Repeated verification failure returns no partial candidate or private text after two attempts', async () => {
  const api = createApiHandler({ env, extract: async () => ({ model, usage, candidates: { records: [bad] } }) });
  const failed = await api(request());
  assert.equal(failed.status, 422);
  const publicBody = await failed.text();
  assert.doesNotMatch(publicBody, /workshop page|synthetic quote|"review"/u);
  assert.equal(JSON.parse(publicBody).meta.attempts, 2);
  assert.equal(JSON.parse(publicBody).meta.firstFailure, 'verification_failed');
});

test('Explicit refusal and content filtering are never sent to repair', async () => {
  for (const providerResult of [
    () => response({ refusal: 'The synthetic provider refused.', content: null }, 'length'),
    () => response({ content: 'The synthetic provider filtered this result.' }, 'content_filter'),
  ]) {
    let calls = 0;
    const api = createApiHandler({ env, extract: (source, config, options) => extractAdaption(source, config, {
      ...options, fetchImpl: async () => { calls += 1; return providerResult(); },
    }) });
    const result = await api(request());
    assert.equal(result.status, 502);
    const body = await result.text();
    assert.doesNotMatch(body, /synthetic provider|firstFailure/);
    assert.equal(JSON.parse(body).meta.attempts, 1);
    assert.equal(calls, 1);
  }
});

test('Provider network, timeout, allowance and capacity errors remain single-attempt', async () => {
  for (const code of ['provider_unavailable', 'timeout', 'provider_quota', 'provider_busy'] as const) {
    let calls = 0;
    const api = createApiHandler({ env, extract: async () => {
      calls += 1;
      throw new AdaptionError(code);
    } });
    const result = await api(request());
    const body = await result.json();
    assert.equal(body.error.code, code);
    assert.equal(body.meta.attempts, 1);
    assert.equal(body.meta.firstFailure, undefined);
    assert.equal(calls, 1);
  }
});

test('Provider throttling returns its retry delay to the caller without retrying the extraction', async () => {
  for (const [header, expected] of [['135', '135'], ['0', '0'], ['1.5', '5'], [null, '5']] as const) {
    let calls = 0;
    const api = createApiHandler({ env, extract: (source, config, options) => extractAdaption(source, config, {
      ...options, fetchImpl: async () => {
        calls += 1;
        return new Response(null, { status: 429, headers: header === null ? {} : { 'Retry-After': header } });
      },
    }) });
    const result = await api(request());
    assert.equal(result.status, 429);
    assert.equal((await result.json()).error.code, 'provider_busy');
    assert.equal(result.headers.get('Retry-After'), expected);
    assert.equal(calls, 1);
  }
});

test('The absolute request deadline and minimum remaining budget prevent late repairs', async () => {
  for (const [concludedAt, expectedStatus] of [[46_000, 502], [56_000, 504]]) {
    let clockReads = 0;
    let elapsed = 20_000;
    let calls = 0;
    const api = createApiHandler({
      env: { ...env, ADAPTION_TIMEOUT_MS: '90000' },
      now: () => ++clockReads === 1 ? 0 : elapsed,
      extract: async () => {
        calls += 1;
        elapsed = concludedAt;
        throw new ExtractionShapeError(usage);
      },
    });
    const result = await api(request());
    assert.equal(result.status, expectedStatus);
    assert.equal((await result.json()).meta.attempts, 1);
    assert.equal(calls, 1);
  }
});

test('Caller cancellation wins over a repairable provider result', async () => {
  const controller = new AbortController();
  let calls = 0;
  const api = createApiHandler({ env, extract: async () => {
    calls += 1;
    controller.abort();
    throw new ExtractionShapeError(usage);
  } });
  const result = await api(request(controller.signal));
  assert.equal(result.status, 408);
  const body = await result.json();
  assert.equal(body.error.code, 'cancelled');
  assert.equal(body.meta.attempts, 1);
  assert.equal(calls, 1);
});

test('A one-attempt benchmark and a full instance starts budget each disable repair', async () => {
  for (const settings of [{ env, allowRepair: false }, { env: { ...env, BRIEFREADY_MAX_REVIEWS_PER_MINUTE: '1' } }]) {
    let calls = 0;
    const api = createApiHandler({ ...settings, extract: async () => {
      calls += 1;
      throw new ExtractionShapeError(usage);
    } });
    const result = await api(request());
    assert.equal(result.status, 502);
    assert.equal((await result.json()).meta.attempts, 1);
    assert.equal(calls, 1);
  }
});
