import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { scopedWorld } from '../tests/fixtures/scoped-world.ts';
import { buildAdvancedIntakeCases } from './advanced-intake-cases.ts';
import { buildStructuredIntakeCases } from './structured-intake-cases.ts';
import { buildSplit, normalize, sha256, type CorpusCase } from './corpus-v2-keys.ts';
import { nearMatch, validateRow } from './corpus-v2.ts';
import { scenarios } from './corpus-v3-stems.ts';

const published = 'benchmarks/corpus/v3';
const json = (value: unknown) => JSON.stringify(value, null, 2) + '\n';
const digest = (value: unknown) => sha256(JSON.stringify(value));
const version = '3.0.0';
const count = (items: string[]) => Object.fromEntries([...new Set(items)].sort().map(key =>
  [key, items.filter(value => value === key).length]));

type Span = { start: number; end: number };
type Role = 'project_ask' | 'governing_context' | 'unrelated_ask';

function references(row: CorpusCase) {
  const ref = ({ start, end }: Span, role: Role, key: string | null = null) =>
    ({ role, key, start, end, quote: row.source.slice(start, end), context: null });
  return [
    ...Object.entries(row.atomKeys).map(([id, atom]) =>
      ref(atom.evidence, atom.type === 'deliverable' ? 'project_ask' : 'governing_context', id)),
    ...Object.entries(row.decisionKeys).flatMap(([id, entry]) =>
      entry.evidence ? [ref(entry.evidence, 'governing_context', id)] : []),
    ...row.context.map(span => ref(span, 'governing_context')),
    ...row.unrelated.map(span => ref(span, 'unrelated_ask')),
  ].sort((a, b) => a.start - b.start);
}

export function development() {
  const split = buildSplit(scenarios, 'development');
  const groups = new Map(scenarios.map(stem => [stem.id, stem]));
  const cases = split.cases.map(row => {
    const { domain, field } = groups.get(row.stem)!;
    const first = row.atoms[0]?.[2];
    const purpose = row.variant === 'X' ? 'Standalone personal or factual request without commissioned work. Preserve it for revision.'
      : row.variant === 'M' ? 'Preserve the commissioned work and its governing context. Omit only the independent request.'
        : 'The explicit commission starts with “' + first + '”';
    return { ...row, domain, field, purpose, refs: references(row),
      tags: row.variant === 'X' ? [domain, field, 'near-miss', 'unrelated'] : row.tags };
  });
  const pairs = split.pairs.map(pair => pair.variant.endsWith('-B') ? pair : {
    ...pair, change: pair.variant.endsWith('-M') ? 'Add an independent request. Keep the scope and decisions intact.'
      : 'Retain only the independent request. Hold the draft for revision.',
  });
  return {
    version, split: split.split,
    provenance: {
      origin: 'synthetic', language: 'en', authored: '2026-12-14', generator: 'scripts/corpus-v3-stems.ts',
      author: 'Codex', review: 'Same-author review and deterministic validation. No independent human adjudication.',
      rubric: 'docs/final-sprint/03-auditable-dataset.md', redaction: 'Fictional text only. No client data collected.',
      uses: ['public inspection', 'development', 'regression replay'],
      exclusions: ['training', 'independent evaluation', 'blind release qualification'],
    },
    cases, pairs,
  };
}

type Split = ReturnType<typeof development>;
export type DevelopmentCase = Split['cases'][number];

export function validateGroupRows({ cases, pairs }: Pick<Split, 'cases' | 'pairs'>) {
  const rows = new Map(cases.map(row => [row.id, row]));
  assert.equal(rows.size, cases.length, 'Duplicate case ID');
  const stems = new Set(cases.map(row => row.stem));
  assert.equal(cases.length, stems.size * 4);
  assert.equal(pairs.length, stems.size * 3);
  for (const row of cases) {
    validateRow(row);
    assert.equal(row.id, row.stem + '-' + row.variant);
    assert.equal(row.split, 'development');
    assert.equal(row.intake, row.variant === 'X' ? 'off-topic' : row.variant === 'M' ? 'mixed' : 'project');
    assert.deepEqual(row.refs, references(row), row.id);
    assert(row.refs.length <= 8 && row.refs.every(ref => ref.quote.length <= 240 && ref.quote.trim()
      && row.source.indexOf(ref.quote) === row.source.lastIndexOf(ref.quote)), row.id);
    assert.equal(row.refs.some(ref => ref.role === 'project_ask'), row.variant !== 'X', row.id);
    assert.equal(row.refs.some(ref => ref.role === 'governing_context'), row.variant !== 'X', row.id);
  }
  for (const stem of stems) {
    const siblings = ['A', 'B', 'M', 'X'].map(suffix => rows.get(stem + '-' + suffix)!);
    const [a, b, m, x] = siblings;
    assert(siblings.every(row => row && row.family === a.family && row.domain === a.domain && row.field === a.field), stem);
    const relations = pairs.filter(pair => pair.base.startsWith(stem + '-'));
    assert.deepEqual(relations.map(({ base, variant }) => [base, variant]), [[a.id, b.id], [a.id, m.id], [m.id, x.id]]);
    const same = relations[0].invariant_atoms.length + relations[0].invariant_open.length;
    for (const row of [a, b]) assert.equal(row.atoms.length + row.open.length, same + 1, row.id);
    const unchanged = (base: [string, ...(string | null)[]][], variant: [string, ...(string | null)[]][]) =>
      base.filter(item => variant.some(other => JSON.stringify(item) === JSON.stringify(other))).map(([key]) => key);
    assert.deepEqual(relations[0].invariant_atoms, unchanged(a.atoms, b.atoms), b.id);
    assert.deepEqual(relations[0].invariant_open, unchanged(a.open, b.open), b.id);
    const keys = (row: DevelopmentCase) => Object.keys({ ...row.atomKeys, ...row.decisionKeys }).sort();
    assert.deepEqual(keys(a), keys(b), b.id);
    assert.deepEqual(a.atoms, m.atoms, m.id);
    assert.deepEqual(a.open, m.open, m.id);
    assert.deepEqual(a.top, m.top, m.id);
    for (const key of Object.keys(a.atomKeys)) {
      assert.deepEqual({ ...a.atomKeys[key], evidence: null }, { ...m.atomKeys[key], evidence: null }, m.id);
    }
    assert.equal(x.source, m.refs.find(ref => ref.role === 'unrelated_ask')!.quote);
    const project = (row: DevelopmentCase) => row.refs.filter(ref => ref.role !== 'unrelated_ask')
      .map(({ key, role, quote }) => ({ key, role, quote }));
    assert.deepEqual(project(a), project(m), m.id);
    assert.equal(a.source, m.source.replace(x.source, '').replace(/([ \n])\1/g, '$1').trim(), m.id);
  }
}

// Reconstruct the public reference lists without changing v2. The v2 digest authenticates the ordered inventory.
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

function historicalInputs() {
  const old = legacySources();
  const path = 'benchmarks/corpus/v2/';
  const manifest = JSON.parse(readFileSync(path + 'manifest.json', 'utf8'));
  assert.equal(digest(old), manifest.overlap.legacySourcesSha256, 'Legacy inventory drift');
  const v2 = (file: string): string[] => {
    const bytes = readFileSync(path + file, 'utf8');
    assert.equal(sha256(bytes), manifest.splits.find((entry: { file: string }) => entry.file === file).sha256);
    const parsed = JSON.parse(bytes) as { cases: CorpusCase[] };
    return parsed.cases.map(row => row.source);
  };
  return { ...old, v2Development: v2('development.json'), v2TrainingCandidates: v2('train-eligible.json') };
}

export function auditOverlap(cases: Pick<DevelopmentCase, 'source' | 'id' | 'stem'>[], prior: Record<string, string[]>) {
  const index = Object.entries(prior).flatMap(([group, values]) => values.map((source, i) =>
    ({ id: group + '-' + i, stem: '', tokens: terms(source) })));
  const seen = new Set(Object.values(prior).flat().map(normalize));
  let comparisons = 0;
  for (const { source, stem, id } of cases) {
    const normalized = normalize(source);
    assert(normalized && !seen.has(normalized), 'Repeated normalized source in ' + id);
    const tokens = terms(source);
    for (const existing of index) {
      if (existing.stem === stem) continue;
      comparisons++;
      assert(!nearMatch(tokens, existing.tokens), 'Near match between ' + id + ' and ' + existing.id);
    }
    seen.add(normalized);
    index.push({ id, stem, tokens });
  }
  return {
    legacyRows: Object.fromEntries(Object.entries(prior).map(([name, list]) => [name, list.length])),
    legacySourcesSha256: digest(prior), distinctNewInputs: cases.length,
    normalizedDuplicates: 0, comparisonsOutsideStem: comparisons, nearMatches: 0,
    excluded: 'Private inventories and sealed sources were neither read nor screened. Lexical checks cannot show semantic independence.',
  };
}

export function buildCorpusV3() {
  const split = development();
  const { cases, pairs } = split;
  validateGroupRows(split);
  const stems = scenarios.length;
  assert.equal(new Set(scenarios.map(group => group.id)).size, stems);
  assert.equal(new Set(scenarios.map(group => group.family)).size, stems);
  const atoms = cases.flatMap(row => Object.values(row.atomKeys));
  const refs = cases.flatMap(row => row.refs);
  const inventory = {
    file: 'development.json', sha256: sha256(json(split)),
    sourceSha256: digest(cases.map(row => [row.id, row.source])),
    keySha256: digest(cases.map(({ source, ...key }) => key)), pairSha256: digest(pairs),
    cases: cases.length, stems, families: stems, pairs: pairs.length,
    intake: count(cases.map(row => row.intake)), domain: count(cases.map(row => row.domain)),
    field: count(cases.map(row => row.field)), refs: count(refs.map(ref => ref.role)),
    atoms: atoms.length, atomTypes: count(atoms.map(atom => atom.type)),
    commitments: count(atoms.map(atom => atom.commitment)),
    qualifiers: Object.fromEntries((['quantity', 'guard', 'phase', 'exception'] as const).map(key =>
      [key, atoms.filter(atom => atom[key] !== null).length])),
    open: count(cases.flatMap(row => row.open.map(([, kind]) => kind))),
    topEligible: cases.filter(row => row.top?.length).length,
    completeControls: cases.filter(row => row.top?.length === 0).length,
    maxUtf16: Math.max(...cases.map(row => row.utf16Length)),
  };
  const manifest = {
    version, origin: split.provenance.origin, authored: split.provenance.authored,
    scope: 'New public development examples only. No training, inference, provider grades or private holdout material.',
    accepted: cases.length, stems, families: stems, quarantined: 0, splits: [inventory],
    overlap: auditOverlap(cases, historicalInputs()),
    generatorSha256: Object.fromEntries(['scripts/corpus-v3.ts', 'scripts/corpus-v3-stems.ts',
      'scripts/corpus-v2-keys.ts', 'scripts/corpus-v2.ts']
      .map(file => [file, sha256(readFileSync(file, 'utf8').replaceAll('\r\n', '\n'))])),
  };
  return { 'development.json': json(split), 'manifest.json': json(manifest) };
}

if (import.meta.main) {
  const { values } = parseArgs({ options: { out: { type: 'string' } } });
  const files = buildCorpusV3();
  if (values.out) mkdirSync(values.out, { recursive: true });
  for (const [file, content] of Object.entries(files)) {
    const path = join(values.out ?? published, file);
    if (values.out) writeFileSync(path, content);
    else assert(readFileSync(path, 'utf8') === content, path + ' differs from the validated source');
    console.log(sha256(content), path);
  }
}
