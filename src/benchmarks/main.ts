import { arms, semanticComparisons } from '../../benchmarks/runs/2026-12-08-adaption/summary.json';
import { verifierComparison } from '../../benchmarks/runs/2026-12-08-release/website-purpose.json';
import { report as round3 } from '../../benchmarks/runs/2026-12-14-round3/summary.json';
import { report as requestIntake } from '../../benchmarks/runs/2026-12-14-request-intake/summary.json';
import { report as qualification } from '../../benchmarks/runs/2026-12-14-routed-qualification/summary.json';
import release from '../../benchmarks/runs/2026-12-14-routed-qualification/release-evidence.json';
import { report as scopeRetention } from '../../benchmarks/runs/2026-12-14-scope-retention/summary.json';
import { report as qualityFollowUp } from '../../benchmarks/runs/2026-12-14-quality-follow-up/summary.json';
import currentRelease from '../../benchmarks/runs/2026-12-14-quality-follow-up/publication.json';
import { rankBenchmarkRows } from './rank.ts';

type Reading = { value: number; maximum: number; label: string };
const rateScale = ['0%', '25%', '50%', '75%', '100%'];
const production = arms['production-glm'];
const durationMax = Math.ceil(production.firstAttempts.providerRoute.latencyMs.p95 / 1000) * 1000;
const durationScale = Array.from({ length: durationMax / 1000 + 1 }, (_, index) => `${index} s`);

const metricDetails = {
  scope: {
    title: 'Explicit requirements retained',
    caption: 'Count of the 81 scoped requirements in the prewritten answer key.',
    insight: 'GLM retained all explicit requirements in this run.',
    scale: rateScale,
  },
  questions: {
    title: 'Correct first questions',
    caption: 'Count of 13 eligible requests whose first question was neutral and matched an accepted decision.',
    insight: 'GLM opened with an accepted question on all 13 eligible requests.',
    scale: rateScale,
  },
  completion: {
    title: 'Usable reviews on the first attempt',
    caption: 'Count of 34 model-backed requests that produced a usable review without a retry.',
    insight: 'The denominator includes every scheduled request.',
    scale: rateScale,
  },
  latency: {
    title: '95th-percentile response time',
    caption: 'Wall time over all 34 first attempts, including failures. Shorter is faster.',
    insight: 'Timing reflects this serving setup and request set.',
    scale: durationScale,
  },
} as const;

type Metric = keyof typeof metricDetails;
const fraction = (value: number, maximum: number): Reading => ({ value, maximum, label: `${value} / ${maximum}` });
const seconds = new Intl.NumberFormat('en', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function readingFor(metric: Metric): Reading {
  const route = production.firstAttempts.providerRoute;
  if (metric === 'completion') return fraction(route.complete, route.scheduled);
  if (metric === 'latency') {
    const value = route.latencyMs.p95;
    return { value, maximum: durationMax, label: `${seconds.format(value / 1000)} s` };
  }
  const grades = semanticComparisons.productionPrompt.providerSemantics['production-glm'];
  if (metric === 'scope') return fraction(grades.explicitRequirements.preserved, grades.explicitRequirements.expected);
  return fraction(grades.acceptedNeutralFirstQuestions.accepted, grades.acceptedNeutralFirstQuestions.eligible);
}

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, content?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content) node.textContent = content;
  return node;
}

function meter(reading: Reading): HTMLMeterElement {
  const bar = element('meter', 'meter');
  bar.max = reading.maximum;
  bar.value = reading.value;
  bar.setAttribute('aria-hidden', 'true');
  return bar;
}

function renderRelease() {
  const { currentHostedChecks: hosted, unitAndApiPassed, controlledChromiumPassed, seededFaults } = currentRelease.verification;
  const sourceUrl = (path: string) => {
    const view = path.endsWith('.json') ? 'blob' : 'tree';
    return `https://github.com/Junaid2-7777/BriefReady/${view}/${release.evidenceCommit}/${path}`;
  };
  document.getElementById('release-evidence-heading')!.textContent = release.headline;
  document.getElementById('signed-out-detail')!.textContent =
    `Signed-out verification covered ${hosted.applicationPassed} app checks, ${hosted.benchmarkPagesPassed} benchmark checks and ${hosted.calendarPassed} live calendar check.`;
  document.querySelector<HTMLAnchorElement>('#release-ci')!.href = hosted.ci;
  document.querySelector<HTMLAnchorElement>('#release-receipt')!.href =
    'https://github.com/Junaid2-7777/BriefReady/blob/main/benchmarks/runs/2026-12-14-quality-follow-up/publication.json';
  const checks = [
    ['Unit and API tests passed', unitAndApiPassed],
    ['Controlled Chromium checks passed', controlledChromiumPassed],
    ['Signed-out checks passed', hosted.totalPassed],
    ['Seeded faults detected', seededFaults.detected],
  ] as const;
  document.getElementById('release-totals')!.replaceChildren(...checks.map(([label, value]) => {
    const row = element('div');
    row.append(element('dt', undefined, label), element('dd', undefined, String(value)));
    return row;
  }));
  document.getElementById('release-studies')!.replaceChildren(...release.studies.map(({ label, value, detail, source }) => {
    const row = element('div');
    const name = element('dt');
    const link = element('a', undefined, label);
    link.href = sourceUrl(source);
    name.append(link);
    const result = element('dd');
    result.append(element('strong', undefined, value), ' ', detail);
    row.append(name, result);
    return row;
  }));
}

export function mountBenchmarks(): void {
  renderRelease();
  for (const [id, report, description] of [
    ['quality-follow-up', qualityFollowUp, qualityFollowUp.description],
    ['scope-retention', scopeRetention, 'Selected gains from paired experiments and supplied-candidate controls.'],
    ['qualification', qualification, 'Selected comparisons from two 40-case experiments and the calendar checks.'],
    ['request-intake', requestIntake, 'Selected intake comparisons, guarded checks and development coverage.'],
    ['round3', round3, 'Selected results from the public replay, held-out comparisons and lookup pilot.'],
  ] as const) {
    document.getElementById(`${id}-heading`)!.textContent = report.headline;
    document.getElementById(`${id}-summary`)!.textContent = description;
    document.getElementById(`${id}-metrics`)!.replaceChildren(...rankBenchmarkRows(report.rows).map(({ metric, value, outcome, gain }) => {
      const row = element('div');
      row.dataset.outcome = outcome;
      row.dataset.gain = String(gain);
      row.append(element('dt', undefined, metric), element('dd', undefined, value));
      return row;
    }));
  }

  const series = document.querySelector<HTMLUListElement>('#chart-series')!;
  const chartAxis = document.querySelector<HTMLElement>('#chart-axis')!;
  const chartTitle = document.querySelector<HTMLElement>('#chart-title')!;
  const chartCaption = document.querySelector<HTMLElement>('#chart-caption')!;
  const chartInsight = document.querySelector<HTMLElement>('#chart-insight')!;
  const chartAnnouncement = document.querySelector<HTMLElement>('#chart-announcement')!;
  const controls = [...document.querySelectorAll<HTMLButtonElement>('.metric-switch button')];

  function renderMetric(metric: Metric, announce = false) {
    const details = metricDetails[metric];
    chartTitle.textContent = details.title;
    chartCaption.textContent = details.caption;
    chartInsight.textContent = details.insight;
    for (const button of controls) button.setAttribute('aria-pressed', String(button.dataset.metric === metric));

    const ticks = element('div', 'chart-ticks');
    ticks.append(...details.scale.map(label => element('span', undefined, label)));
    chartAxis.replaceChildren(ticks);

    const reading = readingFor(metric);
    const row = element('li', 'chart-row production');
    const label = element('div', 'chart-label');
    label.append(element('span', 'chart-model', 'GLM 5.3 Flash'));
    const lane = element('div', 'chart-lane');
    lane.append(meter(reading));
    row.append(label, lane, element('strong', 'chart-value', reading.label));
    series.replaceChildren(row);
    if (announce) chartAnnouncement.textContent = details.title;
  }

  for (const control of controls) {
    control.addEventListener('click', () => {
      const metric = control.dataset.metric;
      if (metric && Object.hasOwn(metricDetails, metric)) renderMetric(metric as Metric, true);
    });
  }

  const { total, expectedFirstQuestionBefore, expectedFirstQuestionAfter } = verifierComparison.positives;
  const releaseValues = document.querySelector('#release-chart-values')!;
  const witnessScores = [
    ['Before', expectedFirstQuestionBefore],
    ['After', expectedFirstQuestionAfter],
  ] as const;
  releaseValues.replaceChildren(...witnessScores.map(([label, value]) => {
    const reading = fraction(value, total);
    const row = element('div', `release-row ${label.toLowerCase()}`);
    row.append(element('span', undefined, label), meter(reading), element('strong', 'chart-value', reading.label));
    return row;
  }));

  renderMetric('scope');
  controls[0]?.parentElement?.removeAttribute('hidden');
}
