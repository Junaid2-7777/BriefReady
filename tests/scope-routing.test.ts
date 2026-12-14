import assert from 'node:assert/strict';
import test from 'node:test';
import { derive, serializeOutput } from '../src/core/projections.ts';
import { createApiHandler } from '../src/server/api.ts';
import { extractRoutedAdaption, routeAdaption } from '../src/server/routed-extract.ts';
import { candidate, sourceOf } from './fixtures/candidates.ts';
import { scopePassages } from '../src/core/scope-routing.ts';

function request(text: string) {
  return new Request('http://localhost/api/reviews', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, revision: 7, intake: 'v1' }),
  });
}
const env = { BRIEFREADY_INTAKE: 'routed', ADAPTION_API_KEY: 'synthetic' };
const metadata = { model: 'synthetic', usage: null };

test('a grounded whole-source aside returns an actionable hold before scope extraction', async () => {
  const text = 'Which star is closest to the Earth?';
  const api = createApiHandler({
    env, routeScope: async () => ({ ...metadata, roles: ['aside'] }),
    extractScope: async () => assert.fail('A verified hold must skip extraction'),
  });
  const response = await api(request(text));
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.equal(result.outcome, 'held');
  assert.equal(result.intake.reason, 'unrelated_ask');
  assert.equal(result.source.text, text);
  assert.equal(result.intake.evidence[0].quote, text);
  assert.equal(result.meta.attempts, 1);
});

test('an independently labelled middle aside disappears from extractor input and outputs while original offsets survive', async () => {
  const task = 'Build a booking site for the chess club.';
  const aside = '🧥 Which rain jacket should I buy for my commute?';
  const exclusion = 'Do not add payments at launch.';
  const text = [task, aside, exclusion].join('\r\n');
  const api = createApiHandler({
    env, routeScope: async () => ({ ...metadata, roles: ['work', 'aside', 'context'] }),
    extractScope: async (masked, rows) => {
      assert.equal(masked.length, text.length);
      assert.doesNotMatch(masked, /rain jacket/);
      assert.deepEqual(rows.map(row => row.quote), [task, exclusion]);
      return { ...metadata, candidates: { records: [
        candidate({ id: 'task', quote: task, statement: task, type: 'deliverable' }),
        candidate({ id: 'boundary', quote: exclusion, statement: exclusion, type: 'exclusion', commitment: 'excluded' }),
      ] } };
    },
  });
  const response = await api(request(text));
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.equal(result.intake.kind, 'mixed');
  assert.ok(result.intake.excluded.every(({ start, end, quote }: { start: number; end: number; quote: string }) =>
    text.slice(start, end) === quote));
  assert.equal(result.review.source.text, text);
  assert.equal(result.review.records[1].evidence.start, text.indexOf(exclusion));
  for (const output of ['brief', 'checklist'] as const) {
    const copied = serializeOutput(derive(result.review, {}).lines, output);
    assert.match(copied, /payments at launch/);
    assert.doesNotMatch(copied, /rain jacket/);
  }
});

test('the local checks preserve commissioned work and a literal question despite an aside label', async () => {
  const task = 'Could you design a brochure for a library?';
  const text = [task, 'Use the following question as the title:', 'What does the sky look like at dusk?'].join('\n');
  for (const [original, roles] of [[task, ['aside']], [text, ['work', 'context', 'aside']]] as const) {
    const api = createApiHandler({
      env, routeScope: async () => ({ ...metadata, roles: [...roles] }),
      extractScope: async source => {
        assert.equal(source, original);
        return { ...metadata, candidates: { records: [candidate({
          id: 'artifact', quote: task, statement: task, type: 'deliverable',
        })] } };
      },
    });
    const response = await api(request(original));
    assert.equal(response.status, 200);
    const result = await response.json();
    assert.equal(result.outcome, 'reviewed');
    assert.deepEqual(result.intake.excluded, []);
  }
});

test('the provider decoders require complete route coverage and obtain verbatim evidence from source IDs', async () => {
  const text = '🎟️ Print 12 cards. No delivery.';
  const rows = scopePassages(sourceOf(text));
  const complete = (payload: unknown): typeof fetch => async () => Response.json({
    choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(payload) } }],
  });
  const config = { apiKey: 'synthetic', model: 'synthetic', timeoutMs: 2_000, maxCompletionTokens: 1024 };
  await assert.rejects(routeAdaption(rows, config, { fetchImpl: complete({ roles: ['work'] }) }), {
    name: 'ExtractionShapeError',
  });
  const { candidates } = await extractRoutedAdaption(text, rows, config, { fetchImpl: complete({ records: [
    { at: '1', focus: 'print 12 cards', type: 'deliverable', commitment: 'required', statement: 'Print 12 cards.', field: null, question: null },
    { at: '2', focus: null, type: 'exclusion', commitment: 'excluded', statement: 'No delivery.', field: null, question: null },
  ] }) });
  assert.deepEqual(candidates.records.map(record => record.quote), ['Print 12 cards', 'No delivery.']);
});

test('wholly omitted explicit exclusions and ownership survive without promoting capability language', async () => {
  const text = 'Draft a courier comparison. Our accountant will supply the invoices. No renewal at launch. We can send photographs.';
  const rows = scopePassages(sourceOf(text)).map((unit, i) => ({ ...unit, role: i ? 'context' : 'work' } as const));
  const config = { apiKey: 'synthetic', model: 'synthetic', timeoutMs: 2_000, maxCompletionTokens: 1024 };
  const { candidates } = await extractRoutedAdaption(text, rows, config, { fetchImpl: async () => Response.json({
    choices: [{ finish_reason: 'stop', message: { content: JSON.stringify({ records: [{
      at: '1', focus: null, type: 'deliverable', commitment: 'required', statement: rows[0].quote, field: null, question: null,
    }] }) } }],
  }) });
  assert.deepEqual(candidates.records.map(record => [record.type, record.quote]), [
    ['deliverable', rows[0].quote], ['responsibility', rows[1].quote], ['exclusion', rows[2].quote],
  ]);
});

test('one-pass routing uses one provider call and drops a candidate keyed to the verified aside', async () => {
  const job = 'Rebuild the clinic booking page.';
  const aside = 'Which hiking boots should I buy for my holiday?';
  const limit = 'No payment processing at launch.';
  const text = [job, aside, limit].join(' ');
  let combined = 0;
  const api = createApiHandler({
    env: { ...env, BRIEFREADY_INTAKE: 'one-pass' },
    routeScope: async () => assert.fail('One-pass reviews must not invoke a separate relevance request'),
    extractScope: async () => assert.fail('One-pass reviews must not invoke a separate extraction request'),
    extractCombined: async urls => {
      combined += 1;
      assert.deepEqual(urls.map(({ quote }) => quote), [job, aside, limit]);
      return { ...metadata, roles: ['work', 'aside', 'context'], records: [
        { at: '1', focus: null, type: 'deliverable', commitment: 'required', statement: job, field: null, question: null },
        { at: '2', focus: null, type: 'deliverable', commitment: 'required', statement: 'Buy hiking boots', field: null, question: null },
      ] };
    },
  });
  const response = await api(request(text));
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.equal(result.intake.kind, 'mixed');
  assert.equal(result.review.source.text, text);
  const checklist = serializeOutput(derive(result.review, {}).lines, 'checklist');
  assert.doesNotMatch(checklist, /hiking boots/);
  assert.match(checklist, /payment processing at launch/);
  assert.equal(result.meta.attempts, 1);
  assert.equal(combined, 1);
});
