import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { reviewIntake } from '../src/core/relevance.ts';
import { createApiHandler } from '../src/server/api.ts';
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

async function routeToApi(page: Page, api: ReturnType<typeof createApiHandler>) {
  const sent: string[] = [];
  await page.route('**/api/reviews', async route => {
    const body = route.request().postDataJSON();
    sent.push(body.text);
    const response = await api(new Request(route.request().url(), {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    }));
    await route.fulfill({ status: response.status, json: await response.json() });
  });
  return sent;
}

test('a wish, arithmetic and unreadable input give focused guidance without retrying or carrying over a prior export', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  const sent = await routeToApi(page, createApiHandler({ env: { BRIEFREADY_INTAKE: 'v2' } }));
  await page.goto('/app');
  const project = 'Change “Old” to “New” in the heading today.';
  await submit(page, project);
  await page.getByRole('tab', { name: 'Brief' }).click();
  await expect(button(page, 'Copy brief')).toBeVisible();
  await button(page, 'Original request').click();
  await button(page, 'Edit request').click();
  const cases = [
    ['I want a car', 'What work would you like someone to do?', /Shortlist three used cars/],
    ['What’s 2+2', 'This is a maths question.', /Standalone calculations are outside its scope/],
    ['asdf', 'We couldn’t read a request here.', /Check the pasted text/],
    ['What is the capital of France?', 'This looks like a general question.', /Write an FAQ/],
    ['Hello!', 'This looks like a greeting.', /Add the work/],
    ['Can you help me?', 'What work are you reviewing?', /what the client wants to achieve/],
  ] as const;
  for (const [text, title, guidance] of cases) {
    await submit(page, text);
    const heading = page.getByRole('heading', { name: title, exact: true });
    await expect(heading).toBeFocused();
    await expect(heading).toBeInViewport();
    await expect(heading).toHaveAccessibleDescription(guidance);
    await expect(textbox(page)).toHaveValue(text);
    await expect(button(page, 'Review request')).toBeDisabled();
    await expect(page.getByRole('alert')).toHaveCount(0);
    await expect(page.getByRole('tablist')).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Copy|Retry/i })).toHaveCount(0);
    await expect(page.getByText('Confirmed', { exact: true })).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    await button(page, 'Edit request').click();
    await expect(textbox(page)).toBeFocused();
    await textbox(page).press('Control+Enter');
    await expect(heading).toBeVisible();
  }
  await submit(page, project);
  await expect(page.locator('.held-review')).toHaveCount(0);
  await expect(page.getByRole('tablist')).toBeVisible();
  expect(sent).toEqual([project, ...cases.map(([text]) => text), project]);
});

test('a sparse project leads with a relevant question and copies only the current request’s question', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await routeToApi(page, createApiHandler({ env: { BRIEFREADY_INTAKE: 'v2' } }));
  await page.goto('/app');
  for (const [text, question] of [
    ['I need a dashboard.', 'What decisions should the dashboard help people make?'],
    ['Draw a floor plan.', 'What space should the floor plan cover, and how will it be used?'],
    ['We want a logo.', 'What should the logo represent?'],
  ]) {
    await submit(page, text);
    await expect(page.getByRole('heading', { name: question, exact: true })).toBeInViewport();
    await expect(page.getByText('Ask first')).toBeVisible();
    await page.getByText('Why this is open').click();
    await expect(page.locator('.first-question')).toContainText('Affects ' + text);
    await button(page, 'Copy question: ' + question).click();
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(question);
    await page.getByRole('tab', { name: 'Questions' }).click();
    await button(page, 'Copy all').click();
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe('1. ' + question);
    await button(page, 'Edit request').click();
  }
});

test('a quoted maths question stays in the project while separate advice stays out of the copied brief', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const quote = 'Design a quiz card with “What’s 2+2?” on the front.';
  const request = quote + '\n' + personal;
  const extracted: string[] = [];
  await routeToApi(page, createApiHandler({
    env: { ADAPTION_API_KEY: 'synthetic-test-key', BRIEFREADY_INTAKE: 'v2' },
    extract: async text => {
      extracted.push(text);
      const records = [candidate({ id: 'quiz', type: 'deliverable', quote, statement: quote })];
      return { model: 'synthetic', usage: null, candidates: { records } };
    },
  }));
  await page.goto('/app');
  await submit(page, request);
  await button(page, 'Show separate ask').click();
  expect(extracted.map(text => text.trim())).toEqual([quote]);
  await expect(page.getByRole('heading', { name: 'Outside the project' })).toBeVisible();
  await expect(page.locator('.source-paper mark')).toHaveText(personal);
  await expect(page.locator('.source-paper')).toHaveText(request);
  await button(page, 'Back to review').click();
  await page.getByRole('tab', { name: 'Brief' }).click();
  await button(page, 'Copy brief').click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain(quote);
  expect(await page.evaluate(() => navigator.clipboard.readText())).not.toContain(personal);
});

test('a response with no checkable work asks for details and only runs again after an edit', async ({ page }) => {
  const sent = await routeToApi(page, createApiHandler({
    env: { ADAPTION_API_KEY: 'synthetic-test-key', BRIEFREADY_INTAKE: 'v2' },
    extract: async () => ({ model: 'synthetic', usage: null, candidates: { records: [] } }),
  }));
  await page.goto('/app');
  const draft = 'Some ideas for next month.';
  await submit(page, draft);
  await expect(page.getByRole('alert')).toContainText('What should this project deliver?');
  await expect(page.getByRole('alert')).toContainText('goal, deliverable or constraint');
  await expect(button(page, 'Review request')).toBeDisabled();
  await expect(page.getByRole('button', { name: /Copy|Retry/i })).toHaveCount(0);
  await button(page, 'Edit request').click();
  await expect(textbox(page)).toBeFocused();
  await expect(textbox(page)).toHaveValue(draft);
  await textbox(page).press('Control+Enter');
  await submit(page, 'Design a logo.');
  await expect(page.getByRole('heading', { name: 'What should the logo represent?' })).toBeVisible();
  expect(sent).toEqual([draft, 'Design a logo.']);
});

test('a failed evidence check, malformed request, length limit and connection failure keep distinct recovery paths', async ({ page }) => {
  const responses = [422, 400, 413, 0];
  await page.route('**/api/reviews', route => {
    const status = responses.shift();
    if (status === 0) return route.abort('connectionfailed');
    if (status === 422) return route.fulfill({ status, json: { error: {
      code: 'verification_failed', message: 'Some model suggestions could not be matched to the request.', retryable: true,
    } } });
    return route.fulfill({ status, contentType: 'text/html', body: '<p>Gateway error</p>' });
  });
  await page.goto('/app');
  const alert = page.getByRole('alert');
  await submit(page, job);
  await expect(alert).toContainText('We couldn’t verify the proposed scope');
  await expect(alert).toContainText('could not be matched');
  await expect(textbox(page)).toHaveValue(job);
  await button(page, 'Retry review').click();
  await expect(alert).toContainText('Check the request text');
  await expect(alert).toContainText('incomplete or unreadable');
  await expect(button(page, 'Retry review')).toHaveCount(0);
  await expect(button(page, 'Review request')).toBeDisabled();
  await button(page, 'Back to request').click();
  await expect(textbox(page)).toBeFocused();
  await textbox(page).press('Control+Enter');
  await expect(alert).toContainText('Check the request text');
  await submit(page, mixed);
  await expect(alert).toContainText('The request is too long');
  await expect(alert).toContainText('12,000 characters');
  await expect(textbox(page)).toHaveValue(mixed);
  await expect(button(page, 'Review request')).toBeDisabled();
  await submit(page, job);
  await expect(alert).toContainText('Review interrupted');
  await expect(alert).toContainText('The connection was interrupted');
  await expect(button(page, 'Retry review')).toBeEnabled();
  await expect(page.getByRole('tablist')).toHaveCount(0);
  expect(responses).toEqual([]);
});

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
