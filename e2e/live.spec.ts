import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import type { Review } from '../src/core/model.ts';

test.skip(!process.env.BRIEFREADY_LIVE_URL, 'Set BRIEFREADY_LIVE_URL to run against a live deployment.');

const artifacts = process.env.BRIEFREADY_EVIDENCE_DIR;
const addendum = ' Only staff can confirm a place.';

async function generate(page: Page) {
  const started = Date.now();
  const responsePromise = page.waitForResponse((response) =>
    new URL(response.url()).pathname === '/api/reviews' && response.request().method() === 'POST');
  await page.getByRole('button', { name: 'Review request' }).click();
  const response = await responsePromise;
  expect(response.ok(), `Review returned ${response.status()}`).toBeTruthy();
  const body = await response.json() as { review: Review; meta?: unknown };
  await expect(page.getByText('Review ready', { exact: true })).toBeVisible();
  return { body, latencyMs: Date.now() - started };
}

async function takeScreenshot(page: Page, filename: string) {
  if (!artifacts) return;
  await mkdir(artifacts, { recursive: true });
  await page.screenshot({ path: resolve(artifacts, filename), fullPage: true, animations: 'disabled' });
}

test('signed-out booking comparison preserves the original clauses and rules out instant confirmation', async ({ page, context, request }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const health = await request.get('/api/health');
  expect(health.ok()).toBeTruthy();
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/app');
  await page.evaluate(() => document.fonts.ready);
  await takeScreenshot(page, 'desktop-intake.png');
  await page.getByRole('button', { name: 'Class booking' }).click();
  const input = page.getByRole('textbox', { name: 'Paste your client’s message' });
  const original = await input.inputValue();
  const first = await generate(page);
  expect(first.body.review.source.text).toBe(original);
  expect(first.body.review.records.some(({ status, statement }) => status === 'missing' && /launch date/i.test(statement))).toBeTruthy();
  const possible = page.getByText('Two possible builds', { exact: true });
  await expect(possible).toBeVisible();
  await possible.click();
  await expect(page.getByText(/instant|immediate/i).first()).toBeVisible();
  await page.getByText('Why this is open', { exact: true }).click();
  const firstQuestion = page.locator('.first-question');
  await firstQuestion.getByRole('button', { name: 'View source' }).click();
  await expect(page.locator('mark')).toContainText(/book/i);
  await takeScreenshot(page, 'desktop-booking-review.png');
  await page.getByRole('tab', { name: 'Checklist' }).click();
  await page.getByRole('button', { name: 'Copy checklist' }).click();
  const checklist = await page.evaluate(() => navigator.clipboard.readText());
  expect(checklist).toMatch(/Constraints\s+- .*12/i);
  expect(checklist).toMatch(/Client inputs\s+- .*photos/i);
  expect(checklist).toMatch(/Exclusions\s+- .*pay/i);
  expect(checklist).not.toMatch(/automatically|instant(?:ly)? reserv/i);
  await page.getByRole('button', { name: 'Edit request' }).click();
  await input.fill(original + addendum);
  const amended = await generate(page);
  await expect(possible).toHaveCount(0);
  const quotes = (review: Review) => review.records.filter(({ evidence, status }) => evidence && status === 'confirmed')
    .map(({ evidence }) => ({ quote: evidence!.quote, start: evidence!.start, end: evidence!.end }));
  expect(quotes(amended.body.review)).toEqual(expect.arrayContaining(quotes(first.body.review)));
  expect(quotes(amended.body.review).some(({ quote }) => /only staff/i.test(quote))).toBeTruthy();
  expect(amended.body.review.records.some(({ status, field }) => status === 'missing' && /launch/.test(field ?? ''))).toBeTruthy();
  expect(amended.body.review.records.some(({ status, decision }) => status === 'unclear' && /book|customer/.test(decision?.question?.toLowerCase() ?? ''))).toBeTruthy();
  await page.setViewportSize({ width: 390, height: 844 });
  await takeScreenshot(page, 'mobile-amended-review.png');
  if (artifacts) await writeFile(resolve(artifacts, 'live-booking.json'), JSON.stringify({
    origin: 'synthetic public demonstration', url: process.env.BRIEFREADY_LIVE_URL,
    observedAt: new Date().toISOString(), health: await health.json(), first, amended, checklist,
  }, null, 2));
});

test('signed-out vague website keeps the site but opens the two quoted qualifiers', async ({ page }) => {
  await page.goto('/app');
  await page.getByRole('button', { name: 'Website refresh' }).click();
  const result = await generate(page);
  const records = result.body.review.records;
  expect(records.some(({ status, statement }) => status === 'confirmed' && /website/i.test(statement))).toBeTruthy();
  for (const phrase of ['modern', 'quickly']) {
    expect(records.some(({ status, evidence }) => status === 'unclear' && evidence?.quote.toLowerCase().includes(phrase))).toBeTruthy();
  }
  if (artifacts) await writeFile(resolve(artifacts, 'live-vague-website.json'), JSON.stringify({
    origin: 'organiser example', url: process.env.BRIEFREADY_LIVE_URL,
    observedAt: new Date().toISOString(), ...result,
  }, null, 2));
});

test('a short website request gives a copyable goal question and keeps vague wording outside builder tasks', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/app');
  const source = 'I want a good website';
  await page.getByRole('textbox', { name: 'Paste your client’s message' }).fill(source);
  const { body } = await generate(page);
  expect(body.review.source.text).toBe(source);
  expect(body.meta).toMatchObject({ provider: 'BriefReady', model: null, attempts: 0 });
  const quality = body.review.records.find(({ type }) => type === 'quality');
  expect(quality).toMatchObject({ status: 'unclear', evidence: { quote: 'good' } });
  await expect(page.locator('.first-question')).toContainText('What should the website help visitors do?');
  await page.getByRole('tab', { name: 'Checklist' }).click();
  await page.getByRole('button', { name: 'Copy checklist' }).click();
  const checklist = await page.evaluate(() => navigator.clipboard.readText());
  expect(checklist).toMatch(/Builder tasks\r?\n- Build a website\.\r?\n\r?\nTo be confirmed/u);
  expect(checklist).toContain('What “good” means is unspecified.');
});

test('signed-out fresh microjob returns a usable brief and zero questions', async ({ page }) => {
  await page.goto('/app');
  const source = 'Please change “Autum menu” to “Autumn menu” in the specials-page headline by Wednesday. Keep the rest of the page as it is.';
  await page.getByRole('textbox', { name: 'Paste your client’s message' }).fill(source);
  const result = await generate(page);
  expect(result.body.review.source.text).toBe(source);
  const records = result.body.review.records;
  expect(records.some(({ status, statement }) => status === 'confirmed' && /autumn menu/i.test(statement))).toBeTruthy();
  await page.getByRole('tab', { name: 'Questions' }).click();
  await expect(page.getByText('No open questions for this request.')).toBeVisible();
  if (artifacts) await writeFile(resolve(artifacts, 'live-microjob.json'), JSON.stringify({
    origin: 'synthetic fresh control', url: process.env.BRIEFREADY_LIVE_URL,
    observedAt: new Date().toISOString(), ...result,
  }, null, 2));
});
