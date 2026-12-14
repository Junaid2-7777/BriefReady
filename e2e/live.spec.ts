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
  await page.getByRole('tab', { name: 'Checklist' }).click();
  await page.getByRole('button', { name: 'Copy checklist' }).click();
  const amendedChecklist = await page.evaluate(() => navigator.clipboard.readText());
  expect(amendedChecklist).toMatch(/Constraints\s+- .*12/i);
  expect(amendedChecklist).toMatch(/Client inputs\s+- .*photos/i);
  expect(amendedChecklist).toMatch(/Exclusions\s+- .*pay/i);
  expect(amendedChecklist).toMatch(/only staff (?:can|may) confirm|confirmation by staff only/i);
  await page.setViewportSize({ width: 390, height: 844 });
  await takeScreenshot(page, 'mobile-amended-review.png');
  if (artifacts) await writeFile(resolve(artifacts, 'live-booking.json'), JSON.stringify({
    origin: 'synthetic public demonstration', url: process.env.BRIEFREADY_LIVE_URL,
    observedAt: new Date().toISOString(), health: await health.json(), first, amended, checklist, amendedChecklist,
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

test.describe('signed-out guarded intake', () => {
  test.skip(!process.env.BRIEFREADY_VERIFY_GUARDED, 'Enable for the release configured with guarded intake.');

  test('explains a personal wish and arithmetic, then asks for scope on the corrected draft', async ({ page, context, request }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    const health = await request.get('/api/health');
    expect(health.ok()).toBeTruthy();
    expect(await health.json()).toMatchObject({ intake: 'guarded' });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/app');
    const input = page.getByRole('textbox', { name: 'Paste your client’s message' });
    const checks = [
      ['I want a car', 'personal_request', 'What work would you like someone to do?', 'mobile-personal-wish.png'],
      ["What's 2+2", 'arithmetic_question', 'This is a maths question.', 'mobile-arithmetic.png'],
      ['Which version of Node.js introduced the built-in test runner?', 'general_question', 'This looks like a general question.', 'mobile-release-history.png'],
      ['!!! ### @@@', 'unreadable_input', 'We couldn’t read a request here.', 'mobile-unreadable.png'],
    ] as const;
    for (const [text, reason, message, screenshot] of checks) {
      await input.fill(text);
      const pending = page.waitForResponse(response =>
        new URL(response.url()).pathname === '/api/reviews' && response.request().method() === 'POST');
      await page.getByRole('button', { name: 'Review request' }).click();
      const response = await pending;
      expect(response.ok()).toBeTruthy();
      expect(await response.json()).toMatchObject({
        outcome: 'held', source: { text }, intake: { reason }, meta: { provider: 'BriefReady', attempts: 0 },
      });
      await expect(page.getByRole('heading', { name: message, exact: true })).toBeFocused();
      await expect(input).toHaveValue(text);
      await expect(page.getByRole('tablist')).toHaveCount(0);
      await expect(page.getByRole('button', { name: 'Review request' })).toBeDisabled();
      await takeScreenshot(page, screenshot);
      await page.getByRole('button', { name: 'Edit request', exact: true }).click();
      await expect(input).toBeFocused();
    }
    await input.fill('Draw a floor plan.');
    const { body } = await generate(page);
    expect(body.meta).toMatchObject({ provider: 'BriefReady', attempts: 0 });
    expect(body.review.records).toEqual(expect.arrayContaining([
      expect.objectContaining({ status: 'confirmed', evidence: expect.objectContaining({ quote: 'Draw a floor plan.' }) }),
    ]));
    const first = page.locator('.first-question');
    const question = 'What space should the floor plan cover, and how will it be used?';
    await expect(first).toContainText(question);
    await first.getByRole('button', { name: `Copy question: ${question}`, exact: true }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(question);
  });

  test('admits commissioned vehicle research and ties it to the pasted evidence', async ({ page }) => {
    await page.goto('/app');
    const text = 'Prepare a shortlist of two used cargo vans for our delivery team. Include payload and fuel economy. We will supply the listings.';
    await page.getByRole('textbox', { name: 'Paste your client’s message' }).fill(text);
    const { body } = await generate(page);
    expect(body.review.source.text).toBe(text);
    const documents = body.review.records.filter(item => item.status === 'confirmed' && item.evidence);
    expect(documents.some(item => /shortlist/i.test(item.evidence!.quote))).toBeTruthy();
    expect(documents.every(item => text.slice(item.evidence!.start, item.evidence!.end) === item.evidence!.quote)).toBeTruthy();
    await expect(page.getByRole('tab', { name: 'Brief' })).toBeVisible();
  });

  test('explains a short indirect advice request and keeps it ready to edit', async ({ page, request }) => {
    test.skip(!process.env.BRIEFREADY_VERIFY_SCREEN_FRAGMENTS, 'Enable for the qualified standalone screening release.');
    const health = await request.get('/api/health');
    expect(await health.json()).toMatchObject({ intake: 'guarded', screenFragments: true });
    await page.goto('/app');
    const text = 'Stainless steel pans have been leaving rainbow marks\nCurious whether that happens with all brands';
    const input = page.getByRole('textbox', { name: 'Paste your client’s message' });
    await input.fill(text);
    const pending = page.waitForResponse(response => new URL(response.url()).pathname === '/api/reviews' &&
      response.request().method() === 'POST');
    await page.getByRole('button', { name: 'Review request' }).click();
    const response = await pending;
    expect(response.ok()).toBeTruthy();
    const held = await response.json();
    expect(held).toMatchObject({
      outcome: 'held', source: { text }, intake: { reason: 'unrelated_ask' }, meta: { provider: 'Adaption' },
    });
    expect([1, 2]).toContain(held.meta.attempts);
    if (held.meta.attempts === 2) expect(held.meta.firstFailure).toBeTruthy();
    await expect(page.getByRole('heading', { name: 'This looks like a separate question.' })).toBeFocused();
    await expect(page.getByRole('tablist')).toHaveCount(0);
    await page.getByRole('button', { name: 'Edit request', exact: true }).click();
    await expect(input).toHaveValue(text);
    await expect(input).toBeFocused();
  });

  test('copies a client loan as an input and keeps installation with the builder', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/app');
    const text = 'We will lend the demo tablet. Install the kiosk reader from the labeled kit, but leave the ventilation panel unchanged.';
    await page.getByRole('textbox', { name: 'Paste your client’s message' }).fill(text);
    const { body } = await generate(page);
    expect(body.review.records).toEqual(expect.arrayContaining([
      expect.objectContaining({ actor: 'client', type: 'responsibility', evidence: expect.objectContaining({ quote: expect.stringContaining('demo tablet') }) }),
    ]));
    await page.getByRole('tab', { name: 'Checklist' }).click();
    await page.getByRole('button', { name: 'Copy checklist' }).click();
    const checklist = await page.evaluate(() => navigator.clipboard.readText());
    const copy = checklist.replace(/\r\n/g, '\n');
    expect(copy).toMatch(/Client inputs\n(?:- [^\n]*\n)*- [^\n]*demo tablet/i);
    expect(copy).toMatch(/Builder tasks\n(?:- [^\n]*\n)*- [^\n]*kiosk reader/i);
    expect(copy).toMatch(/Exclusions\n(?:- [^\n]*\n)*- [^\n]*ventilation panel/i);
  });

  test('keeps a required export under builder work with its inline restriction', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/app');
    const text = 'Send the workshop registration export as TSV with no attendee phone numbers. No PDF copy.';
    await page.getByRole('textbox', { name: 'Paste your client’s message' }).fill(text);
    const { body } = await generate(page);
    expect(body.review.source.text).toBe(text);
    await page.getByRole('tab', { name: 'Checklist' }).click();
    await page.getByRole('button', { name: 'Copy checklist' }).click();
    const checklist = await page.evaluate(() => navigator.clipboard.readText());
    const copy = checklist.replace(/\r\n/g, '\n');
    expect(copy).toMatch(/Builder tasks\n(?:- [^\n]*\n)*- [^\n]*TSV with no attendee phone numbers/i);
    expect(copy).toMatch(/Exclusions\n(?:- [^\n]*\n)*- [^\n]*PDF/i);
  });

  test('copies all closed print scope locally without discovery questions', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/app');
    const clauses = ['Print 48 A4 station maps from the supplied SVG.', 'No version for mobile.', 'This is the whole job.'];
    const text = clauses.join(' ');
    await page.getByRole('textbox', { name: 'Paste your client’s message' }).fill(text);
    const { body } = await generate(page);
    expect(body.meta).toMatchObject({ provider: 'BriefReady', attempts: 0 });
    expect(body.review.records.map(record => record.evidence?.quote)).toEqual(clauses);
    await page.getByRole('tab', { name: 'Questions' }).click();
    await expect(page.getByText('No open questions for this request.')).toBeVisible();
    await page.getByRole('tab', { name: 'Checklist' }).click();
    await page.getByRole('button', { name: 'Copy checklist' }).click();
    const copy = await page.evaluate(() => navigator.clipboard.readText());
    for (const clause of clauses) expect(copy).toContain(clause);
  });

  test('checks a detached question within one review and keeps project scope in the export', async ({ page, context }) => {
    test.skip(!process.env.BRIEFREADY_VERIFY_CONTEXTUAL, 'Enable for a release configured for contextual intake.');
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/app');
    const work = 'Export the volunteer sign-in ledger as TSV with no phone numbers.';
    const aside = 'Unrelated to this request, how do sundials show midday?';
    const text = `${work}\n${aside}`;
    await page.getByRole('textbox', { name: 'Paste your client’s message' }).fill(text);
    const { body } = await generate(page);
    expect(body).toMatchObject({ outcome: 'reviewed', intake: { kind: 'mixed', excluded: [{ quote: aside }] }, meta: { attempts: 1 } });
    expect(body.review.source.text).toBe(text);
    await page.getByRole('tab', { name: 'Checklist' }).click();
    await page.getByRole('button', { name: 'Copy checklist' }).click();
    const copy = await page.evaluate(() => navigator.clipboard.readText());
    expect(copy).toContain(work);
    expect(copy).not.toContain('sundials');
  });

  test('checks an overlapping aside without a topic-change cue and copies only the project work', async ({ page, context, request }) => {
    test.skip(!process.env.BRIEFREADY_VERIFY_BROAD_RELEVANCE, 'Enable for the qualified mixed relevance release.');
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    const health = await request.get('/api/health');
    expect(await health.json()).toMatchObject({ intake: 'guarded', contextualIntake: true, broadRelevance: true });
    const work = 'Create an archive for the city rowing club. Include searchable race results.';
    const aside = 'Did club soda get its name from a club?';
    const original = `${work}\n${aside}`;
    await page.goto('/app');
    await page.getByRole('textbox', { name: 'Paste your client’s message' }).fill(original);
    const { body } = await generate(page);
    expect(body.review.source.text).toBe(original);
    expect(body).toMatchObject({ intake: { kind: 'mixed', excluded: [{ quote: aside, start: work.length + 1, end: original.length }] } });
    await page.getByRole('tab', { name: 'Checklist' }).click();
    await page.getByRole('button', { name: 'Copy checklist' }).click();
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toMatch(/searchable race results/i);
    expect(copied).not.toMatch(/club soda/i);
  });

  test('copies a requested capability with its inline restriction under builder work', async ({ page, context }) => {
    test.skip(!process.env.BRIEFREADY_VERIFY_QUALIFIED_GRANT, 'Enable for the qualified grant release.');
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/app');
    const grant = 'Give reception staff a check-in link without collecting personal phone numbers.';
    const text = `Create a reception check-in form. ${grant} No public attendee directory.`;
    await page.getByRole('textbox', { name: 'Paste your client’s message' }).fill(text);
    const { body } = await generate(page);
    expect(body.review.records.some(record => record.commitment === 'required' && record.statement.includes(grant))).toBeTruthy();
    await page.getByRole('tab', { name: 'Checklist' }).click();
    await page.getByRole('button', { name: 'Copy checklist' }).click();
    const copy = (await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, '\n');
    expect(copy).toMatch(/Builder tasks\n(?:- [^\n]*\n)*- Give reception staff a check-in link without collecting personal phone numbers/i);
    expect(copy).toMatch(/Exclusions\n(?:- [^\n]*\n)*- [^\n]*public attendee directory/i);
  });

  test('holds a standalone fact and keeps the same words when the client requests a title edit', async ({ page }) => {
    await page.goto('/app');
    const input = page.getByRole('textbox', { name: 'Paste your client’s message' });
    const fact = 'Who invented the saxophone?';
    await input.fill(fact);
    const pending = page.waitForResponse(response => new URL(response.url()).pathname === '/api/reviews' &&
      response.request().method() === 'POST');
    await page.getByRole('button', { name: 'Review request' }).click();
    expect(await (await pending).json()).toMatchObject({ outcome: 'held', intake: { reason: 'general_question' },
      source: { text: fact }, meta: { attempts: 0 } });
    await expect(page.getByRole('heading', { name: 'This looks like a general question.' })).toBeFocused();
    await page.getByRole('button', { name: 'Edit request', exact: true }).click();
    const task = `Please change “${fact}” to “Which family includes the saxophone?” in the quiz-page headline by Wednesday. Keep the rest of the page as it is.`;
    await input.fill(task);
    const { body } = await generate(page);
    expect(body.meta).toMatchObject({ attempts: 0 });
    expect(body.review.records.some(record => record.status === 'confirmed' && record.type === 'deliverable' &&
      record.evidence?.quote.includes(fact))).toBeTruthy();
  });
});
