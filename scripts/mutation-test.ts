import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, sep } from 'node:path';

const mutations = [
  {
    name: 'Use a quote without its controlling clause', file: 'src/core/verify.ts',
    before: 'const signal = modality(focused);', after: 'const signal = modality(evidence.quote);',
    testFile: 'tests/evidence.test.ts', witness: 'surrounding undecided clause',
  },
  {
    name: 'Take the first occurrence of a repeated quote', file: 'src/core/verify.ts',
    before: 'candidates.sort((a, b) => b.score - a.score);', after: '/* First occurrence wins. */',
    testFile: 'tests/evidence.test.ts', witness: 'same words in two clauses',
  },
  {
    name: 'Use normalized offsets on the original text', file: 'src/core/evidence.ts',
    before: 'matches.push({ start: view.offsets[index].start, end: view.offsets[stop - 1].end });',
    after: 'matches.push({ start: index, end: stop });',
    testFile: 'tests/evidence.test.ts', witness: 'normalized evidence still addresses',
  },
  {
    name: 'Drop the condition from projected scope', file: 'src/core/projections.ts',
    before: 'if (!record.guard) return text;', after: 'return record.guard ? text.split(/\\bonly if\\b/i)[0].trimEnd() : text;',
    testFile: 'tests/projections.test.ts', witness: 'checklist keeps client inputs, launch exclusion and the map prerequisite visible',
  },
  {
    name: 'Turn a launch exclusion into an unrestricted exclusion', file: 'src/core/verify.ts',
    before: 'statement, status, commitment,', after: "statement: commitment === 'excluded' ? statement.replace(/\\s+at launch\\b/i, '') : statement, status, commitment,",
    testFile: 'tests/evidence.test.ts', witness: 'an exclusion keeps its launch phase',
  },
  {
    name: 'Treat a client obligation as builder work', file: 'src/core/projections.ts',
    before: "if (record.status === 'context') return 'Context';", after: "if (record.status === 'context') return 'Context';\n  if (record.status === 'confirmed' && record.type === 'responsibility') return 'Builder tasks';",
    testFile: 'tests/projections.test.ts', witness: 'checklist keeps client inputs, launch exclusion and the map prerequisite visible',
  },
  {
    name: 'Keep an alternative contradicted by a project constraint', file: 'src/core/decisions.ts',
    before: 'if (conflict) {', after: 'if (false && conflict) {',
    testFile: 'tests/evidence.test.ts', witness: 'compatible-build filtering responds to staff authority',
  },
  {
    name: 'Reuse original evidence after a stronger edit', file: 'src/core/projections.ts',
    before: "comparableWording(edit.text) === comparableWording(record.statement) ? 'source' : 'note'", after: "true ? 'source' : 'note'",
    testFile: 'tests/projections.test.ts', witness: 'stronger quantity stays a user note',
  },
];

function runWitness(workspace: string, testFile: string, witness: string) {
  return spawnSync(process.execPath, ['--test', '--test-reporter=tap', `--test-name-pattern=${witness}`, testFile], { cwd: workspace, encoding: 'utf8' });
}

const scratch = resolve(mkdtempSync(join(tmpdir(), 'briefready-mutations-')));
assert(scratch.startsWith(resolve(tmpdir()) + sep));
const results: { mutation: string; witness: string; status: string }[] = [];
try {
  cpSync('src/core', join(scratch, 'src/core'), { recursive: true });
  cpSync('tests', join(scratch, 'tests'), { recursive: true });
  writeFileSync(join(scratch, 'package.json'), '{"type":"module"}\n');

  for (const mutation of mutations) {
    const path = join(scratch, mutation.file);
    const original = readFileSync(path, 'utf8');
    const baseline = runWitness(scratch, mutation.testFile, mutation.witness);
    if (baseline.status !== 0 || !/^# pass 1\s*$/m.test(baseline.stdout)) {
      results.push({ mutation: mutation.name, witness: mutation.witness, status: 'witness_failed_unmodified' });
      continue;
    }
    if (original.split(mutation.before).length !== 2) {
      results.push({ mutation: mutation.name, witness: mutation.witness, status: 'mutation_anchor_changed' });
      continue;
    }
    const altered = original.replace(mutation.before, mutation.after);
    writeFileSync(path, altered);
    const mutant = runWitness(scratch, mutation.testFile, mutation.witness);
    writeFileSync(path, original);
    const status = mutant.status === 0 ? 'survived' : (
      mutant.status === 1 && /failureType: 'testCodeFailure'/.test(mutant.stdout) ? 'detected' : 'tool_error'
    );
    results.push({ mutation: mutation.name, witness: mutation.witness, status });
  }
} finally {
  rmSync(scratch, { recursive: true, force: true });
}

const detected = results.filter(result => result.status === 'detected').length;
const report = { detected, attempted: mutations.length, results, excluded: [{
  mutation: 'Superseded browser response replaces a later review', reason: 'This runner isolates the offline TypeScript checker and projections. The browser reliability check has its own evidence.',
}] };
console.log(JSON.stringify(report, null, 2));
if (detected !== mutations.length) process.exitCode = 1;
