import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rankBenchmarkRows } from '../src/benchmarks/rank.ts';

test('benchmark highlights order gains before ties and keep unfavorable or unscorable comparisons in the archive', () => {
  const rows = [
    { metric: 'Stable scope', value: '5/6 → 5/6' },
    { metric: 'Slower response · lower is better', value: '8.332 s → 8.782 s (within target)' },
    { metric: 'Gates passed', value: '18/18' },
    { metric: 'Calls · lower at equal quality', value: '10 → 8' },
    { metric: 'Lower scope', value: '129/139 → 125/139' },
    { metric: 'Higher holds', value: '0/6 → 4/6' },
    { metric: 'Historical improvement', value: 'R2 29/72 · R3 v2 72/72' },
    { metric: 'Historical regression', value: '149/204 Round 2 · 134/204 candidate' },
    { metric: 'Unsupported comparison', value: '3 files → 4 files' },
    { metric: 'Paired scope', value: '28/32 → 31/32 (one paired obligation lost)' },
  ];
  const displayed = rankBenchmarkRows(rows);
  assert.deepEqual(displayed.map(row => [row.metric, row.outcome]), [
    ['Higher holds', 'gain'],
    ['Historical improvement', 'gain'],
    ['Calls · lower at equal quality', 'gain'],
    ['Stable scope', 'unchanged'],
    ['Gates passed', 'observed'],
  ]);
  assert.equal(rows.length, 10);
});
