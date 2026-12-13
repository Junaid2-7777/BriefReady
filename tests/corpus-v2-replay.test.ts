import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { derive, serializeOutput } from '../src/core/projections.ts';
import { reviewIntake } from '../src/core/relevance.ts';
import { parseIntake } from '../src/server/extract.ts';
import type { buildSplit, CorpusCase } from '../scripts/corpus-v2-keys.ts';
import { probes } from '../scripts/corpus-v2-replay.ts';

const split = JSON.parse(readFileSync('benchmarks/corpus/v2/development.json', 'utf8')) as ReturnType<typeof buildSplit>;
const cases = new Map(split.cases.map(row => [row.id, row]));

function check(row: CorpusCase) {
  const { candidates, relevance } = parseIntake(JSON.stringify(probes(row)));
  const result = reviewIntake({ id: row.id, revision: 1, kind: 'request', text: row.source }, candidates, relevance);
  if (row.intake === 'off-topic') {
    assert.equal(result.outcome, 'held', row.id);
    assert.equal(result.intake.reason, 'unrelated_ask', row.id);
    assert.equal(result.source.text, row.source, row.id);
    return null;
  }
  assert.equal(result.outcome, 'reviewed', row.id);
  assert.equal(result.review.source.text, row.source, row.id);
  assert.equal(result.intake.kind, row.intake, row.id);
  const { lines, questions } = derive(result.review, {});
  assert(!lines.some(line => line.recordId === 'personal'), row.id);
  if (row.top?.length === 0) assert.equal(questions.length, 0, row.id);
  const brief = serializeOutput(lines, 'brief'), checklist = serializeOutput(lines, 'checklist');
  return { lines, questions: questions.map(q => q.text), brief, checklist };
}

test('checked exports retain the named milestone, adjacent approval and unresolved publication decision', () => {
  const request = (id: string) => check(cases.get(id)!)!;
  for (const view of ['brief', 'checklist'] as const) {
    assert.match(request('D01-M')[view], /Card proofs are due Thursday/u);
    assert.match(request('D18-B')[view], /template preview is due Wednesday/u);
    assert.match(request('D18-B')[view], /finished billing guide is due Saturday/u);
    assert.match(request('D07-A')[view], /Print 12 seed packets.*contingent on nursery approval/u);
    assert.doesNotMatch(request('D07-B')[view], /nursery approval/u);
    assert.doesNotMatch(request('D08-A')[view], /Builder tasks\n(?:- [^\n]*\n)*- Publish a replay/iu);
    assert.match(request('D08-A')[view], /To be confirmed\n- publish a replay/iu);
    assert.match(request('D08-B')[view], /Publish a replay after the rehearsal/u);
  }
});

test('all public development pairs retain unchanged scope lines and isolate each scripted personal request', () => {
  const views = new Map(split.cases.map(row => [row.id, check(row)]));
  for (const { base, variant, invariant_atoms } of split.pairs) {
    const a = views.get(base)!, b = views.get(variant);
    if (variant.endsWith('-X')) {
      assert.equal(b, null, variant);
      continue;
    }
    assert(b, variant);
    if (variant.endsWith('-M')) assert.deepEqual(b, a, variant);
    for (const id of invariant_atoms) {
      const line = a.lines.find(line => line.recordId === id);
      assert(line, base + '/' + id);
      assert.deepEqual(b.lines.find(line => line.recordId === id), line, variant + '/' + id);
    }
  }
});
