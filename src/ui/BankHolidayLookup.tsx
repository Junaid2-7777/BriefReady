import { CalendarDays, ChevronDown } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { calendarTtlMs, calendarUrl, isHolidayResult, isSelection, regions, type HolidayResult } from '../core/bankHolidays.ts';
import './bankHolidays.css';

const messages = {
  pending: 'Checking the GOV.UK calendar…',
  unavailable: 'The GOV.UK calendar is unavailable. You can continue your review.',
  timeout: 'The calendar check timed out. Your review is unchanged.',
  stale: 'This calendar check has expired. Check GOV.UK again for current information.',
  cancelled: 'Calendar check cancelled.',
};

function Context({ result }: { result: HolidayResult }) {
  const { date, region, matches, source } = result;
  const dateLabel = new Date(date).toLocaleDateString('en-GB', { dateStyle: 'long', timeZone: 'UTC' });
  return <div className="holiday-context">
    <p><strong>{regions[region]} · <time dateTime={date}>{dateLabel}</time></strong></p>
    {result.status === 'found' ? <>
      {matches.map(({ title, substitute }, index) => <p key={index}>{title}{substitute ? ' (substitute day)' : ''}</p>)}
      <p>Ask your client whether the bank holiday affects their schedule.</p>
    </> : <p>{result.status === 'no-listed-match'
      ? 'GOV.UK lists no bank holiday for this date. Confirm availability with your client.'
      : 'The calendar does not cover this date. Check with your client.'}</p>}
    <p><a href={calendarUrl} target="_blank" rel="noopener noreferrer">GOV.UK bank holidays</a> · Checked{' '}
      <time dateTime={source.observedAt}>{source.observedAt.slice(0, 19).replace('T', ' ')} UTC</time></p>
    <p className="holiday-credit">Contains public sector information licensed under the{' '}
      <a href="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/" target="_blank" rel="noopener noreferrer">Open Government Licence v3.0</a>.</p>
  </div>;
}

function CalendarForm() {
  const [region, setRegion] = useState('');
  const [date, setDate] = useState('');
  const [state, setState] = useState<HolidayResult | keyof typeof messages | null>(null);
  const active = useRef<AbortController | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => () => {
    active.current?.abort();
    active.current = null;
  }, []);

  useEffect(() => {
    if (!state || typeof state === 'string') return;
    const expires = Date.parse(state.source.observedAt) + calendarTtlMs;
    const expire = () => {
      if (Date.now() >= expires) setState(current => current === state ? 'stale' : current);
    };
    const timer = window.setTimeout(expire, Math.max(0, expires - Date.now()));
    document.addEventListener('visibilitychange', expire);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', expire);
    };
  }, [state]);

  function clear(cancelled = false) {
    active.current?.abort();
    active.current = null;
    setState(cancelled ? 'cancelled' : null);
    if (cancelled) trigger.current?.focus();
  }

  async function check(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const selection = { region, date };
    if (active.current || !isSelection(selection)) return;
    const controller = new AbortController();
    active.current = controller;
    setState('pending');
    const timer = window.setTimeout(() => {
      if (active.current !== controller) return;
      controller.abort();
      active.current = null;
      setState('timeout');
    }, 6500);
    try {
      const response = await fetch('/api/bank-holidays', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(selection),
        signal: controller.signal, credentials: 'omit', redirect: 'error',
      });
      const data: unknown = await response.json();
      if (active.current !== controller) return;
      if (!response.ok || !isHolidayResult(data, selection)) {
        const reason = data && typeof data === 'object' && 'status' in data ? data.status : null;
        setState(reason === 'stale' || reason === 'timeout' ? reason : 'unavailable');
        return;
      }
      const age = Date.now() - Date.parse(data.source.observedAt);
      setState(age >= calendarTtlMs || age < -60000 ? 'stale' : data);
    } catch {
      if (active.current === controller) setState('unavailable');
    } finally {
      window.clearTimeout(timer);
      if (active.current === controller) active.current = null;
    }
  }

  return <form className="holiday-form" onSubmit={check} aria-label="UK bank holiday check">
    <p id="holiday-notice">Only your region and date go to BriefReady. GOV.UK supplies the full calendar without seeing your selection or request. The result stays separate from your review and copies.</p>
    <div className="holiday-fields">
      <label>UK region
        <select required value={region} onChange={event => { clear(); setRegion(event.target.value); }}>
          <option value="">Choose a region</option>
          {Object.entries(regions).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
      </label>
      <label>Date
        <input type="date" required min="1000-01-01" max="9999-12-31" value={date} onChange={event => { clear(); setDate(event.target.value); }} />
      </label>
    </div>
    <div className="button-row">
      <button className="button outlined small" ref={trigger} type="submit" aria-describedby="holiday-notice"
        disabled={!isSelection({ region, date })} aria-disabled={state === 'pending'}>Check GOV.UK</button>
      {state === 'pending' && <button type="button" className="text-button" onClick={() => clear(true)}>Cancel check</button>}
    </div>
    <div role="status" aria-atomic="true">
      {typeof state === 'string' ? messages[state] : state && <Context result={state} />}
    </div>
  </form>;
}

export function BankHolidayLookup() {
  const [open, setOpen] = useState(false);
  return <div className="holiday-lookup">
    <button type="button" className="holiday-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
      <CalendarDays size={17} aria-hidden="true" /> Check UK bank holidays <ChevronDown size={16} aria-hidden="true" />
    </button>
    {open && <CalendarForm />}
  </div>;
}
