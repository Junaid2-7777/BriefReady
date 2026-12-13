import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { derive, serializeOutput, serializeQuestions } from '../src/core/projections.ts';
import { verify } from '../src/core/verify.ts';
import { candidate, sourceOf } from '../tests/fixtures/candidates.ts';

const feed = 'https://www.gov.uk/bank-holidays.json';
const citation = 'https://www.gov.uk/bank-holidays';
const regions = ['england-and-wales', 'scotland', 'northern-ireland'] as const;
type Region = typeof regions[number];
type Event = { title: string; date: string };
type Selection = { phase: string; optIn: boolean; region: string; date: string };
const maxBytes = 256 * 1024;
const ttl = 15 * 60 * 1000;

function dateKey(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/u.test(value)) return false;
  const date = new Date(value);
  return Number.isFinite(+date) && date.toISOString().startsWith(value);
}

async function readCalendar(get: typeof fetch, now: number) {
  const response = await get(feed, { redirect: 'error', signal: AbortSignal.timeout(3000) });
  if (!response.ok || !/^application\/json\b/iu.test(response.headers.get('content-type') ?? '') || !response.body) throw new Error('Unavailable feed');
  const reader = response.body.getReader();
  const pieces: Uint8Array[] = [];
  let bytes = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    bytes += value.length;
    if (bytes > maxBytes) {
      await reader.cancel();
      throw new Error('Feed exceeds byte budget');
    }
    pieces.push(value);
  }
  const data = Buffer.concat(pieces);
  const raw = JSON.parse(data.toString('utf8'));
  const byRegion = new Map<Region, Event[]>();
  for (const name of regions) {
    const part = raw?.[name];
    if (part?.division !== name || !Array.isArray(part.events) || part.events.length === 0) throw new Error('Invalid calendar region');
    byRegion.set(name, part.events.map((value: Event) => {
      if (typeof value?.title !== 'string' || !value.title.trim() || value.title.length > 160 ||
        typeof value.date !== 'string' || !dateKey(value.date)) throw new Error('Invalid calendar event');
      return { title: value.title, date: value.date };
    }));
  }
  return { byRegion, observedAt: now, digest: createHash('sha256').update(data).digest('hex') };
}

type Calendar = Awaited<ReturnType<typeof readCalendar>>;
async function check(selection: Selection, get: typeof fetch, now: number, cached?: Calendar) {
  const { phase, optIn, region, date } = selection;
  if (phase !== 'ready' || !optIn || !regions.includes(region as Region) || !dateKey(date)) return { status: 'not-requested' };
  try {
    const calendar = cached ?? await readCalendar(get, now);
    const events = calendar.byRegion.get(region as Region)!;
    const source = { publisher: 'GOV.UK', url: citation, observedAt: new Date(calendar.observedAt).toISOString(), feedSha256: calendar.digest };
    if (now - calendar.observedAt > ttl) return { status: 'stale', source };
    const years = events.map((event) => Number(event.date.slice(0, 4)));
    const year = Number(date.slice(0, 4));
    if (year < Math.min(...years) || year > Math.max(...years)) return { status: 'outside-coverage', source };
    const matches = events.filter((event) => event.date === date);
    return { status: matches.length ? 'found' : 'no-listed-match', region, date, matches, source };
  } catch {
    return { status: 'unavailable' };
  }
}

const headers = { 'Content-Type': 'application/json' };
const fixtures: Record<Region, Event[]> = {
  'england-and-wales': [{ title: 'Christmas Day', date: '2026-12-25' }, { title: 'Boxing Day', date: '2026-12-28' }],
  scotland: [{ title: '2nd January', date: '2026-01-02' }],
  'northern-ireland': [{ title: 'St Patrick’s Day', date: '2026-03-17' }],
};
let calls = 0;
const mocked: typeof fetch = async (url) => {
  assert.equal(url, feed);
  calls++;
  return Response.json(Object.fromEntries(Object.entries(fixtures).map(([division, events]) => [division, { division, events }])));
};
const now = Date.now();
const selection: Selection = { phase: 'ready', optIn: true, region: 'england-and-wales', date: '2026-12-28' };
const outcomes = [];
const saved = await readCalendar(mocked, now);
for (const [patch, expected, stale] of [
  [{}, 'found', false],
  [{ region: 'scotland', date: '2026-01-02' }, 'found', false],
  [{ region: 'england-and-wales', date: '2026-01-02' }, 'no-listed-match', false],
  [{ region: 'northern-ireland', date: '2026-03-17' }, 'found', false],
  [{ date: '2050-01-01' }, 'outside-coverage', false],
  [{}, 'stale', true],
] as const) {
  const result = await check({ ...selection, ...patch }, mocked, now, stale ? { ...saved, observedAt: now - ttl - 1 } : saved);
  assert.equal(result.status, expected);
  assert.equal(result.source?.publisher, 'GOV.UK');
  outcomes.push({ selection: { ...selection, ...patch }, result });
}
const callCount = calls;
for (const patch of [{ phase: 'held' }, { phase: 'submitting' }, { optIn: false }, { region: 'other' }]) {
  assert.equal((await check({ ...selection, ...patch }, mocked, now)).status, 'not-requested');
}
assert.equal(calls, callCount);
const faults: typeof fetch[] = [
  async () => new Response(null, { status: 503 }),
  async () => { throw new DOMException('timeout', 'TimeoutError'); },
  async () => new Response('{}', { headers }),
  async () => new Response(' '.repeat(maxBytes + 1), { headers }),
];
for (const fault of faults) assert.equal((await check(selection, fault, now)).status, 'unavailable');

function exportsFor(text: string, quote: string) {
  const review = verify(sourceOf(text), { records: [candidate({ id: 'pilot-job', statement: quote, quote })] });
  return () => {
    const { lines, questions } = derive(review, {});
    return [serializeOutput(lines, 'brief'), serializeOutput(lines, 'checklist'), serializeQuestions(questions)];
  };
}
for (const [text, quote] of [
  ['Design a brochure. Unrelated question. What should I do this Sunday?', 'Design a brochure.'],
  ['Print 12 cards only after the client approves.', 'Print 12 cards only after the client approves.'],
  ['We will provide the photos.', 'We will provide the photos.'],
]) {
  const project = exportsFor(text, quote);
  const before = project();
  for (const result of [await check(selection, mocked, now), await check({ ...selection, date: '2026-12-29' }, mocked, now), await check(selection, faults[0], now)]) {
    assert(['found', 'no-listed-match', 'unavailable'].includes(result.status));
    assert.deepEqual(project(), before);
  }
}

const live = [];
if (process.argv.includes('--live')) {
  for (const region of ['england-and-wales', 'northern-ireland'] as const) {
    const result = await check({ ...selection, region }, fetch, Date.now());
    live.push(result);
  }
}
const receipt = {
  observedAt: new Date(now).toISOString(), source: feed, citation, attribution: 'Contains public sector information licensed under the Open Government Licence v3.0.',
  configuration: { timeoutMs: 3000, maxBytes, ttlMs: ttl, followsRedirects: false, scope: 'isolated command-line pilot' },
  supported: { passed: outcomes.length, scheduled: 6, outcomes },
  suppressed: { passed: 4, scheduled: 4 }, faults: { passed: 4, scheduled: 4, staleCheckedInSupportedCases: true },
  scopeIsolation: { passed: 9, scheduled: 9, method: 'Isolated adapter beside three checked fixture projections, three outcomes each' },
  live, disposition: 'disabled-in-product', limit: 'No signed-out browser integration. Controlled timeout is a simulated fetch failure. Two retrievals, when available, cover one date only.',
};
const output = process.argv.find((argument) => argument.endsWith('.json')) ?? '.evaluation/r3-pilot/receipt.json';
mkdirSync(dirname(output), { recursive: true });
writeFileSync(output, JSON.stringify(receipt, null, 2) + '\n', { flag: 'wx' });
console.log(`6 supported checks, 4 suppressed actions, 4 faults, 9 isolation comparisons. Live: ${live.map((result) => result.status).join(', ') || 'skipped'}.`);
