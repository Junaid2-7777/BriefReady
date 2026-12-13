import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { reviewIntake } from '../src/core/relevance.ts';
import { candidate, sourceOf } from '../tests/fixtures/candidates.ts';

// Rehearsal inputs use the real relevance policy with controlled extractor output.
const personal = 'Should I buy a car for my commute?';
const job = 'Build a booking site for our dealership.';
const separate = 'Separately, when can I collect my own car on Tuesday?';
const mixed = '🎟️ Dealership\n' + job + '\nNo payments at launch.\n' + separate;
const textbox = (page: Page) => page.getByRole('textbox', { name: 'Paste your client’s message' });
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

function outcome(text: string, revision: number) {
  const source = sourceOf(text, revision);
  if (text === personal) return reviewIntake(source, { records: [] }, [
    { role: 'unrelated_ask', quote: personal, context: null },
  ]);
  const records = [candidate({ id: 'task', quote: job, statement: job, type: 'deliverable' })];
  if (text === job) return reviewIntake(source, { records }, [{ role: 'project_ask', quote: job, context: null }]);
  records.push(candidate({ id: 'limit', quote: 'No payments at launch.', statement: 'No payments at launch.', type: 'exclusion', commitment: 'excluded' }));
  return reviewIntake(source, { records }, [
    { role: 'project_ask', quote: job, context: null }, { role: 'unrelated_ask', quote: separate, context: null },
  ]);
}

async function submit(page: Page, text: string) {
  await textbox(page).fill(text);
  await button(page, 'Review request').click();
}

test('held → editable mixed review → fresh repeat after reload, including source return and actual clipboard at 320px', async ({ page, context }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const calls: string[] = [];
  await page.route('**/api/reviews', route => {
    const { text, revision, intake } = route.request().postDataJSON();
    expect(intake).toBe('v1');
    calls.push(text);
    return route.fulfill({ json: outcome(text, revision) });
  });
  await page.goto('/app');
  await submit(page, personal);
  const title = page.getByRole('heading', { name: 'This looks like a separate question.' });
  await expect(title).toBeFocused();
  await expect(textbox(page)).toHaveValue(personal);
  await expect(button(page, 'Review request')).toBeDisabled();
  await expect(page.getByRole('tablist')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Copy/i })).toHaveCount(0);
  await expect(page.getByRole('alert')).toHaveCount(0);
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([]);
  await button(page, 'Edit request').click();
  await expect(textbox(page)).toBeFocused();
  await textbox(page).press('Control+Enter');
  await expect(textbox(page)).toHaveValue(personal);
  await submit(page, mixed);
  const inspect = button(page, 'Show separate ask');
  await expect(inspect).toBeVisible();
  await expect(title).toHaveCount(0);
  await expect(page.getByRole('tablist')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([]);
  await inspect.press('Enter');
  await expect(page.locator('.source-paper mark')).toHaveText(separate);
  await expect(page.locator('.source-paper')).toHaveText(mixed);
  await button(page, 'Back to review').press('Enter');
  await expect(inspect).toBeFocused();
  for (const view of ['Brief', 'Checklist', 'Questions']) {
    await page.getByRole('tab', { name: view }).click();
    const copy = button(page, view === 'Questions' ? 'Copy all' : 'Copy ' + view.toLowerCase());
    await copy.click();
    const expected = view === 'Questions' ? /^1\. / : view === 'Checklist' ? /^Builder checklist/ : /^Project brief/;
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toMatch(expected);
    const pasted = await page.evaluate(() => navigator.clipboard.readText());
    expect(pasted).not.toMatch(/collect|Tuesday|commute/);
    if (view !== 'Questions') {
      expect(pasted).toContain(job);
      expect(pasted).toContain('No payments at launch.');
    }
  }
  await page.getByRole('button', { name: /^Copy question:/ }).first().click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toMatch(/^What is the target launch date\?$/);
  await page.reload();
  await expect(textbox(page)).toBeEmpty();
  await expect(inspect).toHaveCount(0);
  await expect(page.getByRole('tablist')).toHaveCount(0);
  expect(calls).toEqual([personal, mixed]);
  await submit(page, mixed);
  await expect(inspect).toBeVisible();
  await button(page, 'Original request').click();
  await button(page, 'Edit request').click();
  await submit(page, job);
  await expect(page.getByRole('article', { name: job })).toBeVisible();
  await expect(inspect).toHaveCount(0);
  expect(calls).toEqual([personal, mixed, mixed, job]);
});

test('a delayed held result and a failed old clipboard write cannot change the new request', async ({ page }) => {
  await page.addInitScript(({ held }) => {
    const original = window.fetch;
    window.fetch = (input, init) => {
      if (input !== '/api/reviews' || !init?.body) return original(input, init);
      const { text } = JSON.parse(String(init.body));
      if (text !== held.source.text) return original(input, init);
      return new Promise(resolve => {
        window.addEventListener('release-hold', () => resolve(Response.json(held)), { once: true });
      });
    };
    Object.defineProperty(navigator.clipboard, 'writeText', { value: () => new Promise((_resolve, reject) =>
      window.addEventListener('release-copy', () => reject(new Error('denied')), { once: true })) });
  }, { held: { ...outcome(personal, 2), source: sourceOf(personal, 2) } });
  await page.route('**/api/reviews', route => {
    const { text, revision } = route.request().postDataJSON();
    return route.fulfill({ json: outcome(text, revision) });
  });
  await page.goto('/app');
  await submit(page, personal);
  await expect(button(page, 'Cancel')).toBeVisible();
  await submit(page, mixed);
  await expect(button(page, 'Show separate ask')).toBeVisible();
  await page.evaluate(() => window.dispatchEvent(new Event('release-hold')));
  await page.getByRole('tab', { name: 'Brief' }).click();
  await button(page, 'Copy brief').click();
  await button(page, 'Edit request').click();
  await submit(page, job);
  await expect(page.getByRole('article', { name: job })).toBeVisible();
  await page.evaluate(() => window.dispatchEvent(new Event('release-copy')));
  await expect(page.getByRole('region', { name: 'Manual copy' })).toHaveCount(0);
  await expect(button(page, 'Show separate ask')).toHaveCount(0);
  await expect(page.locator('.source-paper')).toHaveText(job);
});

test('a damaged hold is a retryable error and a subsequent successful hold clears old copy controls', async ({ page }) => {
  let heldAttempts = 0;
  await page.route('**/api/reviews', route => {
    const { text, revision } = route.request().postDataJSON();
    const result = outcome(text, revision);
    if (result.outcome === 'held' && ++heldAttempts === 1) result.intake.evidence[0].start++;
    return route.fulfill({ json: result });
  });
  await page.goto('/app');
  await submit(page, job);
  await page.getByRole('tab', { name: 'Brief' }).click();
  await expect(button(page, 'Copy brief')).toBeVisible();
  await button(page, 'Edit request').click();
  await submit(page, personal);
  await expect(page.getByRole('alert')).toContainText('unreadable result');
  await expect(textbox(page)).toHaveValue(personal);
  await expect(button(page, 'Copy brief')).toHaveCount(0);
  await button(page, 'Retry review').click();
  await expect(page.getByRole('heading', { name: 'This looks like a separate question.' })).toBeFocused();
  await expect(button(page, 'Retry review')).toHaveCount(0);
  await expect(page.getByRole('tablist')).toHaveCount(0);
  expect(heldAttempts).toBe(2);
});

test('unsaved scope wording survives keyboard tabs, a second edit and Edit request on a narrow screen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.route('**/api/reviews', route => {
    const { text, revision } = route.request().postDataJSON();
    return route.fulfill({ json: outcome(text, revision) });
  });
  await page.goto('/app');
  await submit(page, mixed);
  await button(page, 'Edit ' + job).click();
  const working = page.getByRole('textbox', { name: 'Working wording' });
  const change = 'Build a booking site and an app for our dealership.';
  await working.fill(change);
  await page.getByRole('tab', { name: 'Scope' }).press('ArrowRight');
  await expect(working).toBeFocused();
  await expect(page.getByText('Save or cancel this edit to continue.')).toBeVisible();
  await expect(button(page, 'Copy brief')).toHaveCount(0);
  await button(page, 'Edit No payments at launch.').click();
  await expect(working).toHaveValue(change);
  await button(page, 'Original request').click();
  await button(page, 'Edit request').click();
  await expect(working).toBeFocused();
  await expect(working).toHaveValue(change);
  await button(page, 'Save edit').click();
  await button(page, 'Original request').click();
  await expect(button(page, 'Edit request')).toHaveAccessibleDescription(/clears your changes/);
  await button(page, 'Review').click();
  await page.getByRole('tab', { name: 'Checklist' }).click();
  await expect(page.getByRole('tabpanel')).not.toContainText('and an app');
  await page.getByRole('tab', { name: 'Scope' }).click();
  await button(page, 'Restore wording').click();
  await button(page, 'Original request').click();
  await button(page, 'Edit request').click();
  await expect(textbox(page)).toHaveValue(mixed);
});

test('explicit reset forgets sample recovery and the previous job through Benchmarks and Back', async ({ page }) => {
  await page.route('**/api/reviews', route => {
    const { text, revision } = route.request().postDataJSON();
    return route.fulfill({ json: outcome(text, revision) });
  });
  await page.goto('/app');
  await textbox(page).fill(personal);
  await button(page, 'Class booking').click();
  await expect(button(page, 'Restore previous draft')).toBeVisible();
  page.once('dialog', dialog => dialog.dismiss());
  await button(page, 'Start new request').click();
  await expect(button(page, 'Restore previous draft')).toBeVisible();
  page.once('dialog', dialog => dialog.accept());
  await button(page, 'Start new request').click();
  await expect(textbox(page)).toBeEmpty();
  await expect(textbox(page)).toBeFocused();
  await expect(button(page, 'Restore previous draft')).toHaveCount(0);
  await submit(page, job);
  await expect(page.getByRole('article', { name: job })).toBeVisible();
  await page.getByRole('link', { name: 'Benchmarks', exact: true }).click();
  await expect(page).toHaveURL(/\/benchmarks$/);
  await page.goBack();
  await expect(page.locator('.source-paper')).toHaveText(job);
  await button(page, 'Edit request').click();
  await expect(textbox(page)).toHaveValue(job);
  await expect(button(page, 'Restore previous draft')).toHaveCount(0);
});

test('reload during a pending review does not automatically send the request again', async ({ page }) => {
  const sent: string[] = [];
  await page.route('**/api/reviews', async route => {
    const { text, revision } = route.request().postDataJSON();
    sent.push(text);
    if (text === personal) {
      await page.waitForEvent('domcontentloaded');
      await route.abort().catch(() => {});
      return;
    }
    await route.fulfill({ json: outcome(text, revision) });
  });
  await page.goto('/app');
  await submit(page, personal);
  await expect.poll(() => sent.length).toBe(1);
  await expect(button(page, 'Cancel')).toBeVisible();
  await page.reload();
  await expect(textbox(page)).toBeEmpty();
  await expect(page.getByRole('tablist')).toHaveCount(0);
  await submit(page, job);
  await expect(page.getByRole('article', { name: job })).toBeVisible();
  expect(sent).toEqual([personal, job]);
});
