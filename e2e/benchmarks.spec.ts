import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const humanPath = '/benchmarks';
const agentPath = '/benchmarks/agent.json';
const benchmarkArchive = '../benchmarks/';
const modelStudy = `${benchmarkArchive}runs/2026-12-08-adaption/`;

function readFixture(path: string): string {
  return readFileSync(new URL(path, import.meta.url), 'utf8').replace(/\r\n/g, '\n').trimEnd();
}

function readJsonFixture(path: string): unknown {
  return JSON.parse(readFixture(path));
}

test('the landing page links to the human benchmark report', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/');
  await expect(page.getByRole('status', { name: 'Loading BriefReady' })).toBeHidden();
  const benchmarks = page.getByRole('link', { name: 'Benchmarks', exact: true }).first();
  await expect(benchmarks).toHaveAttribute('href', humanPath);
  await expect(page.locator(`a[href*="${agentPath}"]`)).toHaveCount(0);
  await benchmarks.click();
  await expect(page).toHaveURL(/\/benchmarks\/?$/u);
  await expect(page.getByRole('heading', { level: 1, name: 'BriefReady benchmarks' })).toBeVisible();
});

test('the review app opens benchmarks in the same tab and Back restores its draft', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/app');
  const request = page.getByRole('textbox', { name: 'Paste your client’s message' });
  const draft = 'Our theatre needs a website.';
  await request.fill(draft);
  const benchmarks = page.getByRole('link', { name: 'Benchmarks', exact: true });
  await expect(benchmarks).toHaveAttribute('href', humanPath);
  await expect(benchmarks).toHaveAccessibleDescription('');
  await expect(benchmarks.locator('svg')).toHaveCount(0);
  await expect(page.locator(`a[href*="${agentPath}"]`)).toHaveCount(0);
  await benchmarks.click();
  await expect(page).toHaveURL(/\/benchmarks\/?$/u);
  await expect(page.getByRole('heading', { level: 1, name: 'BriefReady benchmarks' })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/\/app\/?$/u);
  await expect(request).toHaveValue(draft);
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
});

test('comparison charts switch metrics and fit a 320px viewport', async ({ page }) => {
  const errors: Error[] = [];
  page.on('pageerror', (error) => errors.push(error));
  await page.setViewportSize({ width: 320, height: 800 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(humanPath);

  const comparison = page.getByRole('region', { name: 'Model comparison' });
  const controls = comparison.getByRole('group', { name: 'Compare by metric' });
  await expect(comparison.getByText(/81\s*\/\s*81/u).first()).toBeVisible();
  await expect(comparison.getByText(/56\s*\/\s*81/u).first()).toBeVisible();

  const firstQuestions = controls.getByRole('button', { name: 'First questions' });
  await firstQuestions.click();
  await expect(firstQuestions).toHaveAttribute('aria-pressed', 'true');
  await expect(comparison.getByText(/9\s*\/\s*13/u).first()).toBeVisible();
  await controls.getByRole('button', { name: 'Reviews completed' }).click();
  await expect(comparison.getByText(/31\s*\/\s*34/u).first()).toBeVisible();
  await controls.getByRole('button', { name: 'Tail latency' }).click();
  await expect(comparison.getByText('16.30 s', { exact: true })).toBeVisible();

  await expect(page.getByRole('link', { name: 'Open agent benchmark JSON' })).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  const accessibility = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  expect(accessibility.violations).toEqual([]);
  expect(errors).toEqual([]);
});

test('the human report links to the complete agent benchmark archive', async ({ page, request }) => {
  await page.goto(humanPath);
  const archiveLink = page.getByRole('link', { name: 'Open agent benchmark JSON' });
  await expect(archiveLink).toHaveAttribute('href', agentPath);

  const response = await request.get(new URL((await archiveLink.getAttribute('href'))!, page.url()).href);
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toMatch(/^application\/json\b/iu);
  expect(response.headers()['x-robots-tag']).toMatch(/\bnoindex\b/iu);
  const archive = await response.json();

  expect(archive.schemaVersion).toBe(1);
  expect(archive.catalog).toEqual(readJsonFixture(`${benchmarkArchive}catalog.json`));
  for (const [section, name] of Object.entries({
    fixtures: 'FIXTURES.md',
    history: 'HISTORY.md',
    metrics: 'METRICS.md',
    improvements: 'IMPROVEMENTS.md',
    reproduction: 'REPRODUCE.md',
  })) {
    const document = archive.documents[section];
    expect(document.source).toBe(`benchmarks/${name}`);
    expect(document.markdown.replace(/\r\n/g, '\n').trimEnd()).toBe(readFixture(`${benchmarkArchive}${name}`));
  }

  const { summary, caseOutcomes, scoringKeys } = archive.studies.trainedExtractor;
  expect(summary).toEqual(readJsonFixture(`${modelStudy}summary.json`));
  expect(caseOutcomes).toEqual(readJsonFixture(`${modelStudy}cases.json`));
  expect(scoringKeys).toEqual(readJsonFixture(`${modelStudy}scoring-keys.json`));
  expect(archive.studies.websitePurposeRelease).toEqual(readJsonFixture(`${benchmarkArchive}runs/2026-12-08-release/website-purpose.json`));
  for (const [section, name] of Object.entries({
    injectedFaults: 'mutations.json',
    sealedScoreReceipt: 'sealed-round2-receipt.json',
  })) {
    const source = `docs/08-release/evidence/${name}`;
    expect(archive.historicalEvidence[section]).toEqual({ source, data: readJsonFixture(`../${source}`) });
  }
  const publicRunsPath = 'docs/08-release/evidence/public-runs.json';
  const publicRuns = JSON.parse(readFixture(`../${publicRunsPath}`), (key, value: unknown) => key === 'outputRef' ? undefined : value);
  expect(archive.historicalEvidence.publicRuns).toEqual({ source: publicRunsPath, data: publicRuns });
});
