import assert from 'node:assert/strict';
import { test } from 'node:test';
import { calendarTtlMs, isHolidayResult, type HolidaySelection } from '../src/core/bankHolidays.ts';
import { createBankHolidayHandler } from '../src/server/bankHolidays.ts';
import { createApiHandler } from '../src/server/api.ts';
import { calendarFixture } from './fixtures/bank-holidays.ts';

const url = 'https://briefready.example/api/bank-holidays';
const selection = { region: 'england-and-wales', date: '2026-12-28' } as const;
const json = { 'Content-Type': 'application/json' };
const request = (value: object = selection, signal?: AbortSignal) =>
  new Request(url, { method: 'POST', body: JSON.stringify(value), headers: json, signal });
const saved = () => Response.json(calendarFixture, { headers: { ETag: '"calendar-1"' } });

test('only successful reviews advertise an enabled calendar and review output is otherwise identical', async () => {
  for (const enabled of ['1', '0', undefined]) {
    const api = createApiHandler({ env: { BRIEFREADY_INTAKE: 'guarded', BRIEFREADY_BANK_HOLIDAYS: enabled } });
    for (const [text, reviewed] of [['I want a good website', true], ['Hello!', false]] as const) {
      const body = await (await api(new Request('https://briefready.example/api/reviews', {
        method: 'POST', headers: json, body: JSON.stringify({ text, revision: 2, intake: 'v1' }),
      }))).json();
      assert.equal(body.outcome, reviewed ? 'reviewed' : 'held');
      assert.equal(body.meta.bankHolidays, enabled === '1' && reviewed ? true : undefined);
      assert(!JSON.stringify(body.review ?? body.source).includes('bankHolidays'));
    }
  }
});

test('a fixed public request serves five region/date controls and an expired cache is withheld', async () => {
  let now = Date.parse('2026-12-14T02:00:00Z');
  let calls = 0;
  const handler = createBankHolidayHandler({ enabled: true, now: () => now, get: async (input, init) => {
    calls++;
    assert.equal(input, 'https://www.gov.uk/bank-holidays.json');
    assert.equal(init?.body, undefined);
    assert.equal(init?.redirect, 'error');
    assert.equal(init?.credentials, 'omit');
    const headers = new Headers(init?.headers);
    assert.deepEqual([...headers.keys()].sort(), calls === 1 ? ['accept'] : ['accept', 'if-none-match']);
    if (calls === 1) return saved();
    assert.equal(headers.get('if-none-match'), '"calendar-1"');
    return new Response(null, { status: calls === 2 ? 503 : 304 });
  } });
  for (const [region, date, status, matches] of [
    ['england-and-wales', '2026-12-28', 'found', [{ title: 'Boxing Day', substitute: true }]],
    ['scotland', '2026-01-02', 'found', [{ title: '2nd January', substitute: false }]],
    ['england-and-wales', '2026-01-02', 'no-listed-match', []],
    ['northern-ireland', '2026-03-17', 'found', [{ title: 'St Patrick’s Day', substitute: false }]],
    ['england-and-wales', '2044-03-17', 'outside-coverage', []],
  ] as const) {
    const selected: HolidaySelection = { region, date };
    const response = await handler(request(selected));
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    const result = await response.json();
    assert(isHolidayResult(result, selected));
    assert.equal(result.status, status);
    assert.deepEqual(result.matches, matches);
    assert.deepEqual(result.source, { publisher: 'GOV.UK', url: 'https://www.gov.uk/bank-holidays', observedAt: new Date(now).toISOString() });
  }
  assert.equal(calls, 1);
  now += calendarTtlMs;
  assert.deepEqual(await (await handler(request())).json(), { status: 'stale' });
  const revalidated = await (await handler(request())).json();
  assert.equal(revalidated.source.observedAt, new Date(now).toISOString());
  assert.equal(calls, 3);
});

test('disabled, unsupported and malformed selections cannot reach the publisher', async () => {
  let calls = 0;
  const get = async () => { calls++; return saved(); };
  const handler = createBankHolidayHandler({ enabled: true, get });
  assert.equal((await createBankHolidayHandler({ enabled: false, get })(request())).status, 404);
  assert.equal((await handler(new Request(url))).status, 405);
  for (const input of [
    request({ ...selection, region: 'other' }), request({ ...selection, text: 'Do not send this' }),
    request({ ...selection, date: '2026-02-30' }), request({ ...selection, date: 'x'.repeat(300) }),
    request({ ...selection, topic: 'unapproved' }), request({}), request({ ...selection, region: 'toString' }),
    new Request(url, { method: 'POST', headers: { ...json, Origin: 'https://unrelated.example' }, body: JSON.stringify(selection) }),
  ]) assert((await handler(input)).status >= 400);
  assert.equal(calls, 0);
});

test('publisher errors, redirects, invalid dates, unsupported fields and oversized feeds withhold results', async () => {
  const bad = structuredClone(calendarFixture);
  bad.scotland.events[0].date = '2026-02-30';
  const invalidTitle = structuredClone(calendarFixture);
  invalidTitle.scotland.events[0].title = '<p>Invalid</p>';
  for (const response of [
    new Response(null, { status: 503 }), Response.redirect('https://unrelated.example/'),
    new Response('{}', { headers: { 'Content-Type': 'text/html' } }), Response.json({}),
    Response.json(bad), Response.json(invalidTitle), new Response(' '.repeat(256 * 1024 + 1), { headers: json }),
  ]) {
    const handler = createBankHolidayHandler({ enabled: true, get: async () => response });
    assert.deepEqual(await (await handler(request())).json(), { status: 'unavailable' });
  }
});

test('cancelling a publisher request releases only the calendar slot and prevents an old result being cached', async () => {
  const controller = new AbortController();
  let calls = 0;
  const handler = createBankHolidayHandler({ enabled: true, get: async () => {
    if (++calls === 1) controller.abort();
    return saved();
  } });
  assert.equal((await handler(request(selection, controller.signal))).status, 503);
  assert.equal((await handler(request())).status, 200);
  assert.equal(calls, 2);
});

test('a stalled publisher response is cancelled by the independent three-second deadline', async () => {
  let cancelled = false;
  const handler = createBankHolidayHandler({ enabled: true, get: async () => new Response(
    new ReadableStream({ cancel() { cancelled = true; } }), { headers: json },
  ) });
  const timer = setTimeout(() => assert.fail('calendar did not stop'), 5000);
  try {
    const response = await handler(request());
    assert.equal(response.status, 504);
    assert.deepEqual(await response.json(), { status: 'timeout' });
    assert(cancelled);
  } finally {
    clearTimeout(timer);
  }
});
