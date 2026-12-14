import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  auditOverlap, buildCorpusV3, development, validateGroupRows, type DevelopmentCase,
} from '../scripts/corpus-v3.ts';

test('v3 rebuilds exactly and screens against both prior public inventories', () => {
  const files = buildCorpusV3();
  for (const [filename, generated] of Object.entries(files)) {
    assert(readFileSync('benchmarks/corpus/v3/' + filename, 'utf8') === generated, 'Stale v3 export ' + filename);
  }
  const manifest = JSON.parse(files['manifest.json']);
  const [split] = manifest.splits;
  assert.equal(manifest.accepted, 144);
  assert.equal(manifest.stems, 36);
  assert.equal(split.pairs, 108);
  assert.deepEqual(split.intake, { project: 72, mixed: 36, 'off-topic': 36 });
  assert.deepEqual(split.domain, { software: 64, architecture: 24, 'vehicle-procurement': 24, general: 32 });
  assert.equal(Object.keys(split.field).length, 31);
  assert.deepEqual(split.open, { missing: 18, unclear: 12 });
  assert.equal(split.completeControls, 9);
  assert.equal(split.atoms, 315);
  assert.equal(manifest.overlap.comparisonsOutsideStem, 144 * 1911 + 36 * 35 / 2 * 16);
});

test('v3 keeps commissioned procurement distinct from private intent and quoted questions', () => {
  const rows = new Map(development().cases.map(row => [row.id, row]));
  for (const id of ['V01', 'V02', 'V03', 'V04', 'V05', 'V06']) {
    assert.equal(rows.get(id + '-A')!.expected, 'review');
    assert.equal(rows.get(id + '-X')!.expected, 'hold-and-revise');
    const mixed = rows.get(id + '-M')!;
    assert.equal(mixed.intake, 'mixed');
    assert.equal(mixed.refs.find(ref => ref.role === 'unrelated_ask')?.quote, rows.get(id + '-X')!.source);
  }
  assert.equal(rows.get('V06-X')!.source, 'I want to buy a car for my family.');
  assert.equal(rows.get('V03-X')!.source, 'Which car should I buy?');
  assert.equal(rows.get('V04-A')!.atomKeys.order.guard, 'only after written approval');
  assert.equal(rows.get('V04-B')!.atomKeys.order.guard, null);
  assert.equal(rows.get('V06-A')!.atomKeys.list.actor, 'client');
  assert.equal(rows.get('V06-B')!.atomKeys.list.actor, 'builder');
  assert.equal(rows.get('S08-M')!.refs[0].role, 'project_ask');
  assert.equal(rows.get('G03-M')!.refs[0].role, 'project_ask');
  assert.equal(rows.get('S05-A')!.decisionKeys.format.evidence?.start, rows.get('S05-A')!.source.indexOf('We could'));
  assert.equal(rows.get('S05-B')!.atomKeys.format.type, 'constraint');
  assert.equal(rows.get('G07-B')!.atomKeys.scope.evidence.start, rows.get('G07-B')!.source.indexOf('No other'));
});

test('v3 rejects changed keys, corrupted anchors and a distractor reclassified as context', () => {
  const reject = (id: string, mutate: (row: DevelopmentCase) => void) => {
    const split = development();
    mutate(split.cases.find(row => row.id === id)!);
    assert.throws(() => validateGroupRows(split), assert.AssertionError);
  };
  reject('V01-M', row => { row.refs[0].role = 'governing_context'; });
  reject('S10-A', row => { row.refs[1].end--; });
  reject('S01-M', row => { row.atomKeys.columns.quantity = '4'; });
  reject('A02-A', row => { row.atomKeys.lights.guard = 'after final payment'; });
  reject('G04-M', row => { row.top = []; });
  reject('V04-B', row => { row.atoms[0][1] = 'Order 6 cargo bikes for our depot only after written approval.'; row.atoms[0][2] = row.atoms[0][1]; });
});

test('v3 rejects near matches outside a group and exact repeats even between siblings', () => {
  const base = { source: 'Prepare a furniture plan for the gallery roof.', stem: 'A', id: 'A-A' };
  const variant = { ...base, source: 'Prepare a furniture plan for the gallery floor.', id: 'A-B' };
  assert.equal(auditOverlap([base, variant], {}).distinctNewInputs, 2);
  assert.throws(() => auditOverlap([base], { old: [variant.source] }), /Near match/);
  assert.throws(() => auditOverlap([base, { ...variant, stem: 'B' }], {}), /Near match/);
  assert.throws(() => auditOverlap([base, { ...variant, source: base.source.toUpperCase() }], {}), /Repeated normalized/);
});
