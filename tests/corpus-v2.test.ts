import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { buildSplit, normalize, type CorpusCase } from '../scripts/corpus-v2-keys.ts';
import { development, trainEligible } from '../scripts/corpus-v2-stems.ts';
import { buildCorpus, nearMatch, validateRow } from '../scripts/corpus-v2.ts';

test('public v2 inventory is reproducible and the sample adds no rows', () => {
  const files = buildCorpus();
  for (const [file, body] of Object.entries(files)) {
    assert(readFileSync('benchmarks/corpus/v2/' + file, 'utf8') === body, `Recheck the public corpus export for ${file}`);
  }
  const dev = buildSplit(development, 'development');
  const training = buildSplit(trainEligible, 'train-eligible');
  for (const split of [dev, training]) {
    assert.equal(split.cases.length, 72);
    assert.equal(new Set(split.cases.map(row => row.stem)).size, 18);
    assert.equal(split.pairs.length, 54);
    for (const row of split.cases) assert.equal(row.split, split.split);
  }
  const exposed = new Set(dev.cases.map(row => row.family));
  assert(training.cases.every(row => !exposed.has(row.family)));
  const sample = JSON.parse(files['sample.json']) as { cases: CorpusCase[] };
  assert.equal(sample.cases.length, 12);
  for (const row of sample.cases) assert.deepEqual(row, dev.cases.find(full => full.id === row.id));
});

test('evidence validation rejects a changed source, detached qualifier, wrong decision and overlapping unrelated span', () => {
  const rows = buildSplit(development, 'development').cases;
  function reject(id: string, corrupt: (row: CorpusCase) => void) {
    const row = structuredClone(rows.find(entry => entry.id === id)!);
    corrupt(row);
    assert.throws(() => validateRow(row), assert.AssertionError);
  }
  reject('D03-A', row => { row.source = row.source.replace('Glaze', 'glaze'); });
  reject('D07-A', row => { row.atomKeys.packet.guard = 'after payment'; });
  reject('D06-M', row => { row.top = ['pickup']; });
  reject('D05-A', row => { row.decisionKeys.count.evidence = { start: 0, end: 1 }; });
  reject('D04-M', row => { row.unrelated[0].start = 0; });
  reject('D15-M', row => { row.atomKeys.line.evidence.start--; });
});

test('screen catches substitutions, insertions, punctuation variants and high bigram overlap', () => {
  const tokens = (value: string) => {
    const words = normalize(value).split(' ');
    return { words, bigrams: new Set(words.slice(1).map((word, i) => words[i] + ' ' + word)) };
  };
  const words = tokens('Send four green signs on Tuesday');
  for (const example of ['Send four red signs on Tuesday.', 'Send four green signs on Tuesday morning.',
    'Send four green signs early on Tuesday.', 'SEND four green signs on Tuesday!']) {
    assert(nearMatch(words, tokens(example)));
  }
  const tail = 'the first preview of the shop window graphics and the final print proofs to the manager on Monday';
  assert(nearMatch(tokens('Please send ' + tail), tokens('Kindly submit ' + tail)));
  assert(!nearMatch(words, tokens('Prepare the invoice for next Wednesday.')));
});
