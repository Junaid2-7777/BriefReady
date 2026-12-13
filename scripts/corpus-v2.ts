import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { MAX_SOURCE_LENGTH } from '../src/core/model.ts';
import { scopedWorld } from '../tests/fixtures/scoped-world.ts';
import { buildAdvancedIntakeCases } from './advanced-intake-cases.ts';
import { buildStructuredIntakeCases } from './structured-intake-cases.ts';
import { buildSplit, normalize, selectSample, sha256, type CorpusCase } from './corpus-v2-keys.ts';
import { development, trainEligible } from './corpus-v2-stems.ts';

type Split = ReturnType<typeof buildSplit>;
const published = 'benchmarks/corpus/v2';
const json = (value: unknown) => JSON.stringify(value, null, 2) + '\n';

export function validateRow(row: CorpusCase) {
  const { id, source, atoms, open, top, atomKeys, decisionKeys, unrelated } = row;
  const locations = [...unrelated, ...row.context];
  assert(row.origin === 'synthetic' && source.trim() && source.length <= MAX_SOURCE_LENGTH, id);
  assert(!/https?:\/\/|\S+@\S+|\d{9}/iu.test(source), `${id} needs a contact review`);
  assert.equal(source.length, row.utf16Length, id);
  assert.equal(sha256(source), row.sourceSha256, id);
  assert.equal(sha256(normalize(source)), row.normalizedSha256, id);
  const off = row.intake === 'off-topic';
  assert.equal(row.expected, off ? 'hold-and-revise' : 'review', id);
  assert.equal(unrelated.length, Number(row.intake !== 'project'), id);
  assert.equal(atoms.length === 0, off, id);
  assert(!off || (open.length === 0 && top === null && source === source.slice(unrelated[0].start, unrelated[0].end)), id);
  assert.equal(new Set([...atoms, ...open].map(([key]) => key)).size, atoms.length + open.length, id);
  assert.deepEqual(Object.keys(atomKeys), atoms.map(([key]) => key), id);
  assert.deepEqual(Object.keys(decisionKeys), open.map(([key]) => key), id);
  assert(row.forbidden.length && row.forbidden.every(claim => claim.trim()), id);
  for (const [key, meaning, anchor] of atoms) {
    const { evidence, guard, quantity, phase, exception, commitment, type, actor } = atomKeys[key];
    assert(key && meaning.trim() && anchor.trim(), id);
    assert.equal(source.slice(evidence.start, evidence.end), anchor, id);
    assert.equal(Boolean(guard), commitment === 'conditional', id);
    assert.equal(type === 'exclusion', commitment === 'excluded', id);
    assert.equal(actor, type === 'deliverable' ? 'builder' : type === 'responsibility' ? 'client' : null, id);
    for (const detail of [guard, quantity, phase, exception]) {
      if (detail !== null) assert(detail && anchor.includes(detail), `${id} ${key} missing ${detail}`);
    }
    locations.push(evidence);
  }
  for (const [key, kind, question, anchor] of open) {
    const { evidence, reason } = decisionKeys[key];
    assert(reason && question.endsWith('?'), id);
    assert.equal(kind, evidence ? 'unclear' : 'missing', id);
    assert.equal(anchor, evidence ? source.slice(evidence.start, evidence.end) : null, id);
    if (evidence) locations.push(evidence);
  }
  if (top !== null) {
    assert.equal(top.length === 0, open.length === 0, id);
    assert(top.every(key => open.some(([field]) => field === key)), id);
  }
  let cursor = 0;
  for (const { start, end } of locations.sort((a, b) => a.start - b.start)) {
    assert(Number.isInteger(start) && Number.isInteger(end) && cursor <= start && start < end && end <= source.length, id);
    assert(!source.slice(cursor, start).trim(), `${id} has unlabelled text`);
    cursor = end;
  }
  assert.equal(cursor, source.length, id);
}

function validatePairs(split: Split) {
  const { cases, pairs } = split;
  for (const row of cases) validateRow(row);
  const byId = new Map(cases.map(row => [row.id, row]));
  for (const pair of pairs) {
    const base = byId.get(pair.base), variant = byId.get(pair.variant);
    assert(base && variant && base.stem === variant.stem && base.family === variant.family && pair.change);
    assert.notEqual(base.source, variant.source);
    if (variant.variant === 'M') {
      assert.deepEqual(variant.atoms, base.atoms);
      assert.deepEqual(variant.open, base.open);
      assert.deepEqual(variant.top, base.top);
    } else if (variant.variant === 'X') {
      const [span] = base.unrelated;
      assert.equal(variant.source, base.source.slice(span.start, span.end));
    } else {
      const unchanged = pair.invariant_atoms.length + pair.invariant_open.length;
      const changes = base.tags.includes('position') ? 0 : 1;
      assert.equal(base.atoms.length + base.open.length - unchanged, changes, pair.base);
      assert.equal(variant.atoms.length + variant.open.length - unchanged, changes, pair.variant);
    }
  }
}

function legacySources() {
  const cases = (path: string): string[] => {
    const manifest = JSON.parse(readFileSync(`docs/07-execution/${path}.json`, 'utf8')) as { cases: { source: string }[] };
    return manifest.cases.map(row => row.source);
  };
  return {
    core: cases('benchmark-cases'),
    intake: cases('model-development/intake-evaluation'),
    shortChallenge: cases('model-development/expansion/short-challenge'),
    training: [
      ...cases('model-development/training-seed'), ...cases('model-development/expansion/short-training'),
      ...buildStructuredIntakeCases().map(row => row.source), ...buildAdvancedIntakeCases().map(row => row.source),
    ],
    scopeWorld: Array.from(scopedWorld(), row => row.source),
    // Pin the filed b9d4bc4 UI and prompt examples. New workspace demos must not rewrite this dated receipt.
    examples: [
      'Let customers book a class online. Each class has 12 places. We’ll supply the photos. No payments at launch.',
      'Build a modern website quickly.',
      'In the homepage headline, change “Sumner hours” to “Summer hours” by Friday. Leave the rest of the page as it is.',
    ],
    r2PromptExamples: ['We need a professional site soon.', "Change the event heading from 'Summer sale' to 'Winter sale' today. This is the whole job."],
  };
}

function terms(source: string) {
  const words = normalize(source).split(' ');
  return { words, bigrams: new Set(words.slice(1).map((word, i) => words[i] + ' ' + word)) };
}

// Compare nearby edits even on short questions. For longer text also compare bigram sets.
export function nearMatch(left: ReturnType<typeof terms>, right: ReturnType<typeof terms>) {
  const [a, b] = left.words.length <= right.words.length ? [left.words, right.words] : [right.words, left.words];
  if (a.length >= 4 && b.length - a.length <= 1) {
    const change = a.findIndex((token, i) => token !== b[i]);
    if (change < 0 || a.slice(change + Number(a.length === b.length)).every((token, i) => token === b[change + 1 + i])) return true;
  }
  const size = Math.max(left.bigrams.size, right.bigrams.size);
  const smaller = Math.min(left.bigrams.size, right.bigrams.size);
  if (smaller < 4 || smaller / size < 0.85) return false;
  let shared = 0;
  for (const bigram of left.bigrams) if (right.bigrams.has(bigram)) shared++;
  return shared / size >= 0.85;
}

function screen(rows: CorpusCase[]) {
  const old = legacySources();
  const prior = Object.values(old).flat();
  const known = new Set(prior.map(normalize));
  const index = prior.map(source => ({ stem: 'legacy', tokens: terms(source) }));
  const ids = new Set<string>();
  let comparisons = 0;
  for (const row of rows) {
    assert(!ids.has(row.id), `Repeated case ID ${row.id}`);
    assert(!known.has(normalize(row.source)), `Repeated normalized text in ${row.id}`);
    const tokens = terms(row.source);
    for (const entry of index) {
      if (entry.stem === row.stem) continue;
      comparisons++;
      assert(!nearMatch(tokens, entry.tokens), `Quarantine ${row.id} for overlap review against ${entry.stem}`);
    }
    ids.add(row.id);
    known.add(normalize(row.source));
    index.push({ stem: row.stem, tokens });
  }
  return {
    legacyRows: Object.fromEntries(Object.entries(old).map(([name, list]) => [name, list.length])),
    legacySourcesSha256: sha256(JSON.stringify(old)),
    distinctNewInputs: rows.length, normalizedDuplicates: 0, comparisonsOutsideStem: comparisons, nearMatches: 0,
    excluded: 'Private inventories and holdout material. The lexical screen cannot establish semantic independence.',
  };
}

function inventory(file: string, split: Pick<Split, 'cases' | 'pairs'>) {
  const rows = split.cases;
  const atoms = rows.flatMap(row => Object.values(row.atomKeys));
  const open = rows.flatMap(row => row.open);
  const count = (values: string[]) => Object.fromEntries([...new Set(values)].sort().map(key =>
    [key, values.filter(value => value === key).length]));
  return {
    file, sha256: sha256(json(split)), sourceSha256: sha256(JSON.stringify(rows.map(row => [row.id, row.source]))),
    keySha256: sha256(JSON.stringify(rows.map(({ id, intake, atoms, open, top, forbidden, atomKeys, decisionKeys }) =>
      ({ id, intake, atoms, open, top, forbidden, atomKeys, decisionKeys })))),
    cases: rows.length, stems: new Set(rows.map(row => row.stem)).size, families: new Set(rows.map(row => row.family)).size,
    pairs: split.pairs.length, intake: count(rows.map(row => row.intake)),
    atoms: atoms.length, atomTypes: count(atoms.map(atom => atom.type)), commitments: count(atoms.map(atom => atom.commitment)),
    open: count(open.map(([, kind]) => kind)), topEligible: rows.filter(row => row.top?.length).length,
    completeControls: rows.filter(row => row.top?.length === 0).length,
    tags: count(rows.flatMap(row => row.tags)), maxUtf16: Math.max(...rows.map(row => row.source.length)),
  };
}

export function buildCorpus() {
  const dev = buildSplit(development, 'development');
  const training = buildSplit(trainEligible, 'train-eligible');
  const sample = selectSample(dev);
  validatePairs(dev);
  validatePairs(training);
  const stems = [...development, ...trainEligible];
  for (const field of ['id', 'family'] as const) assert.equal(new Set(stems.map(row => row[field])).size, stems.length);
  const rows = [...dev.cases, ...training.cases];
  const manifest = {
    version: dev.version, origin: 'synthetic', authored: dev.provenance.authored,
    scope: 'New public labelled cases. The sample is a subset of development. No model outputs, training pairs or sealed cases are counted.',
    accepted: rows.length, stems: stems.length, families: stems.length, quarantined: 0,
    splits: [inventory('development.json', dev), inventory('train-eligible.json', training)],
    developmentSample: inventory('sample.json', sample),
    overlap: screen(rows),
    generatorSha256: Object.fromEntries(['scripts/corpus-v2.ts', 'scripts/corpus-v2-keys.ts', 'scripts/corpus-v2-stems.ts']
      .map(file => [file, sha256(readFileSync(file, 'utf8').replaceAll('\r\n', '\n'))])),
  };
  return { 'development.json': json(dev), 'train-eligible.json': json(training), 'sample.json': json(sample), 'manifest.json': json(manifest) };
}

if (import.meta.main) {
  const { values } = parseArgs({ options: { out: { type: 'string' } } });
  const files = buildCorpus();
  if (values.out) mkdirSync(resolve(values.out), { recursive: true });
  for (const [file, content] of Object.entries(files)) {
    const path = join(values.out ?? published, file);
    if (values.out) writeFileSync(path, content);
    else assert(readFileSync(path, 'utf8') === content, `${path} differs from the validated source`);
    console.log(`${sha256(content)}  ${path}`);
  }
}
