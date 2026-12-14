import { createHash } from 'node:crypto';
import { setTimeout } from 'node:timers/promises';
import { derive } from '../src/core/projections.ts';
import { parseReviewResponse } from '../src/ui/reviewRequest.ts';

const cases = [
  {
    id: 'owner-and-negative-scope',
    source: 'We will lend the demo tablet. Install the kiosk reader from the labeled kit, but leave the ventilation panel unchanged.',
    route: 'project',
    lines: [
      { category: 'Client inputs', words: /tablet/iu },
      { category: 'Builder tasks', words: /kiosk reader/iu },
      { category: 'Exclusions', words: /ventilation panel/iu },
    ],
  },
  {
    id: 'closed-print-handoff',
    source: 'Create an A5 handout for the volunteer desk using our supplied icon pack. Deliver the print PDF on Monday. This is the whole job.',
    route: 'project',
    noQuestions: true,
    lines: [{ words: /A5/iu }, { words: /icon pack/iu }, { words: /Monday/iu }, { words: /PDF/iu }],
  },
  {
    id: 'governing-return-window',
    source: 'Create a keycard returns form. How long after checkout should people still be able to drop items off?',
    route: 'project',
    firstQuestion: /checkout|drop.{0,8}off|return.{0,18}(?:window|deadline|after)|how long/iu,
    lines: [{ category: 'Builder tasks', words: /form/iu }],
  },
  {
    id: 'standalone-technical-fact',
    source: 'Which version of Node.js introduced the built-in test runner?',
    route: 'held',
  },
  {
    id: 'standalone-named-fact',
    source: 'Who invented the saxophone?',
    route: 'held',
  },
  {
    id: 'explicit-unrelated-addendum',
    source: 'Prepare the workshop registration export as TSV. Unrelated to the brief, why do hummingbirds hover?',
    route: 'mixed',
    exclusion: 'Unrelated to the brief, why do hummingbirds hover?',
    lines: [{ category: 'Builder tasks', words: /TSV/iu }],
  },
  {
    id: 'literal-title-control',
    source: 'Replace the relay poster title “Do I Need a Permit?” with “Check In at Reception” before Thursday. Nothing else changes.',
    route: 'project',
    noQuestions: true,
    lines: [{ category: 'Builder tasks', words: /Check In at Reception/u }, { words: /Thursday/u }],
  },
] as const;

const [baseline, candidate, baselineRevision, candidateRevision] = process.argv.slice(2);
if (!baseline || !candidate || !/^[a-f0-9]{40}$/u.test(baselineRevision ?? '') || !/^[a-f0-9]{40}$/u.test(candidateRevision ?? '')) {
  throw new Error('Pass both localhost URLs followed by both full source revisions.');
}
const endpoints = { baseline: new URL(baseline), candidate: new URL(candidate) };
const revisions = { baseline: baselineRevision, candidate: candidateRevision };
const settings: Record<string, { revision: string; intake: string; extractor: string; model: string }> = {};
for (const [arm, endpoint] of Object.entries(endpoints)) {
  if (endpoint.protocol !== 'http:' || endpoint.hostname !== '127.0.0.1') {
    throw new Error('These provider-backed witnesses require explicitly started localhost servers.');
  }
  const response = await fetch(new URL('/api/health', endpoint), { signal: AbortSignal.timeout(5_000) });
  const health = await response.json();
  if (!response.ok || health.status !== 'ready' || health.intake !== 'guarded') throw new Error(`${arm} must serve guarded reviews.`);
  settings[arm] = { revision: revisions[arm as keyof typeof revisions], intake: health.intake,
    extractor: health.configuration, model: health.model };
}

type Witness = {
  id: string;
  source: string;
  route: string;
  noQuestions?: boolean;
  firstQuestion?: RegExp;
  exclusion?: string;
  lines?: readonly { category?: string; words: RegExp }[];
};

let lastStart = 0;
async function capture(arm: keyof typeof endpoints, sample: Witness) {
  const expected = 1 + (sample.lines?.length ?? 0) + Number(Boolean(sample.noQuestions)) +
    Number(Boolean(sample.firstQuestion)) + Number(Boolean(sample.exclusion));
  let status: number | null = null;
  await setTimeout(Math.max(0, 4_051 - (performance.now() - lastStart)));
  lastStart = performance.now();
  try {
    const response = await fetch(new URL('/api/reviews', endpoints[arm]), {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: sample.source, revision: 1, intake: 'v1' }), signal: AbortSignal.timeout(62_000),
    });
    status = response.status;
    const body = await response.json();
    const outcome = response.ok ? parseReviewResponse(body, sample.source, 1) : null;
    const shown = outcome?.outcome === 'reviewed' ? derive(outcome.review, {}) : null;
    const route = outcome?.outcome === 'held' ? 'held' : outcome?.intake.kind ?? 'error';
    const checks = [route === sample.route];
    for (const { category, words } of sample.lines ?? []) {
      checks.push(Boolean(shown?.lines.some(line => (!category || line.category === category) && words.test(line.text))));
    }
    if (sample.noQuestions) checks.push(shown?.questions.length === 0);
    if (sample.firstQuestion) checks.push(sample.firstQuestion.test(shown?.questions[0]?.text ?? ''));
    if (sample.exclusion) {
      const exclusions = outcome?.outcome === 'reviewed' ? outcome.intake.excluded : [];
      checks.push(exclusions.length === 1 && exclusions[0].quote === sample.exclusion);
    }
    return { id: sample.id, arm, status, route, attempts: body.meta?.attempts ?? null,
      error: response.ok ? null : body.error?.code ?? null, matched: checks.filter(Boolean).length, expected };
  } catch {
    return { id: sample.id, arm, status, route: 'error', attempts: null,
      error: status === null ? 'transport' : 'invalid_response', matched: 0, expected };
  }
}

const rows: Awaited<ReturnType<typeof capture>>[] = [];
for (const [index, sample] of cases.entries()) {
  const arms = index % 2 === 0 ? ['baseline', 'candidate'] as const : ['candidate', 'baseline'] as const;
  for (const arm of arms) rows.push(await capture(arm, sample));
}

const metrics = Object.fromEntries(Object.keys(endpoints).map(arm => {
  const result = rows.filter(row => row.arm === arm);
  return [arm, { witnesses: [result.filter(row => row.matched === row.expected).length, result.length],
    assertions: [result.reduce((sum, row) => sum + row.matched, 0), result.reduce((sum, row) => sum + row.expected, 0)] }];
}));
console.log(JSON.stringify({ study: 'provider-backed public development witnesses',
  command: 'node scripts/evaluate-scope-witnesses.ts <baseline localhost URL> <guarded localhost URL> <baseline SHA> <guarded SHA>',
  settings, minimumStartGapMs: 4_051,
  sourceDigest: createHash('sha256').update(JSON.stringify(cases.map(({ id, source }) => ({ id, source })))).digest('hex'),
  metrics, rows }, null, 2));
