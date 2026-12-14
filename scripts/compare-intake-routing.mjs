import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

assert(process.argv[2], 'Pass the unchanged baseline checkout.');
const baseline = resolve(process.argv[2]);
const candidate = process.cwd();
const sourcePath = 'src/core/request-intake.ts';
const read = (checkout, file) => readFileSync(resolve(checkout, file), 'utf8').replaceAll('\r\n', '\n');
const hash = data => createHash('sha256').update(data).digest('hex');
const revision = checkout => execFileSync('git', ['rev-parse', 'HEAD'], { cwd: checkout, encoding: 'utf8' }).trim();
const load = checkout => import(pathToFileURL(resolve(checkout, sourcePath)).href);
const [oldSource, newSource] = [read(baseline, sourcePath), read(candidate, sourcePath)];
const oldRegex = /^const substantive = (\/.*\/u);$/mu.exec(oldSource)?.[1];
const newBody = /^function hasSubstantiveWords\(text: string\): boolean \{\n([\s\S]+?)\n\}/mu.exec(newSource)?.[1];
assert(oldRegex && newBody, 'The pinned predicates do not match this reproducibility script.');
const oldPattern = new Function(`return ${oldRegex}`)();
const oldTest = text => oldPattern.test(text);
const newTest = new Function('text', newBody);

const alphabet = ['X', '𐐀', '١', '²', '📎', '\u0301', ' ', '\u00a0', '’'];
let exhaustive = 0;
function checkPrefixes(prefix, depth) {
  assert.equal(newTest(prefix), oldTest(prefix), JSON.stringify(prefix));
  exhaustive++;
  if (depth) for (const next of alphabet) checkPrefixes(prefix + next, depth - 1);
}
checkPrefixes('', 5);
let state = 0x5317c8;
const random = max => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) >>> 8) % max;
const more = [...alphabet, '\r', '\n', '\u200b', '\u2028', '\ufeff', '\ud800', '漢', '[', '7'];
const fuzz = 10_000;
for (let i = 0; i < fuzz; i++) {
  const text = Array.from({ length: random(100) }, () => more[random(more.length)]).join('');
  assert.equal(newTest(text), oldTest(text), JSON.stringify(text));
}

const [oldRouter, newRouter] = (await Promise.all([load(baseline), load(candidate)])).map(tree => tree.guardedRelevance);
const corpusPath = 'benchmarks/corpus/v3/development.json';
const corpusRaw = read(candidate, corpusPath);
assert.equal(corpusRaw, read(baseline, corpusPath));
const corpus = JSON.parse(corpusRaw).cases.map(({ id, source }) => ({ id, text: source, kind: 'request', revision: 1 }));
const worst = [
  { id: 'ascii-unbroken', text: 'x'.repeat(12_000) },
  { id: 'unicode-unbroken', text: '𐐀'.repeat(6_000) },
  { id: 'only-two-words', text: 'x'.repeat(11_995) + ' last' },
].map(input => ({ ...input, kind: 'request', revision: 1 }));
const options = [[false, false], [false, true], [true, false], [true, true]];
for (const source of corpus.concat(worst)) {
  for (const [broad, fragments] of options) {
    assert.deepEqual(newRouter(source, broad, fragments), oldRouter(source, broad, fragments), source.id);
  }
}

const fixedDecimals = ms => Math.round(ms * 1000) / 1000;
const format = input => {
  const values = [...input].sort((a, b) => a - b);
  const percentile = p => fixedDecimals(values[Math.ceil(values.length * p) - 1]);
  return { n: values.length, p50Ms: percentile(.5), p95Ms: percentile(.95) };
};
function paired(baselineRun, candidateRun, repeats, warm) {
  assert.equal(baselineRun(), candidateRun());
  for (let i = 0; i < warm; i++) { baselineRun(); candidateRun(); }
  const outputs = { baseline: [], candidate: [] };
  const fns = { baseline: baselineRun, candidate: candidateRun };
  let checksum = 0;
  for (let index = 0; index < repeats; index++) {
    const order = index % 2 ? ['candidate', 'baseline'] : ['baseline', 'candidate'];
    for (const arm of order) {
      const started = performance.now();
      checksum += fns[arm]();
      outputs[arm].push(performance.now() - started);
    }
  }
  return { warmRunsPerArm: warm, checksum, ...Object.fromEntries(Object.entries(outputs).map(([arm, values]) => [arm, format(values)])) };
}

const routed = (route, inputs, repeat = 1) => () => {
  let checksum = 0;
  for (let i = 0; i < repeat; i++) for (const source of inputs) {
    const result = route(source, true, true);
    checksum += Number(!!result.hold) + result.asides.length + result.supplemental.length;
  }
  return checksum;
};
const worstTimings = Object.fromEntries(worst.map(input => [input.id, {
  utf16CodeUnits: input.text.length,
  predicate: paired(() => Number(oldTest(input.text)), () => Number(newTest(input.text)), 20, 3),
  guardedRouting: paired(routed(oldRouter, [input]), routed(newRouter, [input]), 20, 3),
}]));
const ordinary = paired(routed(oldRouter, corpus, 8), routed(newRouter, corpus, 8), 25, 12);
const receipt = {
  study: 'guarded-substantive-scan-performance',
  evidenceType: 'Post-warm deterministic local benchmark with public and adversarial synthetic text',
  method: 'Same Node process, warmed both forms, alternated arm order, and used nearest-rank per-batch percentiles. All guarded-routing timing enables broad nominations and fragment screening. Each worst-case sample routes one input. Each ordinary sample routes eight repetitions of all 144 public v3 examples. Timings exclude provider, HTTP and browser.',
  command: 'node scripts/compare-intake-routing.mjs <baseline-checkout>',
  revisions: { baseline: revision(baseline), candidateParent: revision(candidate) },
  source: { path: sourcePath, lfNormalizedSha256: { baseline: hash(oldSource), candidate: hash(newSource) } },
  runner: process.version,
  baselineRegex: oldRegex,
  equivalence: {
    proof: 'The original regex matches a letter or number anywhere in one maximal non-whitespace token, then a letter immediately after a whitespace run, then another letter immediately after a later whitespace run. These last two positions are the starts of distinct later tokens. The scan greedily chooses the earliest eligible first token and earliest eligible subsequent letter-leading tokens. Choosing an earlier match cannot eliminate any later candidate. Conversely, three tokens accepted by the scan directly identify the three regex positions. Both use ECMAScript Unicode letter/number properties and the same whitespace complement.',
    exhaustivePredicateCases: [exhaustive, exhaustive],
    seededPredicateFuzzCases: [fuzz, fuzz],
    publicRoutingComparisons: [corpus.length * options.length, corpus.length * options.length],
    worstRoutingComparisons: [worst.length * options.length, worst.length * options.length],
    corpus: { path: corpusPath, lfNormalizedSha256: hash(corpusRaw) },
  },
  worstTimings,
  ordinaryRouting: { routeDecisionsPerSample: corpus.length * 8, ...ordinary },
  calls: { provider: 0, http: 0 },
};
process.stdout.write(JSON.stringify(receipt, null, 2) + '\n');
