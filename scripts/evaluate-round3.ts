import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Review } from '../src/core/model.ts';

const [r2Root, output = '.evaluation/r3-development/capture.json', r2Url = 'http://127.0.0.1:4173', r3Url = 'http://127.0.0.1:4174'] = process.argv.slice(2);
if (!r2Root) throw new Error('Usage: node scripts/evaluate-round3.ts <R2 checkout> [output] [R2 origin] [R3 origin]');
const fixture = readFileSync('benchmarks/corpus/v2/sample.json');
const { cases }: { cases: { id: string; source: string; intake: string }[] } = JSON.parse(fixture.toString('utf8'));
const arms = await Promise.all([r2Root, '.'].map(async (root, i) => {
  const origin = [r2Url, r3Url][i];
  const projection: typeof import('../src/core/projections.ts') = await import(pathToFileURL(resolve(root, 'src/core/projections.ts')).href);
  const health = await fetch(new URL('/api/health', origin), { signal: AbortSignal.timeout(10_000) });
  if (!health.ok) throw new Error(`Unable to preflight ${origin}`);
  return { id: i === 0 ? 'R2' : 'R3', origin, projection, health: await health.json() };
}));

async function attempt(arm: typeof arms[number], item: typeof cases[number], revision: number) {
  const start = performance.now();
  const basis = { case: item.id, goldIntake: item.intake, arm: arm.id };
  try {
    const response = await fetch(new URL('/api/reviews', arm.origin), {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(58_000),
      body: JSON.stringify({ text: item.source, revision, ...(arm.id === 'R3' ? { intake: 'v1' } : {}) }),
    });
    const body = await response.json();
    const durationMs = Math.round(performance.now() - start);
    if (!response.ok) return { ...basis, durationMs, outcome: 'error', status: response.status,
      code: body.error?.code ?? 'invalid-error', meta: body.meta ?? null };
    if (arm.id === 'R3' && body.outcome === 'held' && body.source?.text === item.source && body.source.revision === revision) {
      return { ...basis, durationMs, outcome: 'held', intake: body.intake, meta: body.meta, source: body.source };
    }
    const review = body.review as Review | undefined;
    if (arm.id === 'R3' && body.outcome !== 'reviewed' ||
      !review || review.source.text !== item.source || review.source.revision !== revision) {
      return { ...basis, durationMs, outcome: 'error', code: 'invalid-response' };
    }
    const { lines, questions } = arm.projection.derive(review, {});
    const evidence = review.records.flatMap((record) => record.evidence ?? []);
    const exactSpans = evidence.filter((span) => span.sourceId === review.source.id && span.clauseStart >= 0 &&
      span.start >= span.clauseStart && span.end > span.start && span.clauseEnd >= span.end &&
      span.clauseEnd <= item.source.length && item.source.slice(span.start, span.end) === span.quote).length;
    return { ...basis, durationMs, outcome: 'reviewed', intake: body.intake ?? null, meta: body.meta, review,
      brief: arm.projection.serializeOutput(lines, 'brief'), checklist: arm.projection.serializeOutput(lines, 'checklist'),
      questions: arm.projection.serializeQuestions(questions), evidence: { exactSpans, total: evidence.length } };
  } catch (error) {
    return { ...basis, durationMs: Math.round(performance.now() - start), outcome: 'error',
      code: error instanceof Error ? error.name : 'unknown-transport-error' };
  }
}

const started = new Date().toISOString();
const rows = [];
for (const [i, item] of cases.entries()) {
  const order = i % 2 === 0 ? arms : arms.toReversed();
  for (const arm of order) {
    const row = await attempt(arm, item, i + 1);
    rows.push(row);
    console.log(row.case, row.arm, row.outcome, row.durationMs);
  }
}
mkdirSync(dirname(output), { recursive: true });
writeFileSync(output, JSON.stringify({
  started, node: process.version, transport: 'serial HTTP, alternating arm order, no harness retry', visibility: 'public development',
  caseDigest: createHash('sha256').update(fixture).digest('hex'),
  arms: arms.map(({ id, health }) => ({ id, health })), rows,
}, null, 2) + '\n', { flag: 'wx' });
