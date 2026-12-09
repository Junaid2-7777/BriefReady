import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Page, Route } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { MAX_SOURCE_LENGTH } from '../src/core/model.ts';
import type { CheckedRecord, Review } from '../src/core/model.ts';

const reviewRoute = '**/api/reviews';
const opening = 'Please deliver a summary.';
const closing = 'Please supply a workshop schedule.';
const longDraft = [
  '📌 Public workshop notes',
  opening,
  ...Array.from({ length: 105 }, (_, index) =>
    `Workshop planning note ${index + 1}: music, refreshments, and seating are already arranged.`),
  closing,
].join('\n');

function reviewFor(text: string, revision: number): Review {
  const source = { id: `polish-${revision}`, text, revision, kind: 'request' as const };
  const inputs = [
    { id: 'summary', quote: opening, statement: 'Deliver a summary.' },
    { id: 'schedule', quote: closing, statement: 'Supply a workshop schedule.' },
  ];
  const records = inputs.flatMap(({ id, quote, statement }): CheckedRecord[] => {
    const start = text.indexOf(quote);
    if (start === -1) return [];
    const end = start + quote.length;
    const reason = 'The request directly describes this deliverable.';
    return [{
      id, type: 'deliverable', statement, status: 'confirmed', commitment: 'required',
      actor: null, quantity: null, phase: null, guard: null, field: id, reason, decision: null,
      evidence: { sourceId: source.id, start, end, clauseStart: start, clauseEnd: end, quote, reason },
    }];
  });
  return { source, records };
}

function fulfillReview(route: Route) {
  const { text, revision } = route.request().postDataJSON() as { text: string; revision: number };
  return route.fulfill({ json: { review: reviewFor(text, revision) } });
}

async function submit(page: Page, text = opening) {
  const input = page.getByRole('textbox', { name: 'Paste your client’s message' });
  await input.fill(text);
  await page.getByRole('button', { name: 'Review request' }).click();
  return input;
}

test('uses the dark theme and approved brand assets at narrow widths', async ({ page, request }) => {
  const [approvedLogo, approvedBadge, approvedMark, approvedFavicon, approvedAppleIcon] = await Promise.all([
    readFile(new URL('../branding/logos/briefready-reverse.svg', import.meta.url), 'utf8'),
    readFile(new URL('../branding/logos/briefready-app-icon.svg', import.meta.url), 'utf8'),
    readFile(new URL('../branding/logos/briefready-mark-reverse.svg', import.meta.url), 'utf8'),
    readFile(new URL('../branding/logos/briefready-favicon.ico', import.meta.url)),
    readFile(new URL('../branding/logos/briefready-app-icon-180.png', import.meta.url)),
  ]);
  await page.setViewportSize({ width: 320, height: 840 });
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/app');
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark');
  await expect(page.locator('html')).toHaveCSS('background-color', 'rgb(5, 7, 14)');
  const logo = page.getByRole('link', { name: 'BriefReady home', exact: true }).locator('img');
  await expect(logo).toBeVisible();
  await expect(logo).toHaveJSProperty('complete', true);
  const logoUrl = await logo.evaluate((element: HTMLImageElement) =>
    element.naturalWidth > 0 ? element.currentSrc : '');
  const badgeUrl = await page.locator('link[rel="icon"][type="image/svg+xml"]').evaluate(
    (element: HTMLLinkElement) => element.href,
  );
  const faviconUrl = await page.locator('link[rel="icon"][type="image/x-icon"]').evaluate(
    (element: HTMLLinkElement) => element.href,
  );
  const appleIconUrl = await page.locator('link[rel="apple-touch-icon"]').evaluate(
    (element: HTMLLinkElement) => element.href,
  );
  const markUrl = await page.locator('footer img').evaluate(
    (element: HTMLImageElement) => element.currentSrc || element.src,
  );
  async function assetBody(url: string) {
    if (url.startsWith('data:')) {
      const comma = url.indexOf(',');
      return url.slice(0, comma).includes(';base64')
        ? Buffer.from(url.slice(comma + 1), 'base64')
        : Buffer.from(decodeURIComponent(url.slice(comma + 1)), 'utf8');
    }
    expect(url).not.toBe('');
    const response = await request.get(url);
    expect(response.ok()).toBe(true);
    return response.body();
  }
  const [logoBody, badgeBody, markBody, faviconBody, appleIconBody] = await Promise.all(
    [logoUrl, badgeUrl, markUrl, faviconUrl, appleIconUrl].map(assetBody),
  );
  // Fingerprinted and inlined assets can differ in quoting or whitespace.
  const artwork = (svg: string) => [...svg.matchAll(/<(?:path|rect)\b[^>]*>/g)].map(([shape]) =>
    ['d', 'fill', 'transform', 'width', 'height', 'rx'].map((attribute) =>
      shape.match(new RegExp(`\\b${attribute}=(["'])(.*?)\\1`, 'u'))?.[2]),
  );
  expect(artwork(logoBody.toString('utf8'))).toEqual(artwork(approvedLogo));
  expect(artwork(badgeBody.toString('utf8'))).toEqual(artwork(approvedBadge));
  expect(artwork(markBody.toString('utf8'))).toEqual(artwork(approvedMark));
  expect(faviconBody.equals(approvedFavicon)).toBe(true);
  expect(appleIconBody.equals(approvedAppleIcon)).toBe(true);
  const fonts = await page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].filter(({ status }) => status === 'loaded').map(({ family }) => family);
  });
  expect(fonts).toEqual(expect.arrayContaining(['Mona Sans', 'Geist Mono']));

  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 840 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), { timeout: 4_000 }).toBe(0);
    await expect(page.getByRole('textbox', { name: 'Paste your client’s message' })).toBeVisible();
  }
  await page.setViewportSize({ width: 320, height: 840 });
  const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  expect(axe.violations).toEqual([]);
});

for (const width of [320, 1440]) {
  test(`keeps evidence controls within reach for a long request at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 840 });
    await page.route(reviewRoute, fulfillReview);
    await page.goto('/app');
    await submit(page, longDraft);
    const original = page.getByRole('region', { name: 'Original message' });
    const narrow = width === 320;
    if (narrow) await page.getByRole('button', { name: 'Original request', exact: true }).click();
    await expect(original).toHaveJSProperty('textContent', longDraft);
    expect(await original.evaluate((element) => (
      element.scrollHeight > element.clientHeight && ['auto', 'scroll'].includes(getComputedStyle(element).overflowY)
    ))).toBe(true);
    if (narrow) {
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
      expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()).violations).toEqual([]);
      await page.getByRole('button', { name: 'Review', exact: true }).click();
      await expect(page.getByRole('heading', { name: 'Scope review' })).toBeFocused();
    }

    for (const [statement, quote] of [
      ['Deliver a summary.', opening],
      ['Supply a workshop schedule.', closing],
    ]) {
      const card = page.getByRole('article', { name: statement, exact: true });
      const viewSource = card.getByRole('button', { name: 'View source', exact: true });
      await viewSource.focus();
      await page.keyboard.press('Enter');
      await expect(original.locator('mark')).toHaveText(quote);
      await expect(original.locator('mark')).toBeInViewport();
      const back = page.getByRole('button', { name: 'Back to record', exact: true });
      await expect(back).toBeInViewport();
      await back.focus();
      await page.keyboard.press('Enter');
      await expect(card.getByRole('heading', { name: statement })).toBeFocused();
    }
    if (narrow) await page.getByRole('button', { name: 'Original request', exact: true }).click();
    const lastEvidence = original.getByRole('button', { name: `Inspect evidence: ${closing}` });
    const showAll = page.getByRole('button', { name: 'Show all evidence' });
    await showAll.click();
    await lastEvidence.click();
    await showAll.click();
    await expect(lastEvidence).toBeFocused();
    await expect(lastEvidence).toBeInViewport();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), { timeout: 4_000 }).toBe(0);
    const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    expect(axe.violations).toEqual([]);
  });
}

test('keeps the logo and selected review tab legible in dark forced colors', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active', colorScheme: 'dark', reducedMotion: 'reduce' });
  await page.route(reviewRoute, fulfillReview);
  await page.goto('/app');
  await submit(page);
  const scope = page.getByRole('tab', { name: 'Scope', exact: true });
  const brief = page.getByRole('tab', { name: 'Brief', exact: true });
  for (const selector of ['.brand img', 'footer img']) {
    await expect.poll(() => page.locator(selector).evaluate((logo: HTMLImageElement) =>
      logo.complete && logo.naturalWidth > 0 && logo.currentSrc === logo.src)).toBe(true);
  }
  await expect(scope).toHaveCSS('text-decoration-line', 'underline');
  await expect(brief).toHaveCSS('text-decoration-line', 'none');
  await scope.focus();
  await page.keyboard.press('ArrowRight');
  await expect(brief).toBeFocused();
  await expect(brief).toHaveCSS('text-decoration-line', 'underline');
  await expect(scope).toHaveCSS('text-decoration-line', 'none');
});

test('cancel retains the draft and restores keyboard focus to the source field', async ({ page }) => {
  let release = () => {};
  const parked = new Promise<void>((resolve) => { release = resolve; });
  await page.route(reviewRoute, async (route) => {
    await parked;
    // The browser may close the canceled request before we can finish the fixture.
    await fulfillReview(route).catch(() => {});
  });
  try {
    await page.goto('/app');
    const input = await submit(page);
    await page.getByRole('button', { name: 'Cancel', exact: true }).focus();
    await page.keyboard.press('Enter');
    await expect(input).toHaveValue(opening);
    await expect(input).toBeFocused();
    await expect(page.getByRole('tablist')).toHaveCount(0);
  } finally {
    release();
  }
});

test('keeps the draft intact when a native paste would cut off scope', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/app');
  const input = page.getByRole('textbox', { name: 'Paste your client’s message' });
  await input.fill(opening);
  await input.press('End');
  await page.evaluate((value) => navigator.clipboard.writeText(value), 'a'.repeat(MAX_SOURCE_LENGTH) + '\n' + closing);
  const modifier = process.platform === 'darwin' ? 'Meta' : 'Control';
  await input.press(`${modifier}+V`);
  await expect(input).toHaveValue(opening);
  await expect(input).toHaveAccessibleDescription(/That paste is over the character limit/);

  await page.evaluate((value) => navigator.clipboard.writeText(value), opening + '\r\n' + closing);
  await input.press(`${modifier}+A`);
  await input.press(`${modifier}+V`);
  await expect(input).toHaveValue(opening + '\n' + closing);
  await expect(input).not.toHaveAccessibleDescription(/That paste is over the character limit/);
});

test('rejects a native drop that would cut off scope and accepts a short text drop', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Native text drop is dispatched through Chromium CDP.');
  await page.goto('/app');
  const input = page.getByRole('textbox', { name: 'Paste your client’s message' });
  await input.fill(opening);
  const box = await input.boundingBox();
  expect(box).not.toBeNull();
  const cdp = await page.context().newCDPSession(page);

  async function drop(value: string) {
    for (const type of ['dragEnter', 'dragOver', 'drop'] as const) {
      await cdp.send('Input.dispatchDragEvent', {
        type, x: Math.round(box!.x + box!.width / 2), y: Math.round(box!.y + box!.height / 2),
        data: { items: [{ mimeType: 'text/plain', data: value }], dragOperationsMask: 1 },
      });
    }
  }

  await drop('a'.repeat(MAX_SOURCE_LENGTH) + '\n' + closing);
  await expect(input).toHaveValue(opening);
  await expect(input).toHaveAccessibleDescription(/That dropped text is over the character limit/);
  await input.clear();
  await drop(closing);
  await expect(input).toHaveValue(closing);
  await expect(input).not.toHaveAccessibleDescription(/That dropped text is over the character limit/);
});

test('restores a working draft after switching between examples', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  let reviewRequests = 0;
  await page.route(reviewRoute, (route) => {
    reviewRequests += 1;
    return route.abort();
  });
  await page.goto('/app');
  const input = page.getByRole('textbox', { name: 'Paste your client’s message' });
  const restore = page.getByRole('button', { name: 'Restore previous draft' });
  await expect(restore).toHaveCount(0);
  await input.fill(longDraft);
  await page.getByRole('button', { name: 'Class booking' }).click();
  await expect(input).toHaveValue(/book a class online/);
  await page.getByRole('button', { name: 'Website refresh' }).click();
  await expect(input).toHaveValue('Build a modern website quickly.');
  await restore.focus();
  await page.keyboard.press('Enter');
  await expect(input).toHaveValue(longDraft);
  await expect(input).toBeFocused();
  await expect(restore).toHaveCount(0);

  await page.getByRole('button', { name: 'Class booking' }).click();
  await restore.scrollIntoViewIfNeeded();
  const restoreBox = await restore.boundingBox();
  const reviewBox = await page.getByRole('button', { name: 'Review request' }).boundingBox();
  expect(restoreBox).not.toBeNull();
  expect(reviewBox).not.toBeNull();
  expect(restoreBox!.y).toBeGreaterThan(reviewBox!.y + reviewBox!.height);
  const x = restoreBox!.x + restoreBox!.width / 2;
  const y = restoreBox!.y + restoreBox!.height / 2;
  await page.mouse.click(x, y);
  await page.mouse.click(x, y);
  await expect(input).toHaveValue(longDraft);
  expect(reviewRequests).toBe(0);
});

test('brings manual copy into view and returns focus to its trigger without relying on click focus', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.addInitScript(() => {
    Object.defineProperty(navigator.clipboard, 'writeText', { value: async () => { throw new Error('Denied'); } });
  });
  await page.route(reviewRoute, fulfillReview);
  await page.goto('/app');
  await submit(page);
  await page.getByRole('tab', { name: 'Brief' }).click();
  const button = page.getByRole('button', { name: 'Copy brief' });
  await button.evaluate((element: HTMLButtonElement) => element.click());
  const fallback = page.getByRole('textbox', { name: 'Project brief' });
  await expect(fallback).toBeFocused();
  await expect(fallback).toBeInViewport({ ratio: 0.95 });
  await page.getByRole('button', { name: 'Close manual copy' }).click();
  await expect(button).toBeFocused();
});

test('recovers when a stalled review never resolves', async ({ page }) => {
  await page.clock.install();
  await page.addInitScript(() => {
    const realFetch = window.fetch;
    window.fetch = (resource, options) => resource === '/api/reviews'
      ? new Promise<Response>(() => {})
      : realFetch(resource, options);
  });
  await page.goto('/app');
  const input = await submit(page);
  await expect(page.getByRole('button', { name: 'Cancel', exact: true })).toBeVisible();
  await page.clock.fastForward(60_000);
  await expect(page.getByRole('alert')).toContainText('The review took too long.');
  await expect(input).toHaveValue(opening);
  await expect(page.getByRole('button', { name: 'Retry review', exact: true })).toBeEnabled();
});

test('respects Retry-After on a gateway rate-limit page while preserving the draft', async ({ page }) => {
  await page.clock.install();
  let attempts = 0;
  await page.route(reviewRoute, async (route) => {
    if (++attempts === 1) {
      await route.fulfill({ status: 429, headers: { 'Retry-After': '130' },
        contentType: 'text/html', body: '<p>Rate limit</p>' });
      return;
    }
    await fulfillReview(route);
  });
  await page.goto('/app');
  const input = await submit(page);
  await expect(page.getByRole('alert')).toContainText('Reviews paused briefly');
  await expect(page.getByRole('button', { name: /^Retry in \d+s$/ })).toBeDisabled();
  await expect(input).toHaveValue(opening);
  expect(attempts).toBe(1);
  await page.clock.fastForward(121_000);
  await expect(page.getByRole('button', { name: /^Retry in \d+s$/ })).toBeDisabled();
  await input.press('Control+Enter');
  expect(attempts).toBe(1);
  await page.clock.fastForward(10_000);
  await page.getByRole('button', { name: 'Retry review', exact: true }).click();
  await expect(page.getByRole('article', { name: 'Deliver a summary.' })).toBeVisible();
  expect(attempts).toBe(2);
});

test('rejects an unreadable successful response without losing the draft or exposing copy controls', async ({ page }) => {
  let attempts = 0;
  const errors: Error[] = [];
  page.on('pageerror', (error) => errors.push(error));
  await page.route(reviewRoute, async (route) => {
    if (++attempts === 1) {
      const { text, revision } = route.request().postDataJSON() as { text: string; revision: number };
      await route.fulfill({ json: { review: { ...reviewFor(text, revision), records: null } } });
      return;
    }
    await fulfillReview(route);
  });
  await page.goto('/app');
  const input = await submit(page);
  await expect(page.getByRole('alert')).toContainText('The review service returned an unreadable result. Your request is ready to retry.');
  await expect(input).toHaveValue(opening);
  await expect(page.getByRole('tablist')).toHaveCount(0);
  await page.getByRole('button', { name: 'Retry review', exact: true }).click();
  await expect(page.getByRole('article', { name: 'Deliver a summary.' })).toBeVisible();
  expect(errors).toEqual([]);
  expect(attempts).toBe(2);
});
