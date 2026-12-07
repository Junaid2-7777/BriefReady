import { execFileSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { appendFile, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import type { CandidateBatch, Review, ReviewError } from '../src/core/model.ts';
import type { AdaptionUsage } from '../src/server/adaption.ts';
import { normaliseBaseline, plainBaseline, strongBaseline, type Surfaces } from './public-benchmark-prompts.ts';

type Arm = 'product' | 'baseline';
type BlindSide = 'left' | 'right';
type Case = { id: string; source: string; family: string };
type Cases = { split: string; cases: Case[]; pairs: { base: string; variant: string }[] };
type Attempt = {
  status: 'ok' | 'timeout' | 'invalid' | 'unavailable' | 'empty';
  error: string | null;
  provider?: 'Adaption' | 'BriefReady';
  model: string | null;
  usage: AdaptionUsage | null;
  inferenceAttempts?: number;
  firstFailure?: string;
  finishReason: 'stop' | 'length' | null;
  surfaces?: Surfaces;
  native?: Review | string;
  candidates?: CandidateBatch;
};

const suiteFiles = {
  core: 'docs/07-execution/benchmark-cases.json',
  intake: 'docs/07-execution/model-development/intake-evaluation.json',
};
const arms: Arm[] = ['product', 'baseline'];

function sha256(text: Buffer | string) {
  return createHash('sha256').update(text).digest('hex');
}

function stableJson(value: unknown) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function randomOrder(seed: number) {
  let next = seed >>> 0;
  return () => {
    next = (Math.imul(next, 1664525) + 1013904223) >>> 0;
    return next >>> 31;
  };
}

function errorAttempt(code: string, usage: AdaptionUsage | null = null): Attempt {
  const status = code === 'timeout' ? 'timeout' : (code === 'provider_invalid_output' || code === 'verification_failed') ? 'invalid' : 'unavailable';
  return { status, error: code, model: null, usage, finishReason: null };
}

async function fileDigests(directory: string) {
  const entries = (await readdir(directory)).filter(name => name.endsWith('.ts')).sort();
  return Object.fromEntries(await Promise.all(entries.map(async name => {
    const path = `${directory}/${name}`;
    return [path, sha256(await readFile(path))];
  })));
}

function percentile(ordered: number[], p: number) {
  return ordered[Math.ceil(p * ordered.length) - 1] ?? null;
}

async function main() {
  const { values } = parseArgs({ options: {
    run: { type: 'boolean', default: false },
    help: { type: 'boolean', default: false },
    baseline: { type: 'string', default: 'strong' },
    repair: { type: 'boolean', default: false },
    case: { type: 'string', multiple: true, default: [] },
    suite: { type: 'string', default: 'core' },
    seed: { type: 'string', default: '675321' },
  } });
  if (values.help) {
    console.log('npm run eval:public -- [--run] [--suite core|intake] [--baseline none|plain|strong] [--repair] [--case ID ...] [--seed NUMBER]\nWithout --run, print the schedule without contacting Adaption. Use --repair with --baseline none to measure deployed recovery behavior. Paired comparisons use one provider attempt per arm. Live captures go in .evaluation/.');
    return;
  }
  if (!['none', 'plain', 'strong'].includes(values.baseline)) throw new TypeError('Use --baseline none, plain, or strong.');
  if (values.repair && values.baseline !== 'none') throw new TypeError('Use --repair with --baseline none. Paired comparisons record one provider attempt per arm.');
  const baseline = values.baseline === 'plain' ? plainBaseline : strongBaseline;
  const selectedArms: Arm[] = values.baseline === 'none' ? ['product'] : arms;
  const seed = Number(values.seed);
  if (!Number.isSafeInteger(seed) || seed < 0 || seed > 0xffffffff) throw new TypeError('Use an unsigned 32-bit integer for --seed.');
  if (values.suite !== 'core' && values.suite !== 'intake') throw new TypeError('Use --suite core or intake.');

  const caseBytes = await readFile(suiteFiles[values.suite]);
  const all = JSON.parse(caseBytes.toString()) as Cases;
  const selection = new Set(values.case);
  const unknown = [...selection].filter(id => !all.cases.some(item => item.id === id));
  if (unknown.length) throw new TypeError(`Unknown public case: ${unknown.join(', ')}`);
  const cases = selection.size ? all.cases.filter(item => selection.has(item.id)) : all.cases;
  const split = selection.size ? `${all.split}-subset` : all.split;
  const submittedCaseBytes = selection.size ? Buffer.from(stableJson({
    ...all,
    split,
    cases,
    pairs: all.pairs.filter(pair => selection.has(pair.base) && selection.has(pair.variant)),
  })) : caseBytes;
  const next = randomOrder(seed);
  const schedule = cases.map(item => {
    const sides: Record<Arm, BlindSide> = next() ? { product: 'left', baseline: 'right' } : { product: 'right', baseline: 'left' };
    const ordered = selectedArms.length === 2 && next() ? [...selectedArms].reverse() : selectedArms;
    return { item, sides, ordered };
  });

  if (!values.run) {
    console.log(stableJson({
      split,
      seed,
      baseline: values.baseline,
      cases: cases.map(({ id, family }) => ({ id, family })),
      plannedCalls: cases.length * selectedArms.length,
      maxInferenceCalls: cases.length * (values.repair ? 2 : selectedArms.length),
      execution: values.repair ? 'HTTP handler, one request at a time, one eligible provider repair'
        : `HTTP handler${values.baseline === 'none' ? '' : ' and Adaption prompt baseline'}, one at a time, zero retries`,
      live: false,
    }).trimEnd());
    return;
  }

  const { ADAPTION_CHAT_ENDPOINT, AdaptionError, adaptionConfig, completeAdaption, isObject } = await import('../src/server/adaption.ts');
  const { readJson } = await import('../src/server/json.ts');
  const { EXTRACTOR_FORMAT, EXTRACTOR_PROMPT, EXTRACTOR_VERSION, extractAdaption } = await import('../src/server/extract.ts');
  const { createApiHandler } = await import('../src/server/api.ts');
  const { derive, outputGroups } = await import('../src/core/projections.ts');
  const { apiKey, ...safeConfig } = adaptionConfig();
  if (!apiKey) throw new Error('ADAPTION_API_KEY is unavailable to the evaluation runner.');

  let capturedCandidates: CandidateBatch | undefined;
  const handleApi = createApiHandler({ allowRepair: values.repair, extract: async (...parameters) => {
    const extracted = await extractAdaption(...parameters);
    capturedCandidates = extracted.candidates;
    return extracted;
  } });

  async function runLocalProduct(source: string, revision: number): Promise<Attempt> {
    capturedCandidates = undefined;
    const response = await handleApi(new Request('https://briefready.invalid/api/reviews', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text: source, revision }),
      signal: AbortSignal.timeout(safeConfig.timeoutMs + 250),
    }));
    const body = await response.json() as { review?: Review; error?: ReviewError; meta?: {
      provider?: Attempt['provider']; model?: string | null; usage?: AdaptionUsage | null; attempts?: number; firstFailure?: string;
    } };
    const trace = { provider: body.meta?.provider, model: body.meta?.model ?? null,
      inferenceAttempts: body.meta?.attempts, firstFailure: body.meta?.firstFailure };
    if (!response.ok || !body.review) return { ...errorAttempt(body.error?.code ?? `http_${response.status}`, body.meta?.usage),
      ...trace, candidates: capturedCandidates };
    const review = body.review;
    const { lines, questions } = derive(review, {});
    const view = (surface: 'brief' | 'checklist') => outputGroups(lines, surface).flatMap(({ category, lines }) => lines.map(({ text }) => `[${category}] ${text}`));
    return { status: 'ok', error: null, ...trace, usage: body.meta?.usage ?? null, finishReason: trace.inferenceAttempts === 0 ? null : 'stop', native: review, candidates: capturedCandidates,
      surfaces: { brief: view('brief'), checklist: view('checklist'), questions: questions.map(({ text }) => text) } };
  }

  function baselineAttempt(content: string, model: string | null, usage: AdaptionUsage | null, finishReason: 'stop' | 'length'): Attempt {
    const surfaces = normaliseBaseline(content);
    const trace = { provider: 'Adaption' as const, inferenceAttempts: 1, model, finishReason };
    if (!surfaces.brief.length && !surfaces.checklist.length) {
      return { ...errorAttempt('empty_baseline', usage), ...trace, status: 'empty', native: content };
    }
    return { status: 'ok', error: null, usage, surfaces, native: content, ...trace };
  }

  async function truncatedContent(response: Response) {
    if (!response.ok) return null;
    const raw = await readJson(response, 256 * 1024);
    if (!isObject(raw) || !Array.isArray(raw.choices) || raw.choices.length !== 1) return null;
    const choice: unknown = raw.choices[0];
    if (!isObject(choice) || choice.finish_reason !== 'length' || !isObject(choice.message)) return null;
    const { content, refusal, tool_calls } = choice.message;
    if (typeof content !== 'string' || !content.trim() || refusal || (Array.isArray(tool_calls) && tool_calls.length)) return null;
    return { content, model: typeof raw.model === 'string' && /^[\w./:@-]{1,128}$/.test(raw.model) ? raw.model : safeConfig.model };
  }

  async function runBaseline(source: string): Promise<Attempt> {
    const observation: { capture?: Promise<Awaited<ReturnType<typeof truncatedContent>>> } = {};
    try {
      const { content, model, usage } = await completeAdaption([
        { role: 'system', content: baseline },
        { role: 'user', content: source },
      ], { ...safeConfig, apiKey }, { fetchImpl: async (input, init) => {
        const response = await fetch(input, init);
        if (response.ok) observation.capture = truncatedContent(response.clone()).catch(() => null);
        return response;
      } });
      return baselineAttempt(content, model, usage, 'stop');
    } catch (error) {
      if (error instanceof AdaptionError) {
        const partial = error.code === 'provider_invalid_output' ? await observation.capture : null;
        return partial ? baselineAttempt(partial.content, partial.model, error.usage, 'length')
          : { ...errorAttempt(error.code, error.usage), provider: 'Adaption', inferenceAttempts: 1 };
      }
      throw error;
    }
  }

  const runId = `development-${new Date().toISOString().slice(0, 10)}-${randomUUID().slice(0, 8)}`;
  const directory = resolve('.evaluation', runId);
  await mkdir(directory, { recursive: true });
  const armMap = {
    run_id: runId,
    case_manifest_sha256: sha256(submittedCaseBytes),
    cases: Object.fromEntries(schedule.map(({ item, sides }) => [item.id, Object.fromEntries(selectedArms.map(arm => [arm, { blind_arm: sides[arm], output_ref: null as string | null }]))])),
  };
  const assignment = stableJson(armMap);
  const manifest = {
    run_id: runId,
    split,
    startsWithColdProcess: true,
    scope: 'In-process HTTP route. Browser and public deployment timings are separate.',
    revision: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
    dirty: Boolean(execFileSync('git', ['status', '--porcelain', '--', 'src'], { encoding: 'utf8' }).trim()),
    digests: { ...await fileDigests('src/core'), ...await fileDigests('src/server'), ...await fileDigests('scripts') },
    caseManifestSha256: armMap.case_manifest_sha256,
    assignmentSha256: sha256(assignment),
    seed,
    planned: Object.fromEntries(selectedArms.map(arm => [arm, cases.length])),
    frozeAt: new Date().toISOString(),
    provider: { endpoint: ADAPTION_CHAT_ENDPOINT, ...safeConfig, temperature: 0, store: false, maxAttempts: 1 },
    product: { promptSha256: sha256(EXTRACTOR_PROMPT), schemaSha256: sha256(stableJson(EXTRACTOR_FORMAT)),
      extractor: EXTRACTOR_VERSION, maxAttempts: values.repair ? 2 : 1 },
    baseline: values.baseline === 'none' ? null : { version: `${values.baseline}-v1`, promptSha256: sha256(baseline), capturePolicy: 'Retain substantive material on a length-limited completion' },
    grading: 'Collection only. Review blind outputs against cases.json before reading the arm map or native traces.',
  };
  await Promise.all([
    writeFile(resolve(directory, 'manifest.json'), stableJson(manifest)),
    writeFile(resolve(directory, 'cases.json'), submittedCaseBytes),
    writeFile(resolve(directory, 'assignment.private.json'), assignment),
    writeFile(resolve(directory, 'arm-map.private.json'), assignment),
    ...(manifest.baseline ? [writeFile(resolve(directory, 'baseline.txt'), `${baseline}\n`)] : []),
  ]);
  console.log(`Live ${split} run: ${runId}`);

  const attempts: { arm: Arm; status: Attempt['status']; elapsedMs: number; inferenceAttempts?: number }[] = [];
  let interrupted: string | null = null;
  let busy = 0;
  for (const [index, { item, ordered }] of schedule.entries()) {
    if (interrupted) break;
    for (const arm of ordered) {
      const startedAt = new Date().toISOString();
      const start = performance.now();
      const result = arm === 'product' ? await runLocalProduct(item.source, index + 1) : await runBaseline(item.source);
      const elapsedMs = Math.round(performance.now() - start);
      const { surfaces, native, candidates, ...detail } = result;
      const slot = armMap.cases[item.id][arm];
      const outputRef = surfaces ? `capture-${randomUUID()}` : null;
      const capture = { case_id: item.id, blind_arm: slot.blind_arm, output_ref: outputRef, status: detail.status, surfaces: surfaces ?? null };
      await appendFile(resolve(directory, 'blind-outputs.jsonl'), `${JSON.stringify(capture)}\n`);
      slot.output_ref = outputRef;
      await writeFile(resolve(directory, 'arm-map.private.json'), stableJson(armMap));
      await appendFile(resolve(directory, 'attempts.private.jsonl'), `${JSON.stringify({ caseId: item.id, arm, attempt: 1, startedAt,
        finishedAt: new Date().toISOString(), elapsedMs, firstProcessCall: !attempts.length, ...detail })}\n`);
      if (native || candidates) await appendFile(resolve(directory, 'native.private.jsonl'), `${JSON.stringify({ caseId: item.id, arm, outputRef, native, candidates })}\n`);
      if (arm === 'product' && native && typeof native !== 'string') {
        const applicable = native.records.filter(record => ['confirmed', 'unclear', 'missing'].includes(record.status));
        const defects = applicable.flatMap(({ id, status, evidence }) => {
          if (status === 'missing') return evidence === null ? [] : [id];
          if (!evidence || !evidence.quote || evidence.sourceId !== native.source.id || evidence.clauseStart < 0
            || evidence.clauseStart > evidence.start || evidence.end > evidence.clauseEnd || evidence.clauseEnd > native.source.text.length
            || evidence.end <= evidence.start || native.source.text.slice(evidence.start, evidence.end) !== evidence.quote) return [id];
          return [];
        });
        const check = { checkId: 'EV-01-mechanical', caseId: item.id, outputRef, status: defects.length ? 'fail' : 'pass',
          inspected: applicable.length, confirmed: applicable.filter(record => record.status === 'confirmed').length, defects };
        await appendFile(resolve(directory, 'checks.private.jsonl'), `${JSON.stringify(check)}\n`);
      }
      attempts.push({ arm, status: detail.status, elapsedMs, inferenceAttempts: detail.inferenceAttempts });
      const repair = detail.inferenceAttempts === 2 ? ` after repair (${detail.firstFailure})` : '';
      console.log(`${item.id} ${arm} ${detail.status} ${elapsedMs}ms${detail.error ? ` ${detail.error}` : ''}${repair}`);
      busy = detail.error === 'provider_busy' ? busy + 1 : 0;
      if (busy >= 2 || detail.error === 'provider_quota' || detail.error === 'not_configured') {
        interrupted = detail.error;
        break;
      }
    }
  }

  const totals = Object.fromEntries(selectedArms.map(arm => {
    const rows = attempts.filter(attempt => attempt.arm === arm);
    const times = (status: 'ok' | 'failed') => rows.filter(attempt => (attempt.status === 'ok') === (status === 'ok')).map(attempt => attempt.elapsedMs).sort((a, b) => a - b);
    const ok = times('ok');
    const failures = times('failed');
    return [arm, { scheduled: cases.length, attempted: rows.length, complete: ok.length,
      ...(arm === 'product' && {
        completedWithoutInference: rows.filter(row => row.status === 'ok' && row.inferenceAttempts === 0).length,
        completeOnFirstInference: rows.filter(row => row.status === 'ok' && row.inferenceAttempts === 1).length,
        repaired: rows.filter(row => row.status === 'ok' && row.inferenceAttempts === 2).length,
      }),
      inferenceAttempts: rows.reduce((total, row) => total + (row.inferenceAttempts ?? 0), 0),
      successLatencyMs: { p50: percentile(ok, .50), p95: percentile(ok, .95) },
      failureLatencyMs: { p50: percentile(failures, .50), p95: percentile(failures, .95) } }];
  }));
  const finished = { runId, completedAt: new Date().toISOString(), interrupted, totals, captureMapSha256: sha256(stableJson(armMap)) };
  await writeFile(resolve(directory, 'capture-summary.json'), stableJson(finished));
  console.log(stableJson(finished).trimEnd());
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'The evaluation stopped unexpectedly.');
  process.exitCode = 1;
});
