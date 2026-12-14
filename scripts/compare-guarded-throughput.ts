import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { CandidateRecord, Review, Source } from '../src/core/model.ts';
import { candidate } from '../tests/fixtures/candidates.ts';

const checkouts = process.argv.slice(2);
if (checkouts.length !== 2) throw new Error('Pass the baseline and candidate checkout paths.');
const model = 'glm-5.3-flash';
const work = (id: string, quote: string, type: CandidateRecord['type'] = 'deliverable',
  commitment: CandidateRecord['commitment'] = 'required') => candidate({ id, statement: quote, quote, type, commitment });
const closure = (quote = 'This is the whole job.') => work('end', quote, 'constraint');

const closed = [
  [work('task', 'Prepare an A5 handout using our supplied icon pack.'), work('delivery', 'Deliver the print PDF on Monday.'), closure()],
  [work('task', 'Export the gate ledger as TSV with no vendor emails.'), work('input', 'We will provide the approved columns.', 'responsibility'),
    work('exclusion', 'No PDF copy.', 'exclusion', 'excluded'), closure('This is the complete request.')],
  [work('task', 'Draw the reception plan at 1:50 using the issued measurements.'), closure()],
  [work('task', 'Install the replacement panel in room 24.'), work('limit', 'Leave the ventilation system unchanged.', 'exclusion', 'excluded'), closure()],
  [work('task', 'Print 200 A5 flyers from the supplied template.'), closure()],
  [work('task', 'Write a Python script that converts the inventory CSV to JSON.'), closure('This is the complete request')],
];
const stable = [work('publish', 'Publish the gate roster.'), work('supply', 'We will send the signed roster.', 'responsibility'),
  work('privacy', 'Do not include phone numbers.', 'exclusion', 'excluded')];
const faults = [['collision', 'collision', 'privacy'], ['publish roster', 'supply', 'privacy'], ['record-1', 'record-1', 'record-3']];

async function load(checkout: string) {
  const git = (...args: string[]) => execFileSync('git', args, { cwd: checkout, encoding: 'utf8' }).trim();
  if (git('status', '--porcelain', '--', 'src')) throw new Error(`Use committed source in ${checkout}.`);
  const file = (path: string) => pathToFileURL(resolve(checkout, path)).href;
  const { createApiHandler } = await import(file('src/server/api.ts')) as typeof import('../src/server/api.ts');
  const { extractAdaption } = await import(file('src/server/extract.ts')) as typeof import('../src/server/extract.ts');
  const { derive, serializeOutput } = await import(file('src/core/projections.ts')) as typeof import('../src/core/projections.ts');
  const { assessGuardedRequest } = await import(file('src/core/guarded-request-intake.ts')) as typeof import('../src/core/guarded-request-intake.ts');

  async function replay(clean: CandidateRecord[], initial = clean) {
    const text = clean.map(record => record.quote).join('\r\n');
    let calls = 0;
    const api = createApiHandler({ env: { ADAPTION_API_KEY: 'synthetic-test-key', BRIEFREADY_INTAKE: 'guarded' },
      extract: (source, config, options) => extractAdaption(source, config, { ...options, fetchImpl: async () => {
        const content = JSON.stringify({ records: ++calls === 1 ? initial : clean });
        return Response.json({ model, choices: [{ finish_reason: 'stop', message: { content } }] });
      } }),
    });
    const response = await api(new Request('https://briefready.example/api/reviews', { method: 'POST',
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, revision: 1, intake: 'v1' }),
    }));
    assert.equal(response.status, 200);
    const { review } = await response.json() as { review: Review };
    const { lines, questions } = derive(review, {});
    const evidence = review.records.map(record => record.evidence?.quote);
    const quoteParity = evidence.length === clean.length && clean.every((item, i) => item.quote === evidence[i]);
    const categories = { deliverable: 'Builder tasks', exclusion: 'Exclusions', responsibility: 'Client inputs', constraint: 'Constraints' };
    const semanticParity = clean.every((item, i) => item.type in categories &&
      lines.some(line => line.recordId === review.records[i]?.id && line.category === categories[item.type as keyof typeof categories]));
    return { calls, complete: quoteParity && semanticParity && !questions.length, evidence,
      brief: serializeOutput(lines, 'brief'), checklist: serializeOutput(lines, 'checklist') };
  }

  return { commit: git('rev-parse', 'HEAD'), replay, assessGuardedRequest };
}

const [baseline, revised] = await Promise.all(checkouts.map(load));
const corpus = JSON.parse(readFileSync('benchmarks/corpus/v3/development.json', 'utf8')) as { cases: { id: string; source: string }[] };
const sources = corpus.cases.map(({ id, source }): Source => ({ id, text: source, revision: 1, kind: 'request' }));
for (const source of sources) assert.deepEqual(baseline.assessGuardedRequest(source), revised.assessGuardedRequest(source));

const timedBatch = (arm: typeof baseline) => {
  const started = performance.now();
  for (let repeat = 0; repeat < 10; repeat++) for (const source of sources) arm.assessGuardedRequest(source);
  return performance.now() - started;
};
const timing = new Map([[baseline, [] as number[]], [revised, [] as number[]]]);
for (let run = 0; run < 30; run++) {
  for (const arm of run % 2 ? [revised, baseline] : [baseline, revised]) {
    const elapsed = timedBatch(arm);
    if (run >= 5) timing.get(arm)!.push(elapsed);
  }
}

async function collect(arm: typeof baseline) {
  const jobs = await Promise.all(closed.map(records => arm.replay(records)));
  const repairs = await Promise.all(faults.map(ids => {
    const malformed = stable.map((record, i) => ({ ...record, id: ids[i] }));
    return arm.replay(stable, malformed);
  }));
  const samples = timing.get(arm)!.sort((a, b) => a - b);
  const percentile = (p: number) => Math.round(samples[Math.ceil(p * samples.length) - 1] * 100) / 100;
  return { jobs, repairs, summary: { commit: arm.commit, completeClosed: jobs.filter(job => job.complete).length,
    closedExtractionCalls: jobs.reduce((sum, job) => sum + job.calls, 0), advisoryExtractionCalls: repairs.reduce((sum, job) => sum + job.calls, 0),
    localBatchMs: { p50: percentile(.5), p95: percentile(.95) } } };
}

const [before, after] = await Promise.all([collect(baseline), collect(revised)]);
const render = ({ evidence, brief, checklist }: (typeof before.repairs)[number]) => ({ evidence, brief, checklist });
const matchingAdvisoryOutputs = before.repairs.filter((result, i) => JSON.stringify(render(result)) === JSON.stringify(render(after.repairs[i]))).length;
console.log(JSON.stringify({
  study: 'Fixed synthetic guarded throughput controls',
  scope: 'Local deterministic routing and injected provider replies. Batch timing excludes HTTP, deployment and remote model work.',
  closedCases: closed.length, advisoryCases: faults.length, matchingAdvisoryOutputs,
  routingParity: sources.length, routingBatchSize: 10 * sources.length, measuredBatches: 25,
  arms: { baseline: before.summary, candidate: after.summary },
}, null, 2));
