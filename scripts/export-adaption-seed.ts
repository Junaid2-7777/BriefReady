import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { MAX_SOURCE_LENGTH, type CandidateRecord, type Source } from '../src/core/model.ts';
import { verify, verifyRecord } from '../src/core/verify.ts';
import { EXTRACTOR_PROMPT, EXTRACTOR_VERSION, parseCandidates } from '../src/server/extract.ts';

type SeedRecord = Partial<CandidateRecord> & Pick<CandidateRecord, 'id' | 'type' | 'statement' | 'commitment' | 'reason'>;
type IntakeCase = { id: string; family: string; source: string; stem?: string; variant?: string };
type LabelledCase = IntakeCase & { records: SeedRecord[] };
type Seed = { origin: 'synthetic'; cases: LabelledCase[] };
type Evaluation = { cases: (IntakeCase & { origin: string })[] };

const directory = new URL('../docs/07-execution/model-development/', import.meta.url);
const normalizeSource = (source: string) => source.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const stemOf = (item: IntakeCase) => item.stem ?? item.id;
const words = (value: string) => value.trim().split(/\s+/u).length;

async function load<T>(path: string): Promise<T> {
  return JSON.parse(await readFile(new URL(path, directory), 'utf8')) as T;
}

function assertSynthetic(data: Seed) {
  if (data.origin !== 'synthetic' || !data.cases.length) {
    throw new Error('The labelled source must be nonempty and declared synthetic.');
  }
}

function example(item: LabelledCase, strictType: boolean) {
  const records: CandidateRecord[] = item.records.map((record) => ({
    quote: null, actor: null, quantity: null, phase: null, guard: null, field: null, question: null,
    affects: [], alternatives: [], ...record, context: record.context ?? record.quote ?? null,
  }));
  const completion = JSON.stringify({ records });
  const source: Source = { id: item.id, text: item.source, revision: 1, kind: 'request' };
  if (!normalizeSource(item.source) || item.source.length > MAX_SOURCE_LENGTH) throw new Error(`${item.id} has an invalid request.`);

  try {
    const batch = parseCandidates(completion);
    for (const record of records) {
      if (record.commitment === 'missing') {
        if (record.quote || record.context || !record.field || !record.question || record.alternatives.length) {
          throw new Error(`${record.id} needs a field and question, without evidence or alternatives.`);
        }
        continue;
      }
      if (!record.context || !record.quote || !item.source.includes(record.context) || !record.context.includes(record.quote)) {
        throw new Error(`${record.id} needs a verbatim quote inside verbatim context.`);
      }
      const checked = verifyRecord(source, record);
      const evidence = checked?.evidence;
      if (!evidence || item.source.slice(evidence.start, evidence.end) !== evidence.quote ||
        evidence.clauseStart > evidence.start || evidence.end > evidence.clauseEnd || !record.quote.includes(evidence.quote)) {
        throw new Error(`${record.id} needs checked offsets within its original verbatim quote.`);
      }
      if (checked.commitment !== record.commitment || (strictType && checked.type !== record.type)) {
        throw new Error(`${record.id} expected ${record.commitment}/${record.type}, checked as ${checked.commitment}/${checked.type}.`);
      }
      for (const key of ['actor', 'quantity', 'phase', 'guard'] as const) {
        if (record[key] && checked[key] !== record[key]) throw new Error(`${record.id} changed ${key} to ${checked[key]}.`);
      }
    }
    verify(source, batch);
  } catch (error) {
    throw new Error(`${item.id}: ${error instanceof Error ? error.message : String(error)}`);
  }
  return { prompt: `${EXTRACTOR_PROMPT}\n\n${JSON.stringify({ clientRequest: item.source })}`, completion };
}

function phrases(text: string) {
  const tokens = normalizeSource(text).split(' ');
  return { tokens, bigrams: new Set(tokens.slice(1).map((token, index) => tokens[index] + ' ' + token)) };
}

function nearMatch(left: ReturnType<typeof phrases>, right: ReturnType<typeof phrases>) {
  const [short, long] = left.tokens.length <= right.tokens.length ? [left.tokens, right.tokens] : [right.tokens, left.tokens];
  if (short.length === long.length) {
    const changes = short.filter((token, index) => token !== long[index]).length;
    if (changes === 0 || (short.length >= 5 && changes === 1)) return true;
  }
  if (short.length >= 4 && long.length === short.length + 1) {
    const firstChange = short.findIndex((token, index) => token !== long[index]);
    if (firstChange === -1 || short.slice(firstChange).every((token, index) => token === long[firstChange + index + 1])) return true;
  }
  const smaller = Math.min(left.bigrams.size, right.bigrams.size);
  const larger = Math.max(left.bigrams.size, right.bigrams.size);
  if (smaller < 4 || smaller / larger < 0.85) return false;
  return [...left.bigrams].filter((term) => right.bigrams.has(term)).length / larger >= 0.85;
}

async function output(file: string | undefined, data: string) {
  if (!file) return;
  const path = resolve(file);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, data, 'utf8');
  console.log(`Wrote ${path}`);
}

async function main() {
  const { values } = parseArgs({ options: { out: { type: 'string' }, manifest: { type: 'string' }, expanded: { type: 'boolean' } } });
  const [seed, evaluation, development] = await Promise.all([
    load<Seed>('training-seed.json'), load<Evaluation>('intake-evaluation.json'), load<Evaluation>('../benchmark-cases.json'),
  ]);
  assertSynthetic(seed);
  if (!evaluation.cases.length || evaluation.cases.some((item) => item.origin !== 'synthetic')) {
    throw new Error('The intake evaluation must be nonempty and declared synthetic.');
  }

  const reserved: IntakeCase[] = [...evaluation.cases, ...development.cases];
  const ids = new Set(reserved.map((item) => item.id));
  const sources = new Set(reserved.map((item) => normalizeSource(item.source)));
  let challenge: LabelledCase[] = [];
  let expanded: LabelledCase[] = [];
  if (values.expanded) {
    const [shortTraining, shortChallenge, structured, advanced] = await Promise.all([
      load<Seed>('expansion/short-training.json'), load<Seed>('expansion/short-challenge.json'),
      import('./structured-intake-cases.ts'), import('./advanced-intake-cases.ts'),
    ]);
    assertSynthetic(shortTraining);
    assertSynthetic(shortChallenge);
    challenge = shortChallenge.cases;
    for (const item of challenge) {
      const normalized = normalizeSource(item.source);
      if (ids.has(item.id) || sources.has(normalized)) throw new Error(`${item.id} overlaps a reserved source.`);
      if (words(item.source) >= 10) throw new Error(`${item.id} is outside the short challenge length limit.`);
      example(item, true);
      sources.add(normalized);
      ids.add(item.id);
    }
    expanded = [...shortTraining.cases, ...structured.buildStructuredIntakeCases(), ...advanced.buildAdvancedIntakeCases()];
    if (shortTraining.cases.some((item) => words(item.source) >= 10)) throw new Error('Short training has a request of ten words or more.');
  }

  const exclusionIndex = [...reserved, ...challenge].map((item) => ({ item, lexicon: phrases(item.source) }));
  const reservedFamilies = new Set(exclusionIndex.map(({ item }) => item.family));
  const reservedStems = new Set(exclusionIndex.map(({ item }) => stemOf(item)));
  const original = seed.cases.map((item) => ({ ...item, stem: item.stem ?? 'seed/' + item.family }));
  const proposed = [...original, ...expanded];
  const excludedStems = new Map<string, string>();
  for (const item of values.expanded ? proposed : []) {
    const lexicon = phrases(item.source);
    const match = exclusionIndex.find((reserved) => nearMatch(lexicon, reserved.lexicon));
    if (match) excludedStems.set(stemOf(item), match.item.id);
  }
  const accepted = proposed.filter((item) => !excludedStems.has(stemOf(item)));
  const seedIds = new Set(seed.cases.map((item) => item.id));
  const rows = accepted.map((item) => {
    const normalized = normalizeSource(item.source);
    if (ids.has(item.id) || sources.has(normalized) || reservedFamilies.has(item.family) || reservedStems.has(stemOf(item))) {
      throw new Error(`${item.id} overlaps another example or a reserved family or stem.`);
    }
    sources.add(normalized);
    ids.add(item.id);
    return example(item, !seedIds.has(item.id));
  });

  const trainingData = rows.map((row) => JSON.stringify(row)).join('\n') + '\n';
  const families = Object.fromEntries([...new Set(accepted.map((item) => item.family))].sort()
    .map((family) => [family, accepted.filter((item) => item.family === family).length]));
  const manifest = {
    origin: 'synthetic', extractor: EXTRACTOR_VERSION,
    trainingRows: rows.length, underTenWords: accepted.filter((item) => words(item.source) < 10).length,
    candidateRecords: accepted.reduce((total, item) => total + item.records.length, 0),
    trainingStems: new Set(accepted.map(stemOf)).size, families,
    challengeRows: challenge.length, publicDevelopmentRows: development.cases.length, intakeEvaluationRows: evaluation.cases.length,
    excludedRows: proposed.length - accepted.length, excludedStems: Object.fromEntries(excludedStems),
    sha256: createHash('sha256').update(trainingData).digest('hex'),
    trainingIndex: accepted.map(({ id, family, stem, variant, source }) => ({ id, family, stem: stem ?? id, variant: variant ?? null, words: words(source) })),
  };
  console.log(`Validated ${rows.length} synthetic training examples across ${Object.keys(families).length} families against ${EXTRACTOR_VERSION}. ${evaluation.cases.length} intake evaluation cases are excluded.`);
  if (values.expanded) {
    console.log(`${manifest.trainingStems} stems, ${manifest.underTenWords} requests under ten words, ${manifest.candidateRecords} labels, and ${challenge.length} reserved short challenges. Withheld ${manifest.excludedRows} training rows for close wording overlap.`);
  }
  await output(values.out, trainingData);
  await output(values.manifest, JSON.stringify(manifest, null, 2) + '\n');
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
