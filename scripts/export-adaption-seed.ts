import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import type { CandidateRecord, Source } from '../src/core/model.ts';
import { verifyRecord } from '../src/core/verify.ts';
import { EXTRACTOR_PROMPT, EXTRACTOR_VERSION, parseCandidates } from '../src/server/extract.ts';

type SeedRecord = Partial<CandidateRecord> & Pick<CandidateRecord, 'id' | 'type' | 'statement' | 'commitment' | 'reason'>;
type Seed = { origin: 'synthetic'; cases: { id: string; family: string; source: string; records: SeedRecord[] }[] };
type Evaluation = { cases: { id: string; origin: string; family: string; source: string }[] };

const directory = new URL('../docs/07-execution/model-development/', import.meta.url);
const normalizeSource = (source: string) => source.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

async function main() {
  const { values } = parseArgs({ options: { out: { type: 'string' } } });
  const [seedText, evaluationText, developmentText] = await Promise.all([
    readFile(new URL('training-seed.json', directory), 'utf8'),
    readFile(new URL('intake-evaluation.json', directory), 'utf8'),
    readFile(new URL('../benchmark-cases.json', directory), 'utf8'),
  ]);
  const seed = JSON.parse(seedText) as Seed;
  const evaluation = JSON.parse(evaluationText) as Evaluation;
  const development = JSON.parse(developmentText) as Evaluation;
  if (seed.origin !== 'synthetic' || !seed.cases.length || !evaluation.cases.length || evaluation.cases.some((item) => item.origin !== 'synthetic')) {
    throw new Error('The training seed and intake evaluation must be nonempty and entirely synthetic.');
  }

  const evaluationFamilies = new Set(evaluation.cases.map((item) => item.family));
  const reservedIds = new Set([...evaluation.cases, ...development.cases].map((item) => item.id));
  const reservedSources = new Set([...evaluation.cases, ...development.cases].map((item) => normalizeSource(item.source)));
  const rows = seed.cases.map((item) => {
    const normalized = normalizeSource(item.source);
    if (!normalized || reservedIds.has(item.id) || reservedSources.has(normalized) || evaluationFamilies.has(item.family)) {
      throw new Error(`${item.id} overlaps another example or an intake evaluation family.`);
    }
    reservedIds.add(item.id);
    reservedSources.add(normalized);

    const records: CandidateRecord[] = item.records.map((record) => ({
      quote: null, actor: null, quantity: null, phase: null, guard: null, field: null, question: null,
      affects: [], alternatives: [], ...record, context: record.context ?? record.quote ?? null,
    }));
    const completion = JSON.stringify({ records });
    try {
      const batch = parseCandidates(completion);
      for (const record of records) {
        if (record.commitment === 'missing') {
          if (record.quote || record.context || !record.field || !record.question || record.alternatives.length) {
            throw new Error(`${record.id} needs a field and question, without evidence or alternatives.`);
          }
        } else if (!record.context || !record.quote || !item.source.includes(record.context) || !record.context.includes(record.quote)) {
          throw new Error(`${record.id} needs a verbatim quote inside verbatim context.`);
        }
      }
      const source: Source = { id: item.id, text: item.source, revision: 1, kind: 'request' };
      for (const record of batch.records) {
        if (record.commitment === 'missing') continue;
        const checked = verifyRecord(source, record);
        if (!checked?.evidence || checked.commitment !== record.commitment) {
          throw new Error(`${record.id} expected ${record.commitment}, checked as ${checked?.commitment ?? 'omitted'}.`);
        }
        for (const key of ['actor', 'quantity', 'phase', 'guard'] as const) {
          if (record[key] && checked[key] !== record[key]) throw new Error(`${record.id} changed ${key} to ${checked[key]}.`);
        }
      }
    } catch (error) {
      throw new Error(`${item.id}: ${error instanceof Error ? error.message : String(error)}`);
    }
    return { prompt: `${EXTRACTOR_PROMPT}\n\n${JSON.stringify({ clientRequest: item.source })}`, completion };
  });

  const families = new Set(seed.cases.map((item) => item.family));
  console.log(`Validated ${rows.length} synthetic training examples across ${families.size} families against ${EXTRACTOR_VERSION}. ${evaluation.cases.length} intake evaluation cases are excluded.`);
  if (values.out) {
    const path = resolve(values.out);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, `${rows.map((row) => JSON.stringify(row)).join('\n')}\n`);
    console.log(`Wrote ${path}`);
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
