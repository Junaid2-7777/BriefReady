import {
  calendarTtlMs, calendarUrl, isDate, isSelection, isTitle, regions,
  type HolidayMatch, type HolidayResult, type HolidaySelection, type Region,
} from '../core/bankHolidays.ts';
import { readJson } from './json.ts';
import { createReviewLimiter } from './rate-limit.ts';
import { productionSecurityHeaders } from './security-headers.ts';

const feed = 'https://www.gov.uk/bank-holidays.json';
type Entry = HolidayMatch & { date: string };
type Calendar = { data: Map<Region, Entry[]>; observedAt: number; etag: string | null };

function calendarData(raw: unknown) {
  if (!raw || typeof raw !== 'object') throw new Error('Missing calendar');
  const data = new Map<Region, Entry[]>();
  for (const region of Object.keys(regions) as Region[]) {
    const division = (raw as Record<string, { division?: unknown; events?: unknown }>)[region];
    if (division?.division !== region || !Array.isArray(division.events) || !division.events.length) throw new Error('Missing division');
    const entries: Entry[] = [];
    for (const event of division.events) {
      if (!isDate(event?.date) || !isTitle(event.title) || (event.notes !== '' && event.notes !== 'Substitute day')) {
        throw new Error('Unsupported event');
      }
      entries.push({ date: event.date, title: event.title, substitute: event.notes === 'Substitute day' });
    }
    data.set(region, entries);
  }
  return data;
}

async function retrieve(get: typeof fetch, signal: AbortSignal, now: () => number, saved?: Calendar): Promise<Calendar> {
  const headers = new Headers({ Accept: 'application/json' });
  if (saved?.etag) headers.set('If-None-Match', saved.etag);
  const response = await get(feed, { headers, signal, redirect: 'error', credentials: 'omit', cache: 'no-store' });
  signal.throwIfAborted();
  if (response.redirected || (response.url && response.url !== feed)) throw new Error('Unexpected source');
  if (response.status === 304 && saved?.etag && (!response.headers.has('etag') || response.headers.get('etag') === saved.etag)) {
    return { ...saved, observedAt: now() };
  }
  if (response.status !== 200 || response.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase() !== 'application/json') {
    void response.body?.cancel().catch(() => undefined);
    throw new Error('Unavailable calendar');
  }
  const data = calendarData(await readJson(response, 256 * 1024, signal));
  signal.throwIfAborted();
  return { data, observedAt: now(), etag: response.headers.get('etag') };
}

function select(calendar: Calendar, { region, date }: HolidaySelection): HolidayResult {
  const year = date.slice(0, 4);
  const events = calendar.data.get(region)!.filter(event => event.date.startsWith(year));
  const matches = events.filter(event => event.date === date).map(({ title, substitute }) => ({ title, substitute }));
  const covered = events.some(event => event.date.startsWith(year + '-01')) && events.some(event => event.date.startsWith(year + '-12'));
  if (matches.length > 4) throw new Error('Ambiguous date');
  return {
    region, date, matches,
    status: matches.length ? 'found' : covered ? 'no-listed-match' : 'outside-coverage',
    source: { publisher: 'GOV.UK', url: calendarUrl, observedAt: new Date(calendar.observedAt).toISOString() },
  };
}

function reply(status: number, value: HolidayResult | { status: string }) {
  return Response.json(value, { status, headers: {
    ...productionSecurityHeaders, 'Cache-Control': 'no-store', ...(status === 405 && { Allow: 'POST' }),
  } });
}

export function createBankHolidayHandler({
  enabled = process.env.BRIEFREADY_BANK_HOLIDAYS === '1', get = fetch, now = Date.now,
} = {}) {
  let saved: Calendar | undefined;
  let fetching = false;
  const reserve = createReviewLimiter(60, 12);
  return async function handler(request: Request, peer: { address?: string } = {}) {
    if (!enabled) return reply(404, { status: 'unavailable' });
    if (request.method !== 'POST') return reply(405, { status: 'invalid-selection' });
    const url = new URL(request.url);
    const origin = request.headers.get('origin');
    const site = request.headers.get('sec-fetch-site');
    if ((origin && origin !== url.origin) || (site && site !== 'same-origin')) return reply(403, { status: 'invalid-selection' });
    if (url.search || request.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase() !== 'application/json') {
      return reply(400, { status: 'invalid-selection' });
    }
    if (reserve(peer, performance.now())) return reply(429, { status: 'unavailable' });
    const readSignal = AbortSignal.any([request.signal, AbortSignal.timeout(1500)]);
    const selected = await readJson(request, 256, readSignal).catch(() => null);
    if (!isSelection(selected) || readSignal.aborted) return reply(400, { status: 'invalid-selection' });
    const age = saved ? now() - saved.observedAt : 0;
    if (!saved || age < 0 || age >= calendarTtlMs) {
      if (fetching) return reply(503, { status: 'unavailable' });
      fetching = true;
      const timer = AbortSignal.timeout(3000);
      try {
        saved = await retrieve(get, AbortSignal.any([timer, request.signal]), now, saved);
      } catch {
        if (saved) return reply(503, { status: 'stale' });
        return timer.aborted ? reply(504, { status: 'timeout' }) : reply(503, { status: 'unavailable' });
      } finally {
        fetching = false;
      }
    }
    try {
      return reply(200, select(saved, selected));
    } catch {
      return reply(503, { status: 'unavailable' });
    }
  };
}

export const handleBankHolidays = createBankHolidayHandler();
