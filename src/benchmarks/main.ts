import { arms, semanticComparisons } from '../../benchmarks/runs/2026-12-08-adaption/summary.json';
import { verifierComparison } from '../../benchmarks/runs/2026-12-08-release/website-purpose.json';
import { report as round3 } from '../../benchmarks/runs/2026-12-14-round3/summary.json';
import { report as requestIntake } from '../../benchmarks/runs/2026-12-14-request-intake/summary.json';
import { report as qualification } from '../../benchmarks/runs/2026-12-14-routed-qualification/summary.json';
import release from '../../benchmarks/runs/2026-12-14-routed-qualification/release-evidence.json';
import { report as scopeRetention } from '../../benchmarks/runs/2026-12-14-scope-retention/summary.json';
import { report as qualityFollowUp } from '../../benchmarks/runs/2026-12-14-quality-follow-up/summary.json';

const configurations = [
  { id: 'production-glm', name: 'GLM 5.3 Flash', context: 'Production', color: 'production' },
  { id: 'tuned-qwen-production-prompt', name: 'Tuned Qwen 3.5', context: 'Production layout', color: 'production-layout' },
  { id: 'tuned-qwen-training-prompt', name: 'Tuned Qwen 3.5', context: 'Training layout', color: 'training-layout' },
  { id: 'stock-qwen', name: 'Stock Qwen 3.5', context: 'Untuned', color: 'stock' },
] as const;

type ConfigurationId = typeof configurations[number]['id'];
type Reading = { value: number; maximum: number; label: string };
const rateScale = ['0%', '25%', '50%', '75%', '100%'];
const durationMax = Math.ceil(Math.max(...configurations.map(({ id }) => arms[id].firstAttempts.providerRoute.latencyMs.p95)) / 5000) * 5000;
const durationScale = Array.from({ length: durationMax / 5000 + 1 }, (_, index) => `${index * 5} s`);

const metricDetails = {
  scope: {
    title: 'Explicit requirements retained',
    caption: 'Count of the 81 scoped requirements in the prewritten answer key.',
    insight: 'Both GLM and tuned Qwen using the production prompt finished every review. Completion alone leaves scope omissions out of view.',
    scale: rateScale,
  },
  questions: {
    title: 'Correct first questions',
    caption: 'Count of 13 eligible requests whose first question was neutral and matched an accepted decision.',
    insight: 'A usable brief can still ask the wrong thing first. GLM opened with an accepted question on all 13 eligible requests.',
    scale: rateScale,
  },
  completion: {
    title: 'Usable reviews on the first attempt',
    caption: 'Count of 34 model-backed requests that produced a usable review without a retry.',
    insight: 'Tuned Qwen with the production layout completed four more reviews than stock Qwen. The training layout completed one more.',
    scale: rateScale,
  },
  latency: {
    title: '95th-percentile response time',
    caption: 'Wall time over all 34 first attempts, including failures. Shorter is faster.',
    insight: 'The measured response times include different model-serving environments and reflect these particular runs.',
    scale: durationScale,
  },
} as const;

type Metric = keyof typeof metricDetails;
const fraction = (value: number, maximum: number): Reading => ({ value, maximum, label: `${value} / ${maximum}` });
const seconds = new Intl.NumberFormat('en', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function readingFor(id: ConfigurationId, metric: Metric): Reading | null {
  const route = arms[id].firstAttempts.providerRoute;
  if (metric === 'completion') return fraction(route.complete, route.scheduled);
  if (metric === 'latency') {
    const value = route.latencyMs.p95;
    return { value, maximum: durationMax, label: `${seconds.format(value / 1000)} s` };
  }
  const comparison = semanticComparisons.productionPrompt.providerSemantics;
  const grades = id === 'stock-qwen' ? null
    : id === 'tuned-qwen-training-prompt' ? semanticComparisons.trainingPrompt.providerSemantics[id] : comparison[id];
  if (!grades) return null;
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
  const sourceUrl = (path: string) => {
    const view = path.endsWith('.json') ? 'blob' : 'tree';
    return `https://github.com/Junaid2-7777/BriefReady/${view}/${release.evidenceCommit}/${path}`;
  };
  document.getElementById('release-evidence-heading')!.textContent = release.headline;
  document.getElementById('release-scope')!.textContent = release.live;
  document.getElementById('signed-out-detail')!.textContent = release.signedOutDetail;
  document.querySelector<HTMLAnchorElement>('#release-ci')!.href = release.ci;
  document.querySelector<HTMLAnchorElement>('#release-receipt')!.href = sourceUrl(release.source);
  document.getElementById('release-totals')!.replaceChildren(...release.checks.map(({ label, value }) => {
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
  for (const [id, report] of [['quality-follow-up', qualityFollowUp], ['scope-retention', scopeRetention], ['qualification', qualification],
    ['request-intake', requestIntake], ['round3', round3]] as const) {
    document.getElementById(`${id}-heading`)!.textContent = report.headline;
    document.getElementById(`${id}-summary`)!.textContent = report.description;
    document.getElementById(`${id}-metrics`)!.replaceChildren(...report.rows.map(({ metric, value }) => {
      const row = element('div');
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

    const values = configurations.map(config => {
      const row = element('li', `chart-row ${config.color}`);
      const label = element('div', 'chart-label');
      label.append(element('span', 'chart-model', config.name), element('span', 'chart-context', config.context));
      const reading = readingFor(config.id, metric);
      const value = element('strong', 'chart-value', reading?.label ?? 'Unscored');
      const lane = element('div', 'chart-lane');
      if (reading) lane.append(meter(reading));
      else lane.classList.add('empty-lane');
      row.append(label, lane, value);
      return row;
    });
    series.replaceChildren(...values);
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
