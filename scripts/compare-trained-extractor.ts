import { execFileSync } from 'node:child_process';
import { createHash, randomInt } from 'node:crypto';
import { appendFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import type { CandidateBatch, Review, ReviewError } from '../src/core/model.ts';
import { derive, outputGroups, serializeOutput, serializeQuestions } from '../src/core/projections.ts';
import { ADAPTION_CHAT_ENDPOINT, adaptionConfig, type AdaptionUsage } from '../src/server/adaption.ts';
import { createApiHandler } from '../src/server/api.ts';
import { EXTRACTOR_FORMAT, EXTRACTOR_PROMPT, EXTRACTOR_VERSION, extractAdaption, type RepairReason } from '../src/server/extract.ts';
import { readJson } from '../src/server/json.ts';

const directory = resolve('.evaluation/adaption-training-v1/benchmark');
const data = resolve('docs/07-execution');
const incumbentModel = 'glm-5.3-flash';
const localKey = 'loopback-placeholder';
const shortIds = ['001', '021', '053', '066'].map(suffix => `SHORT-CHALLENGE-${suffix}`);
const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');
const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

type Arm = 'incumbent' | 'challenger';
type Case = { id: string; family: string; source: string };
type Side = 'A' | 'B';
type Metadata = {
  provider: string;
  model: string | null;
  usage: AdaptionUsage | null;
  attempts: number;
  durationMs: number;
  firstFailure?: RepairReason;
};
type Reply = { review?: Review; error?: ReviewError; meta?: Metadata };

function presentation(reply: Reply) {
  if (!reply.review) return { status: 'failed', review: null, exports: null };
  const { source, records } = reply.review;
  const { lines, questions } = derive(reply.review, {});
  const view = (surface: 'brief' | 'checklist') =>
    outputGroups(lines, surface).flatMap(group => group.lines.map(line => `[${group.category}] ${line.text}`));
  const alternatives = records.flatMap(record => record.decision?.alternatives ?? []);
  return {
    status: 'ok',
    review: { source, records, alternatives },
    exports: { brief: view('brief'), checklist: view('checklist'), questions: questions.map(question => question.text) },
  };
}

function withClipboard(result: ReturnType<typeof presentation>) {
  if (!result.review) return { ...result, clipboard: null };
  const { lines, questions } = derive(result.review, {});
  return {
    ...result,
    clipboard: {
      brief: serializeOutput(lines, 'brief'),
      checklist: serializeOutput(lines, 'checklist'),
      questions: serializeQuestions(questions),
    },
  };
}

function endpointFrom(value: string) {
  const url = new URL(value);
  if (url.protocol !== 'http:' || url.hostname !== '127.0.0.1' || url.username || url.password
    || url.search || url.hash || url.pathname !== '/v1/chat/completions') {
    throw new Error('Use a loopback HTTP URL such as http://127.0.0.1:8080/v1/chat/completions.');
  }
  return url;
}

function providerRequest(input: RequestInfo | URL, init: RequestInit | undefined, endpoint: URL | undefined, trainingLayout: boolean) {
  if (!endpoint) return fetch(input, init);
  if (String(input) !== ADAPTION_CHAT_ENDPOINT || typeof init?.body !== 'string') {
    throw new Error('Unexpected completion request.');
  }
  const { max_completion_tokens, reasoning_effort, ...request } = JSON.parse(init.body);
  if (reasoning_effort !== 'none') throw new Error('The paired run requires non-reasoning completions.');
  if (trainingLayout) {
    const [instruction, clientRequest] = request.messages;
    if (request.messages.length !== 2 || instruction.role !== 'system' || clientRequest.role !== 'user') {
      throw new Error('The training layout expects the two production messages.');
    }
    request.messages = [{ role: 'user', content: `${instruction.content}\n\n${clientRequest.content}` }];
  }
  return fetch(endpoint, {
    ...init,
    headers: { 'content-type': 'application/json' },
    redirect: 'error',
    body: JSON.stringify({ ...request, max_tokens: max_completion_tokens, chat_template_kwargs: { enable_thinking: false } }),
  });
}

function percentile(values: number[], quantile: number) {
  return values.sort((a, b) => a - b)[Math.ceil(values.length * quantile) - 1] ?? null;
}

type Capture = {
  caseId: string;
  route: 'local' | 'provider';
  result: ReturnType<typeof presentation>;
  elapsedMs: number;
  httpStatus: number;
  metadata: Metadata | null;
  error: ReviewError | null;
  inference: { repairReason: RepairReason | null; candidates: CandidateBatch | null; response: unknown }[];
};

async function readCases(): Promise<Case[]> {
  const inputs = await Promise.all([
    'benchmark-cases.json',
    'model-development/intake-evaluation.json',
    'model-development/expansion/short-challenge.json',
  ].map(async name => JSON.parse(await readFile(resolve(data, name), 'utf8')) as { cases: Case[] }));
  const cases = [...inputs[0].cases, ...inputs[1].cases, ...inputs[2].cases.filter(item => shortIds.includes(item.id))]
    .map(({ id, family, source }) => ({ id, family, source }));
  if (cases.length !== 36 || new Set(cases.map(item => item.id)).size !== cases.length) {
    throw new Error('The registered 36-case study set has changed.');
  }
  return cases;
}

async function readCaptures(out: string, arm: Arm, cases: Case[]) {
  const raw = await readFile(resolve(out, `${arm}.private.jsonl`), 'utf8');
  const captures = raw.trim().split('\n').map(line => JSON.parse(line) as Capture);
  const rows = new Map(captures.map(capture => [capture.caseId, capture]));
  if (captures.length !== cases.length || rows.size !== cases.length || cases.some(item => !rows.has(item.id))) {
    throw new Error(`Incomplete ${arm} capture.`);
  }
  return rows;
}

async function capture(arm: Arm, cases: Case[], endpoint: URL | undefined, model: string, out: string, repairFailures: boolean, trainingLayout: boolean,
  afterCapture?: (row: Capture) => Promise<void>) {
  const env = {
    ADAPTION_API_KEY: endpoint ? localKey : process.env.ADAPTION_API_KEY,
    ADAPTION_MODEL: model,
    ADAPTION_REASONING_EFFORT: 'none',
    BRIEFREADY_MAX_REVIEWS_PER_CLIENT_PER_MINUTE: '60',
  };
  const { apiKey, ...config } = adaptionConfig(env);
  if (!apiKey || config.model !== model) throw new Error('A valid model and provider configuration are required.');

  const address = endpoint?.origin ?? ADAPTION_CHAT_ENDPOINT;
  const promptLayout = trainingLayout ? 'single-user-training-prompt' : 'system-and-user';
  const primary = repairFailures ? await readCaptures(out, arm, cases) : null;
  if (primary) {
    const original = JSON.parse(await readFile(resolve(out, `${arm}-summary.private.json`), 'utf8')) as {
      config: typeof config; endpoint: string; promptLayout?: string;
    };
    if (json(original.config) !== json(config) || original.endpoint !== address) {
      throw new Error('Repair replays must reuse the model and endpoint from the primary arm.');
    }
    // Receipts from before the training-layout experiment used separate system and user messages.
    if ((original.promptLayout ?? 'system-and-user') !== promptLayout) {
      throw new Error('Repair replays must reuse the prompt layout from the primary arm. Check --training-layout.');
    }
  }
  const name = repairFailures ? `${arm}-repair` : arm;
  const path = resolve(out, `${name}.private.jsonl`);
  const receipt = resolve(out, `${name}-summary.private.json`);
  await writeFile(path, '', { flag: 'wx' });
  let traces: { repairReason: RepairReason | null; candidates: CandidateBatch | null; response: Promise<unknown> | null }[];
  const handle = createApiHandler({
    env,
    allowRepair: repairFailures,
    extract: async (source, settings, options) => {
      const trace: typeof traces[number] = { repairReason: options?.repairReason ?? null, candidates: null, response: null };
      traces.push(trace);
      const extracted = await extractAdaption(source, settings, {
        ...options,
        fetchImpl: async (input, init) => {
          const response = await providerRequest(input, init, endpoint, trainingLayout);
          trace.response = response.ok
            ? readJson(response.clone(), 256 * 1024, init?.signal ?? undefined).catch(() => null)
            : Promise.resolve({ status: response.status });
          return response;
        },
      });
      trace.candidates = extracted.candidates;
      return extracted;
    },
  });
  const rows: Capture[] = [];
  for (const [index, { id, source }] of cases.entries()) {
    if (primary && primary.get(id)?.result.status !== 'failed') continue;
    traces = [];
    const start = performance.now();
    const response = await handle(new Request('https://briefready.invalid/api/reviews', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text: source, revision: index + 1 }),
    }));
    const reply = await response.json() as Reply;
    const row: Capture = {
      caseId: id,
      route: traces.length || reply.meta?.provider !== 'BriefReady' ? 'provider' : 'local',
      result: presentation(reply),
      elapsedMs: Math.round(performance.now() - start),
      httpStatus: response.status,
      metadata: reply.meta ?? null,
      error: reply.error ?? null,
      inference: await Promise.all(traces.map(async trace => ({ ...trace, response: await trace.response }))),
    };
    rows.push(row);
    await appendFile(path, `${JSON.stringify(row)}\n`);
    await afterCapture?.(row);
    console.log(`${id} ${row.route} ${row.error?.code ?? row.result.status} ${row.elapsedMs}ms`);
  }
  const local = rows.filter(row => row.route === 'local');
  const provider = rows.filter(row => row.route === 'provider');
  const ok = provider.filter(row => row.result.status === 'ok');
  const latencies = provider.map(row => row.elapsedMs);
  const failures: Record<string, number> = {};
  for (const { error } of provider) {
    if (error) failures[error.code] = (failures[error.code] ?? 0) + 1;
  }
  const summary = {
    arm, config, endpoint: address, rows: rows.length, repairFailures,
    promptLayout,
    local: { total: local.length, successful: local.filter(row => row.result.status === 'ok').length },
    provider: { total: provider.length, successful: ok.length, failures,
      latencyMs: { p50: percentile(latencies, .5), p95: percentile(latencies, .95) } },
    completedAt: new Date().toISOString(),
  };
  await writeFile(receipt, json(summary), { flag: 'wx' });
  console.log(json(summary).trimEnd());
}

type Assignment = Record<string, Record<Side, Arm>>;

async function frozenAssignment(cases: Case[], out: string): Promise<Assignment> {
  const path = resolve(out, 'arm-map.private.json');
  const proposed: Assignment = Object.fromEntries(cases.map(({ id }) => [
    id, randomInt(2) ? { A: 'challenger', B: 'incumbent' } : { A: 'incumbent', B: 'challenger' },
  ]));
  try {
    await writeFile(path, json(proposed), { flag: 'wx' });
    return proposed;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
  }
  const frozen = JSON.parse(await readFile(path, 'utf8')) as Assignment;
  if (Object.keys(frozen).length !== cases.length || cases.some(({ id }) => {
    const { A, B } = frozen[id] ?? {};
    return (A !== 'incumbent' || B !== 'challenger') && (A !== 'challenger' || B !== 'incumbent');
  })) throw new Error('Invalid frozen arm map.');
  return frozen;
}

async function blind(cases: Case[], out: string, assignment: Assignment) {
  const [incumbent, challenger] = await Promise.all([
    readCaptures(out, 'incumbent', cases), readCaptures(out, 'challenger', cases),
  ]);
  const rows = cases.map(item => blindPair(item, incumbent.get(item.id)!, challenger.get(item.id)!, assignment));
  await writeFile(resolve(out, 'blind-reviews.jsonl'), `${rows.map(row => JSON.stringify(row)).join('\n')}\n`, { flag: 'wx' });
  console.log(`Prepared ${rows.length} blind pairs in ${out}.`);
}

function blindPair({ id, source }: Case, left: Capture, right: Capture, assignment: Assignment) {
  if (left.route !== right.route) throw new Error(`Unmatched route for ${id}.`);
  for (const capture of [left, right]) {
    if (capture.result.review && capture.result.review.source.text !== source) {
      throw new Error(`Source mismatch for ${id}.`);
    }
  }
  const flip = assignment[id].A === 'challenger';
  return { case_id: id, source, route: left.route,
    A: withClipboard(flip ? right.result : left.result), B: withClipboard(flip ? left.result : right.result) };
}

async function pairPreview(cases: Case[], out: string, assignment: Assignment) {
  const incumbent = await readCaptures(out, 'incumbent', cases);
  const byId = new Map(cases.map(item => [item.id, item]));
  const path = resolve(out, 'blind-in-progress.jsonl');
  await writeFile(path, '', { flag: 'wx' });
  return async (row: Capture) => {
    const pair = blindPair(byId.get(row.caseId)!, incumbent.get(row.caseId)!, row, assignment);
    await appendFile(path, `${JSON.stringify(pair)}\n`);
  };
}

async function main() {
  const { values } = parseArgs({ options: {
    arm: { type: 'string' },
    endpoint: { type: 'string' },
    model: { type: 'string' },
    out: { type: 'string' },
    'repair-failures': { type: 'boolean', default: false },
    'training-layout': { type: 'boolean', default: false },
    help: { type: 'boolean', default: false },
  } });
  if (values.help) {
    console.log([
      'node --env-file-if-exists=.env scripts/compare-trained-extractor.ts --arm incumbent',
      'node scripts/compare-trained-extractor.ts --arm challenger --endpoint http://127.0.0.1:8080/v1/chat/completions --model MODEL_ID',
      'node scripts/compare-trained-extractor.ts --arm blind',
      'Pass the same --out DIRECTORY for all arms. Use a new output directory after a checkout or commit.',
      'The challenger publishes completed pairs to blind-in-progress.jsonl. The blind arm verifies and writes the full set.',
      'Add --repair-failures to a completed arm to replay its failed rows with the normal product recovery policy.',
      'Use --training-layout on a separate challenger capture to concatenate the production messages as one user message, matching the training data.',
    ].join('\n'));
    return;
  }
  const arm = values.arm;
  if (arm !== 'incumbent' && arm !== 'challenger' && arm !== 'blind') {
    throw new Error('Specify --arm incumbent, --arm challenger --endpoint URL --model ID, or --arm blind.');
  }
  if (arm === 'challenger' ? !values.endpoint || !values.model?.trim() : values.endpoint || values.model) {
    throw new Error('Supply --endpoint and --model for the challenger arm.');
  }
  if (arm === 'blind' && values['repair-failures']) throw new Error('Repair replays require a model arm.');
  if (arm !== 'challenger' && values['training-layout']) throw new Error('The training layout applies only to a loopback challenger.');
  if (execFileSync('git', ['status', '--porcelain', '--', 'src/core', 'src/server'], { encoding: 'utf8' }).trim()) {
    throw new Error('The shared application files must match the Git revision recorded for the run.');
  }
  const endpoint = values.endpoint ? endpointFrom(values.endpoint) : undefined;
  const out = resolve(values.out ?? directory);
  const cases = await readCases();
  const manifest = json({
    split: 'Public synthetic development cases',
    revision: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
    extractor: EXTRACTOR_VERSION,
    promptSha256: sha256(EXTRACTOR_PROMPT),
    schemaSha256: sha256(json(EXTRACTOR_FORMAT)),
    casesSha256: sha256(json(cases)),
    cases: cases.map(({ id, family }) => ({ id, family })),
    policy: 'Shared application route and verifier. One inference attempt for provider rows. Local bypass reported separately.',
  });
  const manifestPath = resolve(out, 'manifest.json');
  if (arm === 'incumbent' && !values['repair-failures']) {
    await mkdir(out, { recursive: true });
    await writeFile(manifestPath, manifest, { flag: 'wx' });
  } else if (await readFile(manifestPath, 'utf8') !== manifest) {
    throw new Error('The registered revision, prompt, schema, or cases differ from the incumbent run.');
  }
  const assignment = await frozenAssignment(cases, out);
  if (arm === 'blind') await blind(cases, out, assignment);
  else {
    const preview = arm === 'challenger' && !values['repair-failures'] ? await pairPreview(cases, out, assignment) : undefined;
    await capture(arm, cases, endpoint, values.model ?? incumbentModel, out, values['repair-failures'], values['training-layout'], preview);
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'The comparison stopped unexpectedly.');
  process.exitCode = 1;
});
