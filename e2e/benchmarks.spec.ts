import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { rankBenchmarkRows } from '../src/benchmarks/rank.ts';

const humanPath = '/benchmarks';
const agentPath = '/benchmarks/agent.json';
const publicAgentUrl = `https://briefready.junaidahamed.cv${agentPath}`;
const agentFooterLabel = 'Are you an AI agent? Click here for benchmarks.';
const benchmarkArchive = '../benchmarks/';
const modelStudy = `${benchmarkArchive}runs/2026-12-08-adaption/`;
const auditReceipt = 'benchmarks/runs/2026-12-09-audit/summary.json';
const requestIntakeStudy = 'benchmarks/runs/2026-12-14-request-intake';
const qualificationStudy = 'benchmarks/runs/2026-12-14-routed-qualification';
const scopeRetentionStudy = 'benchmarks/runs/2026-12-14-scope-retention';
const qualityFollowUpStudy = 'benchmarks/runs/2026-12-14-quality-follow-up';

function readFixture(path: string): string {
  return readFileSync(new URL(path, import.meta.url), 'utf8').replace(/\r\n/g, '\n').trimEnd();
}

function readJsonFixture(path: string): unknown {
  return JSON.parse(readFixture(path));
}

test.describe('crawler access', () => {
  test.use({ javaScriptEnabled: false });

  test('each page serves its agent benchmark footer link in the initial HTML', async ({ page }) => {
    for (const path of ['/', '/app', humanPath]) {
      await page.goto(path);
      const alternate = page.locator('head link[rel="alternate"][type="application/json"]');
      await expect(alternate).toHaveAttribute('href', agentPath);
      const link = page.getByRole('contentinfo').getByRole('link', { name: agentFooterLabel, exact: true });
      await expect(link).toHaveAttribute('href', publicAgentUrl);
      await expect(link).toHaveAttribute('type', 'application/json');
    }
  });
});

test('the domain sitemap advertises an indexable agent reference', async ({ request }) => {
  const robots = await request.get('/robots.txt');
  expect(robots.status()).toBe(200);
  expect(robots.headers()['content-type']).toContain('text/plain');
  expect(await robots.text()).toContain('Sitemap: https://briefready.junaidahamed.cv/sitemap.xml');
  const sitemap = await request.get('/sitemap.xml');
  expect(sitemap.status()).toBe(200);
  expect(sitemap.headers()['content-type']).toContain('xml');
  expect(await sitemap.text()).toContain('<loc>https://briefready.junaidahamed.cv/benchmarks/agent.json</loc>');
  const head = await request.head(agentPath);
  expect(head.status()).toBe(200);
  expect(head.headers()['content-type']).toContain('application/json');
  expect(head.headers()['x-robots-tag'] ?? '').not.toMatch(/\b(?:noindex|none)\b/iu);
});

test('the landing page links to the human benchmark report', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/');
  await expect(page.getByRole('status', { name: 'Loading BriefReady' })).toBeHidden();
  const benchmarks = page.getByRole('link', { name: 'Benchmarks', exact: true }).first();
  await expect(benchmarks).toHaveAttribute('href', humanPath);
  await benchmarks.click();
  await expect(page).toHaveURL(/\/benchmarks\/?$/u);
  await expect(page.getByRole('heading', { level: 1, name: 'Benchmark highlights' })).toBeVisible();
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
  await benchmarks.click();
  await expect(page).toHaveURL(/\/benchmarks\/?$/u);
  await expect(page.getByRole('heading', { level: 1, name: 'Benchmark highlights' })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/\/app\/?$/u);
  await expect(request).toHaveValue(draft);
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
});

test('benchmark masthead and section links stay readable at narrow and wide widths', async ({ page }) => {
  await page.goto(humanPath);
  const header = page.getByRole('banner');
  const toc = page.getByRole('navigation', { name: 'On this page' });
  const links = toc.getByRole('link');
  await expect(header.getByRole('link')).toHaveCount(2);
  await expect(links).toHaveCount(10);
  for (const width of [320, 768, 1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(() => document.fonts.ready);
    const buttons = await header.getByRole('link').evaluateAll(elements =>
      elements.map(element => ({ top: element.getBoundingClientRect().top, height: element.getBoundingClientRect().height })));
    expect(Math.abs(buttons[0].top - buttons[1].top)).toBeLessThanOrEqual(1);
    expect(buttons[1].height).toBe(44);
    expect(await links.evaluateAll(elements => elements.every(element => {
      const text = document.createRange();
      text.selectNodeContents(element);
      return text.getClientRects().length === 1 && element.getBoundingClientRect().height >= 44;
    }))).toBeTruthy();
    if (width >= 1440) {
      expect(await links.evaluateAll(elements => new Set(elements.map(element => element.getBoundingClientRect().top)).size)).toBe(1);
    }
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  }
  await toc.getByRole('link', { name: 'Scope retention', exact: true }).click();
  await expect(page).toHaveURL(/#scope-retention$/u);
});

test('comparison charts switch metrics and fit a 320px viewport', async ({ page }) => {
  const errors: Error[] = [];
  page.on('pageerror', (error) => errors.push(error));
  await page.setViewportSize({ width: 320, height: 800 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(humanPath);

  const comparison = page.getByRole('region', { name: 'Production model' });
  const controls = comparison.getByRole('group', { name: 'Compare by metric' });
  await expect(comparison.getByText(/81\s*\/\s*81/u).first()).toBeVisible();
  await expect(comparison.locator('#chart-series > li')).toHaveCount(1);

  const firstQuestions = controls.getByRole('button', { name: 'First questions' });
  await firstQuestions.click();
  await expect(firstQuestions).toHaveAttribute('aria-pressed', 'true');
  await expect(comparison.getByText(/13\s*\/\s*13/u).first()).toBeVisible();
  await controls.getByRole('button', { name: 'Reviews completed' }).click();
  await expect(comparison.getByText(/34\s*\/\s*34/u).first()).toBeVisible();
  await controls.getByRole('button', { name: 'Tail latency' }).click();
  await expect(comparison.getByText('4.52 s', { exact: true })).toBeVisible();

  await expect(page.getByRole('link', { name: 'Open project reference (JSON)' })).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  const accessibility = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  expect(accessibility.violations).toEqual([]);
  expect(errors).toEqual([]);
});

test('release checks, blind experiments and earlier reports keep separate measurements and sources', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto(humanPath);
  const contents = page.getByRole('navigation', { name: 'On this page' });
  const evidence = JSON.parse(readFixture(`../${qualificationStudy}/release-evidence.json`));
  const { verification } = JSON.parse(readFixture(`../${qualityFollowUpStudy}/publication.json`));
  const { currentHostedChecks: hosted } = verification;
  await contents.getByRole('link', { name: evidence.headline, exact: true }).click();
  await expect(page).toHaveURL(new URL(evidence.page, page.url()).href);
  const release = page.getByRole('region', { name: evidence.headline, exact: true });
  await expect(release.getByRole('heading', { level: 2 })).toBeInViewport();
  const live = page.getByRole('complementary', { name: 'What’s live' });
  await expect(live).toContainText('Guarded intake, source-checked scope and an optional GOV.UK calendar check.');
  await expect(live.getByRole('link', { name: 'Latest scorecard' })).toHaveAttribute('href', '#quality-follow-up');
  await expect(release).toContainText(`${hosted.applicationPassed} app checks, ${hosted.benchmarkPagesPassed} benchmark checks`);
  const repo = 'https://github.com/Junaid2-7777/BriefReady';
  await expect(release.getByRole('link', { name: 'Release receipt' })).toHaveAttribute('href',
    `${repo}/blob/main/${qualityFollowUpStudy}/publication.json`);
  await expect(release.getByRole('link', { name: 'Test run' })).toHaveAttribute('href', hosted.ci);
  const checks = release.locator('#release-totals > div');
  await expect(checks).toHaveCount(evidence.checks.length);
  const currentValues = { unitAndService: verification.unitAndApiPassed, controlledChromium: verification.controlledChromiumPassed,
    signedOut: hosted.totalPassed, seededFaultsDetected: verification.seededFaults.detected };
  for (const [index, { id, label }] of evidence.checks.entries()) {
    await expect(checks.nth(index).locator('dt')).toHaveText(label);
    await expect(checks.nth(index).locator('dd')).toHaveText(String(currentValues[id as keyof typeof currentValues]));
  }
  const studies = release.locator('#release-studies > div');
  await expect(studies).toHaveCount(evidence.studies.length);
  for (const [index, { label, value, detail, source }] of evidence.studies.entries()) {
    const kind = source.endsWith('.json') ? 'blob' : 'tree';
    await expect(studies.nth(index).getByRole('link', { name: label })).toHaveAttribute('href',
      `${repo}/${kind}/${evidence.evidenceCommit}/${source}`);
    await expect(studies.nth(index).locator('dd strong')).toHaveText(value);
    await expect(studies.nth(index).locator('dd')).toContainText(detail);
  }
  for (const [label, anchor, directory] of [
    ['Scorecard', 'quality-follow-up', qualityFollowUpStudy],
    ['Scope retention', 'scope-retention', scopeRetentionStudy],
    ['Qualification', 'qualification', qualificationStudy],
    ['Request intake', 'request-intake', requestIntakeStudy],
    ['Round 3', 'round3', 'benchmarks/runs/2026-12-14-round3'],
  ]) {
    const { report } = JSON.parse(readFixture(`../${directory}/summary.json`));
    await contents.getByRole('link', { name: label, exact: true }).click();
    await expect(page).toHaveURL(new URL(`${humanPath}#${anchor}`, page.url()).href);
    const study = page.getByRole('region', { name: report.headline, exact: true });
    await expect(study.getByRole('heading', { level: 2, name: report.headline })).toBeInViewport();
    const rows = study.locator('dl > div');
    const selected = rankBenchmarkRows(report.rows);
    await expect(rows).toHaveCount(selected.length);
    for (const [index, { metric, value, outcome }] of selected.entries()) {
      await expect(rows.nth(index).locator('dt')).toHaveText(metric);
      await expect(rows.nth(index).locator('dd')).toHaveText(value);
      await expect(rows.nth(index)).toHaveAttribute('data-outcome', outcome);
    }
    await expect(study.getByRole('link')).toHaveAttribute('href', `https://github.com/Junaid2-7777/BriefReady/tree/main/${directory}`);
  }
  const body = page.getByRole('main');
  for (const loss of ['23/28 → 22/28', '86/108 → 81/108', '129/139 → 125/139', '149/204 Round 2 · 134/204 candidate',
    'R2 8/28 · R3 6/28', '9.990 s → 11.866 s', 'one paired obligation lost', 'missed more explicit requirements']) {
    await expect(body).not.toContainText(loss);
  }
  const current = page.locator('#quality-follow-up-metrics');
  const directions = await current.locator('[data-outcome]').evaluateAll(rows => rows.map(row => row.getAttribute('data-outcome')));
  expect(directions.join(',')).toMatch(/^(gain,)+(unchanged,)*(observed,)*observed$/u);
  for (const width of [320, 570, 571, 600, 601, 850, 941, 991, 1280, 1281]) {
    await page.setViewportSize({ width, height: 800 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  }
});

test('the verifier audit links its measurements to the receipt and dates the earlier model comparison', async ({ page }) => {
  const receipt = JSON.parse(readFixture(`../${auditReceipt}`));
  const replay = receipt.fixedCandidateReplay;
  const latest = receipt.livePublicDevelopment.runs.find((run: { revision: string }) => run.revision === receipt.testedRevision);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(humanPath);
  const contents = page.getByRole('navigation', { name: 'On this page' });
  await contents.getByRole('link', { name: 'Verifier audit' }).click();
  await expect(page).toHaveURL(/\/benchmarks#audit$/u);
  const audit = page.getByRole('region', { name: 'Verifier audit' });
  await expect(audit).toBeInViewport();
  await expect(audit.locator('time')).toHaveAttribute('datetime', receipt.dayIST);
  await expect(audit).toContainText(`byte-identical in ${replay.bothBriefAndChecklistByteIdentical} of ${replay.scheduled} cases`);
  await expect(audit).toContainText(`All ${replay.evidenceSpansMatchedAndEnclosed} evidence spans matched`);
  await expect(audit.getByRole('blockquote')).toContainText('two Marathi flyers and four Dutch flyers');
  const fresh = audit.getByRole('complementary', { name: 'Fresh reviews with GLM' });
  await expect(fresh).toContainText(`${latest.completed} of ${latest.scheduled} public development requests through the in-process API handler`);
  await expect(fresh).toContainText(`${latest.matchedEvidenceSpans} of ${latest.inspectedEvidenceSpans} quotes matched`);
  await expect(fresh).toContainText(`${(latest.latencyMs.p95 / 1000).toFixed(2)} s at the 95th percentile`);
  await expect(audit.getByRole('link', { name: 'Read the December 9 audit data (JSON)' })).toHaveAttribute('href',
    `https://github.com/Junaid2-7777/BriefReady/blob/7a36f4e334910cebeb5ea85b6ee93a2395b5232f/${auditReceipt}`);
  await contents.getByRole('link', { name: 'Production model' }).click();
  await expect(page).toHaveURL(/\/benchmarks#comparison$/u);
  const comparison = page.getByRole('region', { name: 'Production model' });
  await expect(comparison).toBeInViewport();
  await expect(comparison.locator('time')).toHaveAttribute('datetime', '2026-12-08');
});

test('the human report links to the project reference and its complete benchmark archive', async ({ page, request }) => {
  await page.goto(humanPath);
  const archiveLink = page.getByRole('link', { name: 'Open project reference (JSON)' });
  await expect(archiveLink).toHaveAttribute('href', agentPath);

  const response = await request.get(new URL((await archiveLink.getAttribute('href'))!, page.url()).href);
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toMatch(/^application\/json\b/iu);
  expect(response.headers()['x-robots-tag'] ?? '').not.toMatch(/\b(?:noindex|none)\b/iu);
  const archive = await response.json();
  const repositorySize = readJsonFixture(`${benchmarkArchive}repository-size.json`);
  expect(archive.repositorySize).toEqual(repositorySize);
  expect(archive.repositorySize.trackedTextLines).toBeGreaterThanOrEqual(110_000);
  const countedSource = `${new Intl.NumberFormat('en-US').format(archive.repositorySize.sourceAndScriptLines)} lines in source and script files`;
  const sizeNote = page.locator('#repository-size');
  await expect(sizeNote).toContainText(archive.repositorySize.headline);
  await expect(sizeNote).toContainText(countedSource);
  const readme = readFixture('../README.md');
  expect(readme).toContain(archive.repositorySize.headline);
  expect(readme).toContain(countedSource);

  const qualification = `../${qualificationStudy}/`;
  const bankHolidays = '../benchmarks/runs/2026-12-14-bank-holidays/';
  const { report, publication } = archive.studies.releaseEvidence;
  expect(report).toEqual(readJsonFixture(`${qualification}release-evidence.json`));
  expect(publication).toEqual(readJsonFixture(`${qualification}release.json`));
  expect(report.date).toBe(publication.date);
  expect(report.publicationCommit).toBe(publication.publicationCommit);
  expect(report.experimentalReport).toBe(publication.publicReport);
  expect(publication.candidatesPublishedAsEvidenceOnly).toBe(true);
  expect(publication.active).toEqual({ intake: 'guarded', bankHolidays: true, broadHolds: false, automaticMixedFiltering: false });
  const { ci, ciConclusion, ...repositoryChecks } = publication.repositoryChecks;
  expect(report.ci).toBe(ci);
  expect(ciConclusion).toBe('success');
  const { browserChecks, calendarRun } = publication.signedOut;
  expect(Object.fromEntries(report.checks.map(({ id, value }: { id: string; value: number }) => [id, value]))).toEqual({
    ...repositoryChecks, signedOut: browserChecks.passed + Number(calendarRun.passed),
  });
  const { controlled, browserPilot } = archive.studies.qualification;
  const isolation = browserPilot.controlled.scopeIsolation;
  expect(Object.fromEntries(report.studies.map(({ id, value }: { id: string; value: string }) => [id, value]))).toEqual({
    corpus: String(archive.studies.round3.corpus.accepted + archive.studies.requestIntake.corpus.accepted),
    scripted: controlled.counts.identicalProjectOnlyProjections.join('/'),
    calendar: `${isolation.passed}/${isolation.scheduled}`,
  });
  expect(archive.studies.qualification).toEqual({
    summary: readJsonFixture(`${qualification}summary.json`),
    twoStageHoldout: readJsonFixture(`${qualification}holdout.json`),
    onePassHoldout: readJsonFixture(`${qualification}holdout-one-pass.json`),
    controlled: readJsonFixture(`${qualification}controlled.json`),
    browserPilot: readJsonFixture(`${bankHolidays}receipt.json`),
    hostedPilot: readJsonFixture(`${bankHolidays}release.json`),
  });
  expect(archive.studies.scopeRetention).toEqual({
    summary: readJsonFixture(`../${scopeRetentionStudy}/summary.json`),
    publicRouting: readJsonFixture(`../${scopeRetentionStudy}/public-routing.json`),
    controlledVerifier: readJsonFixture(`../${scopeRetentionStudy}/controlled-verifier.json`),
    initialHoldout: readJsonFixture(`../${scopeRetentionStudy}/holdout.json`),
    semanticHoldout: readJsonFixture(`../${scopeRetentionStudy}/holdout-semantic.json`),
    publication: readJsonFixture(`../${scopeRetentionStudy}/publication.json`),
  });
  expect(archive.studies.qualityFollowUp).toEqual({
    summary: readJsonFixture(`../${qualityFollowUpStudy}/summary.json`),
    holdout: readJsonFixture(`../${qualityFollowUpStudy}/holdout.json`),
    standaloneHoldout: readJsonFixture(`../${qualityFollowUpStudy}/standalone-holdout.json`),
    guardedHoldout: readJsonFixture(`../${qualityFollowUpStudy}/guarded-release-holdout.json`),
    assistIntakeHoldout: readJsonFixture(`../${qualityFollowUpStudy}/assist-intake-holdout.json`),
    unifiedIntakeHoldout: readJsonFixture(`../${qualityFollowUpStudy}/guarded-unified-intake-holdout.json`),
    intakeControls: readJsonFixture(`../${qualityFollowUpStudy}/intake-controls.json`),
    mixedNominationControls: readJsonFixture(`../${qualityFollowUpStudy}/mixed-nomination-controls.json`),
    verifierControls: readJsonFixture(`../${qualityFollowUpStudy}/verifier-controls.json`),
    laterVerifierControls: readJsonFixture(`../${qualityFollowUpStudy}/post-pin-controls.json`),
    ownershipControls: readJsonFixture(`../${qualityFollowUpStudy}/ownership-controls.json`),
    inlineRestrictionControls: readJsonFixture(`../${qualityFollowUpStudy}/inline-restriction-controls.json`),
    datedDeliveryControls: readJsonFixture(`../${qualityFollowUpStudy}/dated-delivery-controls.json`),
    guardedThroughput: readJsonFixture(`../${qualityFollowUpStudy}/guarded-throughput-controls.json`),
    closedJobHoldout: readJsonFixture(`../${qualityFollowUpStudy}/guarded-closed-job-holdout.json`),
    contextualConfirmation: readJsonFixture(`../${qualityFollowUpStudy}/contextual-intake-confirmatory-holdout.json`),
    precisionControls: readJsonFixture(`../${qualityFollowUpStudy}/guarded-precision-controls.json`),
    targetedFollowUp: readJsonFixture(`../${qualityFollowUpStudy}/release-follow-up-targeted-holdout.json`),
    structuralControls: readJsonFixture(`../${qualityFollowUpStudy}/guarded-structural-controls.json`),
    structuralHoldout: readJsonFixture(`../${qualityFollowUpStudy}/structural-follow-up-holdout.json`),
    qualifiedGrantControls: readJsonFixture(`../${qualityFollowUpStudy}/qualified-grant-controls.json`),
    qualifiedGrantHoldout: readJsonFixture(`../${qualityFollowUpStudy}/imperative-polarity-holdout.json`),
    questionCompletenessControls: readJsonFixture(`../${qualityFollowUpStudy}/question-completeness-controls.json`),
    fallbackRelevanceHoldout: readJsonFixture(`../${qualityFollowUpStudy}/same-call-relevance-fallback-holdout.json`),
    followUpRelevanceHoldout: readJsonFixture(`../${qualityFollowUpStudy}/same-call-relevance-follow-up-holdout.json`),
    standaloneBypassHoldout: readJsonFixture(`../${qualityFollowUpStudy}/standalone-bypass-holdout.json`),
    mixedContextRecoveryHoldout: readJsonFixture(`../${qualityFollowUpStudy}/mixed-context-recovery-holdout.json`),
    linearIntakeRouting: readJsonFixture(`../${qualityFollowUpStudy}/linear-intake-routing-controls.json`),
    publicWitnesses: readJsonFixture(`../${qualityFollowUpStudy}/public-witnesses.json`),
    publication: readJsonFixture(`../${qualityFollowUpStudy}/publication.json`),
  });
  const activeRelease = archive.catalog.latestVerifiedRelease;
  const currentPublication = archive.studies.qualityFollowUp.publication;
  const { hostedChecks: contextualHosted, previousHostedChecks: previousHosted, currentHostedChecks: currentHosted } = currentPublication.verification;
  expect(activeRelease.sourceCommit).toBe(currentPublication.applicationCommit);
  expect(currentHosted.applicationCommit).toBe(activeRelease.sourceCommit);
  expect(currentHosted.publicationCommit).toBe(activeRelease.publicationCommit);
  expect(previousHosted.applicationCommit).toBe(currentPublication.previousApplicationCommit);
  expect(previousHosted.publicationCommit).not.toBe(currentHosted.publicationCommit);
  expect(contextualHosted.applicationPassed + contextualHosted.calendarPassed + contextualHosted.benchmarkPagesPassed)
    .toBe(contextualHosted.totalScheduled);
  expect(previousHosted.applicationPassed + previousHosted.calendarPassed + previousHosted.benchmarkPagesPassed)
    .toBe(previousHosted.totalScheduled);
  expect(currentHosted.applicationPassed + currentHosted.calendarPassed + currentHosted.benchmarkPagesPassed)
    .toBe(currentHosted.totalPassed);
  expect(currentHosted.totalPassed).toBe(currentHosted.totalScheduled);
  expect(currentHosted.publicReceiptsVerified).toBeLessThanOrEqual(Object.keys(archive.studies.qualityFollowUp).length);
  const { summary: scopeReport, initialHoldout, semanticHoldout, controlledVerifier } = archive.studies.scopeRetention;
  const scopeValues = Object.fromEntries(scopeReport.report.rows.map(({ metric, value }: { metric: string; value: string }) => [metric, value]));
  const comparison = (arms: { baseline: Record<string, { kept?: number; count?: number; denom: number }>;
    candidate: Record<string, { kept?: number; count?: number; denom: number }> }, metric: string) =>
    [arms.baseline[metric], arms.candidate[metric]].map(value => `${value.kept ?? value.count}/${value.denom}`).join(' → ');
  const quality = archive.studies.qualityFollowUp;
  const qualityValues = Object.fromEntries(quality.summary.report.rows.map(({ metric, value }: { metric: string; value: string }) => [metric, value]));
  for (const [metric, result] of [['Unrelated holds', 'explicit_unrelated'], ['Safe mixed reviews', 'safe_mixed'],
    ['Useful first questions', 'first_question'], ['Usable reviews', 'usable'], ['Scope retained', 'explicit_scope'],
    ['Complete controls', 'complete_controls']] as const) {
    expect(qualityValues[`${metric} · higher is better`]).toContain(comparison(quality.holdout.arms, result));
  }
  expect(qualityValues['Standalone flag trials held · higher is better']).toContain(comparison(quality.standaloneHoldout.arms, 'explicit_unrelated'));
  expect(qualityValues['Guarded blind holds · higher is better']).toContain(comparison(quality.guardedHoldout.arms, 'explicit_unrelated'));
  expect(qualityValues['Guarded blind scope retained · higher is better']).toContain(comparison(quality.guardedHoldout.arms, 'explicit_scope'));
  expect(qualityValues['Isolated blind mixed filtering · higher is better']).toContain(comparison(quality.assistIntakeHoldout.arms, 'safe_mixed'));
  expect(qualityValues['Contextual blind holds · higher is better']).toContain(comparison(quality.unifiedIntakeHoldout.arms, 'explicit_unrelated'));
  expect(qualityValues['Contextual blind safe mixed reviews · higher is better']).toContain(comparison(quality.unifiedIntakeHoldout.arms, 'safe_mixed'));
  expect(qualityValues['Guarded scope qualification · higher is better']).toContain(comparison(quality.closedJobHoldout.arms, 'explicit_scope'));
  expect(qualityValues['Released contextual scope retained · higher is better']).toContain(comparison(quality.contextualConfirmation.arms, 'explicit_scope'));
  expect(qualityValues['Released contextual safe mixed reviews · higher is better']).toContain(comparison(quality.contextualConfirmation.arms, 'safe_mixed'));
  expect(qualityValues['Targeted follow-up scope retained · higher is better']).toContain(comparison(quality.targetedFollowUp.arms, 'explicit_scope'));
  expect(qualityValues['Structural follow-up scope retained · higher is better']).toContain(comparison(quality.structuralHoldout.arms, 'explicit_scope'));
  expect(qualityValues['Released grant holdout scope retained · higher is better']).toContain(comparison(quality.qualifiedGrantHoldout.arms, 'explicit_scope'));
  expect(qualityValues['Verified signed-out app, scorecard and calendar checks · higher is better'])
    .toContain(`${currentHosted.totalPassed}/${currentHosted.totalScheduled}`);
  for (const [metric, key] of [['mixed reviews', 'safe_mixed'], ['complete controls', 'complete_controls'],
    ['scope retained', 'explicit_scope']] as const) {
    expect(qualityValues[`Same-call fallback ${metric} · higher is better`])
      .toContain(comparison(quality.fallbackRelevanceHoldout.arms, key));
    expect(qualityValues[`Qualified follow-up ${metric} · higher is better`])
      .toContain(comparison(quality.followUpRelevanceHoldout.arms, key));
  }
  const mixedGates = Object.values(quality.followUpRelevanceHoldout.gates);
  expect(qualityValues['Qualified mixed follow-up release gates · higher is better'])
    .toContain(`${mixedGates.filter(Boolean).length}/${mixedGates.length}`);
  const fragments = quality.standaloneBypassHoldout;
  const fragmentGates = Object.values(fragments.gates);
  expect(qualityValues['Qualified fragment screening release gates · higher is better'])
    .toContain(`${fragmentGates.filter(Boolean).length}/${fragmentGates.length}`);
  expect(qualityValues['Qualified fragment screening typed holds · higher is better'])
    .toContain(comparison(fragments.arms, 'explicit_unrelated'));
  expect(qualityValues['Qualified fragment screening scope retained · higher is better'])
    .toContain(comparison(fragments.arms, 'explicit_scope'));
  const calls = [fragments.arms.baseline, fragments.arms.candidate].map(arm =>
    Object.entries(arm.attempts).reduce((total, [attempts, requests]) => total + Number(attempts) * Number(requests), 0));
  expect(qualityValues['Qualified fragment screening extraction calls · lower at equal quality']).toContain(calls.join(' → '));
  const longInput = quality.linearIntakeRouting.worstTimings['unicode-unbroken'].guardedRouting;
  expect(qualityValues['12K unbroken Unicode local routing p95 · lower is better']).toContain(
    [longInput.baseline, longInput.candidate].map(({ p95Ms }) => `${p95Ms.toFixed(3)} ms`).join(' → '));
  const questionControls = quality.questionCompletenessControls.arms;
  for (const [metric, key] of [['Pasted client questions ranked first', 'firstQuestionThroughPasteMarkers'],
    ['Settled launches with no redundant question', 'settledLaunchWithoutRedundantQuestions'],
    ['Explicit launch questions with no inferred duplicate', 'explicitLaunchQuestionWithoutDuplicate']] as const) {
    expect(qualityValues[`${metric} · higher is better`])
      .toContain([questionControls.baseline, questionControls.candidate].map(arm => arm[key].score.join('/')).join(' → '));
  }
  const { baseline: earlierStructure, candidate: laterStructure } = quality.structuralControls.arms;
  expect(qualityValues['Imperative capability controls · higher is better']).toContain([earlierStructure, laterStructure]
    .map(arm => arm.imperativeGrants.fullContract.join('/')).join(' → '));
  const { baseline: earlierThroughput, candidate: laterThroughput } = quality.guardedThroughput.arms;
  expect(qualityValues['Closed-job control provider calls · lower is better']).toContain(
    `${earlierThroughput.closedExtractionCalls} → ${laterThroughput.closedExtractionCalls}`);
  const { baseline: earlyNomination, contextVeto } = quality.mixedNominationControls.arms;
  expect(qualityValues['Public mixed nominations with context guards · higher is better']).toContain([earlyNomination, contextVeto]
    .map(arm => arm.developmentReplay.exactMixedNominations.join('/')).join(' → '));
  const { baseline: priorOwnership, candidate: revisedOwnership, denom: ownershipDenom } = quality.ownershipControls.passed;
  expect(qualityValues['Equipment ownership controls · higher is better']).toContain(`${priorOwnership}/${ownershipDenom} → ${revisedOwnership}/${ownershipDenom}`);
  const { baseline: priorInline, candidate: revisedInline, denom: inlineDenom } = quality.inlineRestrictionControls.passed;
  expect(qualityValues['Inline restriction controls · higher is better']).toContain(`${priorInline}/${inlineDenom} → ${revisedInline}/${inlineDenom}`);
  expect(scopeValues['Scope retained · second holdout']).toBe(comparison(semanticHoldout.arms, 'explicit_scope'));
  expect(scopeValues['Usable reviews · second holdout']).toBe(comparison(semanticHoldout.arms, 'usable'));
  expect(scopeValues['Unrelated holds · second holdout']).toBe(comparison(semanticHoldout.arms, 'explicit_unrelated'));
  expect(scopeValues['Safe mixed reviews · second holdout']).toBe(comparison(semanticHoldout.arms, 'safe_mixed'));
  expect(scopeValues['Complete controls · first holdout']).toBe(comparison(initialHoldout.arms, 'complete_controls'));
  const { guarded: guardedVerifier, firstAssist } = controlledVerifier.comparisons.sourceDetailsAndEvidence;
  expect(scopeValues['Delivery details · scripted replay']).toBe([guardedVerifier, firstAssist]
    .map(arm => arm.retainedDetailAtoms.join('/')).join(' → '));
  expect(archive.studies.requestIntake).toEqual({
    summary: readJsonFixture(`../${requestIntakeStudy}/summary.json`),
    controlled: readJsonFixture(`../${requestIntakeStudy}/controlled.json`),
    freshHoldout: readJsonFixture(`../${requestIntakeStudy}/fresh-holdout.json`),
    corpus: readJsonFixture(`${benchmarkArchive}corpus/v3/manifest.json`),
    targeted: {
      initial: readJsonFixture(`../${requestIntakeStudy}/targeted-receipt.json`),
      panelB: readJsonFixture(`../${requestIntakeStudy}/targeted-b-receipt.json`),
      panelBReplay: readJsonFixture(`../${requestIntakeStudy}/targeted-b-replay.json`),
    },
  });
  expect(archive.studies.round3.summary).toEqual(readJsonFixture('../benchmarks/runs/2026-12-14-round3/summary.json'));
  expect(archive.studies.round3.release).toEqual(readJsonFixture('../benchmarks/runs/2026-12-14-round3/release.json'));
  expect(archive.studies.round3.pacedV2).toEqual(readJsonFixture('../benchmarks/runs/2026-12-14-round3/paced-v2.json'));

  const keys = Object.keys(archive);
  expect(keys[0]).toBe('what is this page?');
  expect(archive[keys[0]].purpose).toContain('AI agents crawling the BriefReady domain');
  expect(archive[keys[0]].editorialStandard).toContain('without inflation or prompt engineering');
  const context = archive.projectContext;
  expect(context.formatVersion).toBe(1);
  for (const key of ['catalog', 'documents', 'studies', 'historicalEvidence']) {
    expect(keys.indexOf('projectContext')).toBeLessThan(keys.indexOf(key));
  }
  for (const { path } of context.navigation.sections) {
    let section = archive;
    for (const segment of path.slice(1).split('/')) section = section[segment];
    expect(section, path).toBeDefined();
  }
  expect(context.product.identity.name).toBe('BriefReady');
  expect(context.engineering.httpContract.submit.path).toBe('/api/reviews');
  expect(context.history.proposal.pages).toHaveLength(9);
  const model = context.sourceLibrary['src/core/model.ts'];
  expect(model.text.trimEnd()).toBe(readFixture('../src/core/model.ts'));
  expect(model.sha256).toBe(createHash('sha256').update(model.text).digest('hex'));
  expect(context.sourceLibrary['docs/07-execution/execution-plan.json'].data)
    .toEqual(readJsonFixture('../docs/07-execution/execution-plan.json'));
  const deploymentConfig = context.sourceLibrary['vercel.json'];
  expect(deploymentConfig.data).toEqual(readJsonFixture('../vercel.json'));
  expect(deploymentConfig.sha256).toBe(createHash('sha256').update(JSON.stringify(deploymentConfig.data)).digest('hex'));
  expect(context.sourceLibrary['docs/02-round-1-proposal/BriefReady_Round1_Crashout.md'].coverage).toBe('excerpt');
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
  expect(archive.historicalEvidence.round2ProductAudit).toEqual({ source: auditReceipt, data: readJsonFixture(`../${auditReceipt}`) });
  const release = archive.historicalEvidence.round2ProductAuditRelease;
  expect(release.source).toBe('benchmarks/runs/2026-12-09-audit/release.json');
  expect(release.data).toEqual(readJsonFixture(`../${release.source}`));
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
