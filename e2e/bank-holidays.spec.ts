import { writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { verify } from '../src/core/verify.ts';
import { calendarTtlMs } from '../src/core/bankHolidays.ts';
import { createBankHolidayHandler } from '../src/server/bankHolidays.ts';
import { calendarFixture } from '../tests/fixtures/bank-holidays.ts';
import { candidate, sourceOf } from '../tests/fixtures/candidates.ts';

const checkUrl = '**/api/bank-holidays';
const toggle = (page: Page) => page.getByRole('button', { name: 'Check UK bank holidays' });
const form = (page: Page) => page.getByRole('form', { name: 'UK bank holiday check' });
const status = (page: Page) => form(page).getByRole('status');
const check = (page: Page) => page.getByRole('button', { name: 'Check GOV.UK' });
const input = (page: Page) => page.getByRole('textbox', { name: 'Paste your client’s message' });
const selected = { region: 'england-and-wales', date: '2026-12-28' };
const examples = {
  mixed: 'Build a website for a dealership. Separately, should I buy a car for my commute?',
  conditional: 'Print 40 sponsor cards only after the client approves the proof.',
  owner: 'Build a gallery website. We will supply the photos.',
};

async function submit(page: Page, text: string) {
  await input(page).fill(text);
  await page.getByRole('button', { name: 'Review request' }).click();
}

async function openCalendar(page: Page) {
  await toggle(page).click();
  await expect(check(page)).toBeDisabled();
  await form(page).getByLabel('UK region').selectOption(selected.region);
  await expect(check(page)).toBeDisabled();
  await form(page).getByLabel('Date').fill(selected.date);
}

async function ready(page: Page, text: string) {
  await page.route('**/api/reviews', route => {
    const { revision } = route.request().postDataJSON();
    const quote = text.split('. ')[0].replace(/\.?$/u, '.');
    const records = [candidate({ id: 'job', type: 'deliverable', statement: quote, quote,
      ...(text === examples.conditional && { commitment: 'conditional', guard: 'only after the client approves the proof' }),
    })];
    if (text === examples.owner) records.push(candidate({ id: 'owner', type: 'responsibility', actor: 'client',
      statement: 'We will supply the photos.', quote: 'We will supply the photos.' }));
    records.push(candidate({ id: 'due', type: 'date', statement: 'Delivery date', quote: null, commitment: 'missing',
      field: 'schedule.delivery', question: 'When should the work be delivered?', affects: ['job'] }));
    return route.fulfill({ json: { review: verify(sourceOf(text, revision), { records }), meta: { bankHolidays: true } } });
  });
  await page.goto('/app');
  await submit(page, text);
  await expect(toggle(page)).toBeVisible();
}

async function outputs(page: Page) {
  const values = [];
  for (const [label, action] of [['Brief', 'Copy brief'], ['Checklist', 'Copy checklist'], ['Questions', 'Copy all']]) {
    await page.getByRole('tab', { name: label }).click();
    values.push(await page.getByRole('tabpanel').innerText());
    await page.evaluate(() => navigator.clipboard.writeText(''));
    await page.getByRole('button', { name: action, exact: true }).click();
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).not.toBe('');
    values.push(await page.evaluate(() => navigator.clipboard.readText()));
  }
  return values;
}

test('no calendar traffic on draft, pending, held, ready or selection alone', async ({ page }) => {
  let requests = 0;
  await page.route(checkUrl, route => { requests++; return route.abort(); });
  let release!: () => void;
  const pending = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/api/reviews', async route => {
    const { text, revision } = route.request().postDataJSON();
    await pending;
    await route.fulfill({ json: { source: sourceOf(text, revision), outcome: 'held', intake: { reason: 'needs_context', evidence: [] },
      meta: { bankHolidays: true } } });
  });
  await page.goto('/app');
  await expect(toggle(page)).toHaveCount(0);
  await submit(page, 'Please help');
  await expect(page.getByRole('button', { name: 'Cancel', exact: true })).toBeVisible();
  await expect(toggle(page)).toHaveCount(0);
  release();
  await expect(page.getByRole('heading', { name: 'What work are you reviewing?' })).toBeVisible();
  await expect(toggle(page)).toHaveCount(0);
  await ready(page, examples.owner);
  await openCalendar(page);
  await expect(check(page)).toBeEnabled();
  expect(requests).toBe(0);
});

for (const [kind, text] of Object.entries(examples)) {
  test('calendar leaves rendered and copied outputs unchanged for ' + kind + ' work', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    if (kind === 'mixed') await page.setViewportSize({ width: 320, height: 800 });
    let calls = 0;
    const handler = createBankHolidayHandler({ enabled: true, get: async () => Response.json(calendarFixture) });
    await page.route(checkUrl, async route => {
      const r = route.request();
      expect(r.postDataJSON()).toEqual({ ...selected, date: calls === 1 ? '2026-01-02' : selected.date });
      if (++calls === 3) return route.fulfill({ status: 503, json: { status: 'unavailable' } });
      const response = await handler(new Request(r.url(), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: r.postData() }));
      return route.fulfill({ status: response.status, json: await response.json() });
    });
    await ready(page, text);
    const baseline = await outputs(page);
    if (kind === 'conditional') expect(baseline[1]).toContain('only after the client approves');
    if (kind === 'owner') expect(baseline[3]).toContain('We will supply the photos.');
    await openCalendar(page);
    await check(page).click();
    await expect(status(page)).toContainText('Boxing Day (substitute day)');
    await expect(status(page)).toContainText('28 December 2026');
    await expect(status(page)).toContainText('UTC');
    await expect(status(page).getByRole('link', { name: 'GOV.UK bank holidays' })).toHaveAttribute('href', 'https://www.gov.uk/bank-holidays');
    if (kind === 'mixed') {
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
      expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([]);
    }
    expect(await outputs(page)).toEqual(baseline);
    await form(page).getByLabel('Date').fill('2026-01-02');
    await expect(status(page)).toBeEmpty();
    await check(page).click();
    await expect(status(page)).toContainText('no bank holiday');
    expect(await outputs(page)).toEqual(baseline);
    await form(page).getByLabel('Date').fill(selected.date);
    await check(page).click();
    await expect(status(page)).toContainText('unavailable');
    expect(await outputs(page)).toEqual(baseline);
    expect(calls).toBe(3);
  });
}

test('publisher faults, a mismatched date and expired answers never disable review or expose source HTML', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.clock.install();
  let step = 0;
  await page.route(checkUrl, route => {
    step++;
    if (step === 1) return route.fulfill({ status: 503, json: { status: 'unavailable' } });
    if (step === 2) return route.fulfill({ status: 504, json: { status: 'timeout' } });
    if (step === 3) return route.fulfill({ status: 200, contentType: 'text/html', body: '<b>Raw publisher content</b>' });
    if (step === 4) return route.fulfill({ status: 503, json: { status: 'stale' } });
    return route.fulfill({ json: { ...selected, date: step === 5 ? '2026-12-25' : selected.date, status: 'found',
      matches: [{ title: 'Boxing Day', substitute: true }],
      source: { url: 'https://www.gov.uk/bank-holidays', publisher: 'GOV.UK', observedAt: new Date().toISOString() } } });
  });
  await ready(page, examples.owner);
  const baseline = await outputs(page);
  await openCalendar(page);
  for (const phrase of ['unavailable', 'timed out', 'unavailable', 'expired', 'unavailable']) {
    await check(page).click();
    await expect(status(page)).toContainText(phrase);
    await expect(status(page)).not.toContainText(/Boxing Day|Raw publisher/);
    expect(await outputs(page)).toEqual(baseline);
  }
  await check(page).click();
  await expect(status(page)).toContainText('Boxing Day');
  await page.clock.fastForward(calendarTtlMs + 15000);
  await expect(status(page)).toContainText('expired');
  await expect(status(page)).not.toContainText('Boxing Day');
});

test('cancellation, changed selections and editing the request discard late calendar responses', async ({ page }) => {
  await page.addInitScript(() => {
    const original = window.fetch;
    window.fetch = (input, init) => input === '/api/bank-holidays' ? new Promise(resolve => {
      window.addEventListener('finish-calendar', () => resolve(Response.json({
        ...JSON.parse(String(init?.body)), status: 'found', matches: [{ title: 'Boxing Day', substitute: true }],
        source: { url: 'https://www.gov.uk/bank-holidays', publisher: 'GOV.UK', observedAt: new Date().toISOString() },
      })), { once: true });
    }) : original(input, init);
  });
  await ready(page, examples.owner);
  await openCalendar(page);
  const finish = () => page.evaluate(() => window.dispatchEvent(new Event('finish-calendar')));
  await check(page).click();
  await form(page).getByRole('button', { name: 'Cancel check' }).click();
  await finish();
  await expect(status(page)).toContainText('cancelled');
  await expect(check(page)).toBeFocused();
  await check(page).click();
  await form(page).getByLabel('UK region').selectOption('scotland');
  await finish();
  await expect(status(page)).toBeEmpty();
  await check(page).click();
  await page.getByRole('button', { name: 'Edit request', exact: true }).click();
  await finish();
  await expect(toggle(page)).toHaveCount(0);
  await expect(input(page)).toHaveValue(examples.owner);
  await submit(page, examples.owner);
  await expect(toggle(page)).toHaveAttribute('aria-expanded', 'false');
  await openCalendar(page);
  await expect(status(page)).toBeEmpty();
});

test('a signed-out local website review keeps all exports intact across the real calendar or disabled baseline', async ({ page, context }) => {
  const live = process.env.BRIEFREADY_CALENDAR_CHECK;
  test.skip(live !== 'enabled' && live !== 'disabled', 'Opt in to a dedicated calendar run.');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const requests: unknown[] = [];
  page.on('request', r => { if (r.url().endsWith('/api/bank-holidays')) requests.push(r.postDataJSON()); });
  await page.goto('/app');
  const response = page.waitForResponse(r => r.url().endsWith('/api/reviews'));
  await submit(page, 'I want a good website');
  const body = await (await response).json();
  expect(body.meta.attempts).toBe(0);
  const baseline = await outputs(page);
  expect(requests).toEqual([]);
  let result = null;
  if (live === 'enabled') {
    await openCalendar(page);
    const checked = page.waitForResponse(r => r.url().endsWith('/api/bank-holidays'));
    await check(page).click();
    result = await (await checked).json();
    expect(requests).toEqual([selected]);
    await expect(status(page)).toContainText('28 December 2026');
    await expect(status(page)).toContainText('Boxing Day (substitute day)');
    await expect(status(page)).toContainText('UTC');
  } else await expect(toggle(page)).toHaveCount(0);
  expect(await outputs(page)).toEqual(baseline);
  if (process.env.BRIEFREADY_CALENDAR_RECEIPT) {
    const receipt = { at: new Date().toISOString(), mode: live, modelAttempts: body.meta.attempts, requests, result,
      outputSha256: createHash('sha256').update(JSON.stringify(baseline)).digest('hex'), renderedAndCopiedUnchanged: true };
    await writeFile(process.env.BRIEFREADY_CALENDAR_RECEIPT, JSON.stringify(receipt, null, 2) + '\n', { flag: 'wx' });
  }
});
