import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import type { Review } from '../src/core/model.ts';

const firstText = 'Please build up to 12 pages.';
const secondText = 'Please update the archive heading.';

function reviewFor(text: string, revision: number): Review {
  const first = text === firstText;
  return {
    source: { id: `request-${revision}`, text, revision, kind: 'request' },
    records: [{ id: 'scope', type: 'deliverable', status: 'confirmed', commitment: 'required',
      statement: first ? 'Build up to 12 pages.' : 'Update the archive heading.',
      actor: null, quantity: first ? '12' : null, phase: null, guard: null, field: 'scope',
      reason: 'Explicit project work.', decision: null,
      evidence: { sourceId: `request-${revision}`, start: 7, end: text.length, clauseStart: 0,
        clauseEnd: text.length, quote: text.slice(7), reason: 'The enclosing sentence requests this work.' },
    }, ...(first ? [{ id: 'date', type: 'date', status: 'missing', commitment: 'missing',
      statement: 'Delivery deadline', actor: null, quantity: null, phase: null, guard: null, field: 'date.delivery',
      reason: 'A deadline affects scheduling.', evidence: null,
      decision: { question: 'When should the pages be delivered?', affects: ['scope'], alternatives: [], excludedAlternatives: [] },
    } as const] : [])],
  } as Review;
}

async function submit(page: Page, input: string) {
  await page.getByRole('textbox', { name: 'Paste your client’s message' }).fill(input);
  await page.getByRole('button', { name: 'Review request' }).click();
}

async function clipboard(page: Page, expected: RegExp | string) {
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText()), { timeout: 4_000 }).toMatch(expected);
  return page.evaluate(() => navigator.clipboard.readText());
}

test.beforeEach(async ({ context }) => { await context.grantPermissions(['clipboard-read', 'clipboard-write']); });

test('320px review starts with results and supports evidence, edits, and all four copy actions', async ({ page }) => {
  await page.route('**/api/reviews', async (route) => {
    const { text, revision } = route.request().postDataJSON();
    await route.fulfill({ json: { review: reviewFor(text, revision) } });
  });
  await page.setViewportSize({ width: 320, height: 790 });
  await page.goto('/app');
  await expect(page.getByRole('button', { name: 'Review request' })).toBeDisabled();
  await page.getByRole('button', { name: 'Class booking' }).click();
  await expect(page.getByRole('textbox', { name: 'Paste your client’s message' })).toHaveValue(/Each class has 12 places/);
  await submit(page, firstText);
  const reviewHeading = page.getByRole('heading', { name: 'Scope review' });
  await expect(reviewHeading).toBeFocused();
  await expect(page.getByRole('heading', { name: 'When should the pages be delivered?' })).toBeInViewport();
  const sourceSwitch = page.getByRole('button', { name: 'Original request', exact: true });
  const reviewSwitch = page.getByRole('button', { name: 'Review', exact: true });
  const original = page.getByRole('region', { name: 'Original message' });
  const tabs = page.getByRole('tablist', { name: 'Review views' });
  await expect(reviewSwitch).toHaveAttribute('aria-pressed', 'true');
  await expect(sourceSwitch).toHaveAttribute('aria-pressed', 'false');
  await expect(original).toBeHidden();
  await expect(tabs).toBeInViewport();
  const viewTabs = await tabs.getByRole('tab').all();
  for (const control of [sourceSwitch, reviewSwitch, ...viewTabs]) {
    expect((await control.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  }

  await sourceSwitch.click();
  await expect(sourceSwitch).toHaveAttribute('aria-pressed', 'true');
  await expect(tabs).toBeHidden();
  await expect(original).toHaveJSProperty('textContent', firstText);
  const article = page.getByRole('article', { name: 'Build up to 12 pages.' });
  await page.getByRole('button', { name: 'Inspect evidence: build up to 12 pages.' }).click();
  await expect(page.locator('mark')).toHaveText('build up to 12 pages.');
  await page.getByRole('button', { name: 'Show all evidence' }).click();
  await expect(page.getByRole('button', { name: 'Inspect evidence: build up to 12 pages.' })).toBeFocused();
  await reviewSwitch.click();
  await article.getByRole('button', { name: 'View source' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('mark')).toHaveText('build up to 12 pages.');
  await expect(original).toHaveJSProperty('textContent', firstText);
  await expect(page.getByRole('heading', { name: 'Client request' })).toBeFocused();
  await page.getByRole('button', { name: 'Back to record' }).focus();
  await page.keyboard.press('Enter');
  await expect(article.getByRole('heading', { name: 'Build up to 12 pages.' })).toBeFocused();
  await expect(reviewSwitch).toHaveAttribute('aria-pressed', 'true');
  await expect(original).toBeHidden();
  await article.getByRole('button', { name: 'Edit Build up to 12 pages.' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('textbox', { name: 'Working wording' })).toBeFocused();
  await page.getByRole('textbox', { name: 'Working wording' }).fill('Build up to 20 pages.');
  await page.getByRole('button', { name: 'Save edit' }).focus();
  await page.keyboard.press('Enter');
  const editedArticle = page.getByRole('article', { name: 'Build up to 20 pages.' });
  await expect(editedArticle.getByRole('heading')).toBeFocused();
  await editedArticle.getByText('Original review wording').click();
  await expect(editedArticle.getByText('Build up to 12 pages.', { exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'Scope' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: 'Brief' })).toBeFocused();
  await page.getByRole('button', { name: 'Copy brief' }).click();
  const brief = await clipboard(page, /User notes\s+- Build up to 20 pages\./);
  expect(brief).not.toContain('12 pages');

  // The sticky tabs should reveal a new view's title and copy action from deep in Scope.
  await page.setViewportSize({ width: 320, height: 420 });
  await page.getByRole('tab', { name: 'Scope' }).click();
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(tabs).toBeInViewport({ ratio: 1 });
  const checklistTab = page.getByRole('tab', { name: 'Checklist' });
  await checklistTab.click();
  const checklistHeading = page.getByRole('heading', { name: 'Builder checklist' });
  const copyChecklist = page.getByRole('button', { name: 'Copy checklist' });
  await expect(copyChecklist).toBeInViewport({ ratio: 1 });
  await expect.poll(async () => {
    const [headingBox, tabBox] = await Promise.all([checklistHeading.boundingBox(), tabs.boundingBox()]);
    return headingBox && tabBox ? headingBox.y - (tabBox.y + tabBox.height) : -1;
  }).toBeGreaterThanOrEqual(0);
  await page.setViewportSize({ width: 320, height: 790 });
  await sourceSwitch.click();
  await expect(original).toHaveJSProperty('textContent', firstText);
  await reviewSwitch.click();
  await expect(checklistTab).toHaveAttribute('aria-selected', 'true');
  await copyChecklist.click();
  const checklist = await clipboard(page, /Builder tasks\s+- Build pages\./);
  expect(checklist).toContain('To be confirmed');
  expect(checklist).not.toMatch(/(?:12|20) pages/);
  await page.getByRole('tab', { name: 'Questions' }).click();
  await page.getByRole('button', { name: 'Copy all' }).click();
  await clipboard(page, /1\. What quantity should the brief specify.*\s+2\. When should the pages be delivered\?/);
  await page.getByRole('button', { name: 'Copy question: When should the pages be delivered?' }).click();
  expect(await clipboard(page, /^When should the pages be delivered\?$/)).toBe('When should the pages be delivered?');
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([]);
  await page.getByRole('tab', { name: 'Scope' }).click();
  await editedArticle.getByRole('button', { name: 'Restore wording' }).click();
  await expect(article.getByRole('heading', { name: 'Build up to 12 pages.' })).toBeFocused();
  await article.getByRole('button', { name: 'Edit Build up to 12 pages.' }).click();
  await page.getByRole('checkbox', { name: 'Mark scope to be confirmed' }).check();
  await page.getByRole('button', { name: 'Save edit' }).click();
  await page.getByRole('tab', { name: 'Checklist' }).click();
  await expect(page.getByRole('heading', { name: 'Builder tasks' })).toHaveCount(0);
  await page.getByRole('tab', { name: 'Scope' }).click();
  await page.getByRole('button', { name: 'Edit Delivery deadline' }).click();
  await page.getByRole('textbox', { name: 'Working wording' }).fill('Deliver on Friday.');
  await page.getByRole('button', { name: 'Save edit' }).click();
  const missingDate = page.getByRole('article', { name: 'Deliver on Friday.' });
  await expect(missingDate.getByText('Missing', { exact: false })).toBeVisible();
  await expect(missingDate.getByText('User edit · Scope to be confirmed')).toBeVisible();
  await expect(missingDate.getByRole('button', { name: 'View source' })).toHaveCount(0);
  await sourceSwitch.click();
  await page.getByRole('button', { name: 'Edit request', exact: true }).click();
  const draft = page.getByRole('textbox', { name: 'Paste your client’s message' });
  await expect(draft).toHaveValue(firstText);
  await expect(draft).toBeFocused();
  await expect(tabs).toHaveCount(0);
});

test('interrupted review retains text; retry and denied clipboard recover', async ({ page }) => {
  let attempt = 0;
  await page.addInitScript(() => {
    Object.defineProperty(navigator.clipboard, 'writeText', { value: () => Promise.reject(new Error('Controlled permission denial')) });
  });
  await page.route('**/api/reviews', async (route) => {
    const { text, revision } = route.request().postDataJSON();
    if (++attempt === 1) {
      await route.fulfill({ status: 504, json: { error: { code: 'TIMEOUT', message: 'The review took too long. Try again.', retryable: true } } });
      return;
    }
    await route.fulfill({ json: { review: reviewFor(text, revision) } });
  });
  await page.goto('/app');
  await submit(page, firstText);
  await expect(page.getByRole('alert')).toContainText('The review took too long.');
  await expect(page.getByRole('textbox', { name: 'Paste your client’s message' })).toHaveValue(firstText);
  await expect(page.getByRole('tablist')).toHaveCount(0);
  await page.getByRole('button', { name: 'Retry review' }).click();
  await expect(page.getByText('Review ready', { exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'Checklist' }).click();
  const copy = page.getByRole('button', { name: 'Copy checklist' });
  await copy.click();
  const fallback = page.getByRole('textbox', { name: 'Builder checklist' });
  await expect(fallback).toBeFocused();
  await expect(fallback).toHaveValue(/Build up to 12 pages\./);
  await page.getByRole('button', { name: 'Close manual copy' }).click();
  await expect(copy).toBeFocused();
});

test('saving and restoring scope invalidate obsolete manual copies and pending copy feedback', async ({ page }) => {
  await page.addInitScript(() => {
    let writes = 0;
    Object.defineProperty(navigator.clipboard, 'writeText', { value: async () => {
      if (++writes === 2) {
        await new Promise<void>((resolve) => window.addEventListener('finish-copy', () => resolve(), { once: true }));
      }
      throw new Error('Clipboard permission denied');
    } });
  });
  await page.route('**/api/reviews', async (route) => {
    const { text, revision } = route.request().postDataJSON();
    await route.fulfill({ json: { review: reviewFor(text, revision) } });
  });
  await page.goto('/app');
  await submit(page, firstText);
  const scope = page.getByRole('tab', { name: 'Scope' });
  const brief = page.getByRole('tab', { name: 'Brief' });
  const copy = page.getByRole('button', { name: 'Copy brief' });
  const manual = page.getByRole('region', { name: 'Manual copy' });
  await brief.click();
  await copy.click();
  await expect(manual.getByRole('textbox')).toHaveValue(/Build up to 12 pages/);
  await scope.click();
  await page.getByRole('button', { name: 'Edit Build up to 12 pages.' }).click();
  await page.getByRole('textbox', { name: 'Working wording' }).fill('Build up to 20 pages.');
  await page.getByRole('button', { name: 'Save edit' }).click();
  await expect(manual).toHaveCount(0, { timeout: 4_000 });
  await brief.click();
  await copy.click(); // This write is still waiting for the browser's permission decision.
  await scope.click();
  await page.getByRole('button', { name: 'Restore wording' }).click();
  await page.evaluate(() => window.dispatchEvent(new Event('finish-copy')));
  await expect(manual).toHaveCount(0);
  await brief.click();
  await copy.click();
  await expect(manual.getByRole('textbox')).toHaveValue(/Build up to 12 pages/);
  await expect(manual.getByRole('textbox')).not.toHaveValue(/20 pages/);
});

test('a superseded response cannot overwrite a newer request or its clipboard', async ({ page }) => {
  await page.addInitScript(({ first, second, reviewA, reviewB }) => {
    const actualFetch = window.fetch;
    window.fetch = (input, init) => {
      if (input !== '/api/reviews') return actualFetch(input, init);
      const { text, revision } = JSON.parse(String(init?.body));
      const isFirst = text === first;
      if (isFirst || text === second) {
        const review = isFirst ? reviewA : reviewB;
        const id = `request-${revision}`;
        review.source = { ...review.source, id, revision };
        review.records.forEach((record) => { if (record.evidence) record.evidence.sourceId = id; });
        return new Promise((resolve) => setTimeout(() => resolve(Response.json({ review })), isFirst ? 850 : 50));
      }
      return actualFetch(input, init);
    };
  }, { first: firstText, second: secondText, reviewA: reviewFor(firstText, 0), reviewB: reviewFor(secondText, 0) });
  await page.goto('/app');
  await submit(page, firstText);
  await expect(page.getByText('Reading the request and checking its evidence…')).toBeVisible();
  await submit(page, secondText);
  await expect(page.getByText('Update the archive heading.', { exact: true })).toBeVisible();
  await page.waitForTimeout(900); // Let the controlled, abort-ignoring response arrive.
  await expect(page.getByText('Build up to 12 pages.', { exact: true })).toHaveCount(0);
  await page.getByRole('tab', { name: 'Checklist' }).click();
  await page.getByRole('button', { name: 'Copy checklist' }).click();
  expect(await clipboard(page, /Update the archive heading/)).not.toContain('12 pages');
  await page.reload();
  await expect(page.getByRole('textbox', { name: 'Paste your client’s message' })).toBeEmpty();
});
