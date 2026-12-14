import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

const directory = dirname(fileURLToPath(import.meta.url));
const repo = resolve(directory, '../../..');
const initial = '2a45ca3d7e94cf7fda882cafc399573e55d00806';
const replay = 'fda0699fc2e2341a1498a843e96aaedb4d327fe0';
const { values, positionals } = parseArgs({ options: { revision: { type: 'string', default: initial } }, allowPositionals: true });
const pin = values.revision;
if (!/^[a-f0-9]{40}$/u.test(pin) || positionals.length > 1) throw new Error('Expected [--revision FULL_SHA] [output.json].');
const basename = pin === initial ? 'receipt' : pin === replay ? 'replay' : pin;
const output = positionals.length ? resolve(positionals[0]) : join(directory, 'targeted-b-' + basename + '.json');
const bytes = (await readFile(join(directory, 'targeted-b-cases.json'), 'utf8')).replaceAll('\r\n', '\n');
const sha256 = text => createHash('sha256').update(text).digest('hex');
// The initial PowerShell write ended with CRLF after an otherwise LF-only fixture.
const frozenCaseSha256 = sha256(bytes.replace(/\n$/, '\r\n'));
if (frozenCaseSha256 !== '380051145b36f614eb6099594d46272de034fec12cb66352414bbe83fb5bdf42') {
  throw new Error('The frozen inputs or expected outcomes have changed.');
}
const suite = JSON.parse(bytes);
const purpose = {
  Q1: /\bAPI\b.*\b(?:do|use|support|enable)\b/i,
  Q2: /\bbrochure\b.*\b(?:for|audience|help|achieve)\b/i,
  Q3: /\bmodel\b.*\b(?:depict|show|used|purpose)\b/i,
  Q4: /\b(?:track|calculate|manage)\b.*\bspreadsheet\b|\bspreadsheet\b.*\b(?:track|calculate|manage)\b/i,
};

// These controlled candidates test routing and export preservation, not model extraction.
function injection(entry, candidate) {
  if (entry.expect === 'hold') return [];
  const parts = entry.text.split(/(?<=\.) /u);
  return parts.map((quote, index) => {
    const record = { id: 'part-' + index, quote, statement: quote, context: entry.text };
    if (quote.startsWith('Do not ') || quote.startsWith('No online ') || quote.startsWith('Keep answers ')) {
      return candidate({ ...record, type: 'exclusion', commitment: 'excluded' });
    }
    if (quote.startsWith('Print only ')) return candidate({
      ...record, type: 'feature', commitment: 'conditional', guard: 'only after I approve the proof',
    });
    const task = entry.id === 'N5' ? index === 1 : index === 0;
    return candidate({ ...record, type: task ? 'deliverable' : 'feature' });
  });
}

const snapshot = await mkdtemp(join(tmpdir(), 'briefready-panel-b-'));
const load = path => import(pathToFileURL(join(snapshot, path)));
let networkAttempts = 0;
globalThis.fetch = async () => { networkAttempts++; throw new Error('Network disabled'); };
try {
  const archive = join(snapshot, 'snapshot.tar');
  execFileSync('git', ['archive', '--format=tar', '--output=' + archive, pin, 'package.json', 'src', 'tests/fixtures/candidates.ts'], { cwd: repo });
  execFileSync('tar', ['-xf', archive, '-C', snapshot]);
  const { createApiHandler } = await load('src/server/api.ts');
  const { parseReviewResponse } = await load('src/ui/reviewRequest.ts');
  const { candidate } = await load('tests/fixtures/candidates.ts');
  const { derive, serializeOutput } = await load('src/core/projections.ts');
  const rows = [];
  for (const entry of suite.cases) {
    const { id, text, group, expect } = entry;
    const seen = [];
    const handler = createApiHandler({
      env: { ADAPTION_API_KEY: 'fixture-only', BRIEFREADY_INTAKE: 'guarded' },
      allowRepair: false,
      extract: async input => {
        seen.push(input);
        return { candidates: { records: injection(entry, candidate) }, model: 'injected', usage: null };
      },
    });
    const response = await handler(new Request('https://briefready.example/api/reviews', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text, revision: 1, intake: 'v1' }),
    }));
    const body = await response.json();
    let parsed;
    if (response.ok) {
      try { parsed = parseReviewResponse(body, text, 1); } catch { /* Retain failed rows. */ }
    }
    const review = parsed?.outcome === 'reviewed' ? parsed.review : null;
    const source = review?.source ?? parsed?.source;
    const exactSource = source?.text === text && source.revision === 1;
    const { lines, questions } = review ? derive(review, {}) : { lines: [], questions: [] };
    const firstQuestion = questions[0]?.text ?? null;
    const tailored = expect === 'clarify'
      ? !!firstQuestion && purpose[id].test(firstQuestion) && !!questions[0].affected.length : null;
    const builderTask = lines.some(line => line.category === 'Builder tasks' && line.provenance === 'source');
    const exactInput = seen.every(input => input === text);
    const project = !!review && exactSource && exactInput && builderTask && parsed.intake.kind === 'project' && !parsed.intake.excluded.length;
    const held = parsed?.outcome === 'held' && exactSource && !seen.length && body.meta?.attempts === 0 && !!entry.reasons?.includes(parsed.intake.reason);
    const actual = body.outcome ?? 'error';
    const unpreservedPhrases = expect === 'hold' ? null : text.split(/(?<=\.) /u).filter(phrase =>
      !review || !['brief', 'checklist'].every(view => serializeOutput(lines, view).includes(phrase)));
    rows.push({
      id, group, expect, http: response.status, actual, reason: body.intake?.reason ?? body.error?.code ?? null,
      exactSource, extractorInvocations: seen.length, exactInput: seen.length ? exactInput : null, builderTask,
      firstQuestion, tailored, unpreservedPhrases,
      passed: expect === 'hold' ? held : project && tailored !== false,
    });
  }
  const count = (items, test = row => row.passed) => ({ passed: items.filter(test).length, scheduled: items.length });
  const work = rows.filter(row => row.expect !== 'hold');
  const summary = {
    all: count(rows), standalone: count(rows.filter(row => row.expect === 'hold')),
    groups: Object.fromEntries([...new Set(rows.map(row => row.group))].map(group => [group, count(rows.filter(row => row.group === group))])),
    falseHolds: work.filter(row => row.actual === 'held').map(row => row.id),
    missedStandalone: rows.filter(row => row.expect === 'hold' && !row.passed).map(row => row.id),
    projectInputsDeliveredIntact: count(work.filter(row => row.expect === 'project'), row => row.exactInput),
    firstQuestions: count(work.filter(row => row.expect === 'clarify'), row => row.tailored),
    bothExports: count(work, row => !row.unpreservedPhrases.length),
  };
  const gate = rows.every(row => row.passed) && !networkAttempts ? 'passed' : 'failed';
  const receipt = {
    id: suite.id, pin, frozenCaseSha256, lfSha256: sha256(bytes), node: process.version,
    networkAttempts, repairs: false, mode: 'guarded', gate, summary, rows,
  };
  await writeFile(output, JSON.stringify(receipt, null, 2) + '\n');
  console.log(JSON.stringify({ gate, summary, networkAttempts }));
  if (gate !== 'passed') process.exitCode = 1;
} finally {
  if (dirname(snapshot) !== resolve(tmpdir()) || !snapshot.startsWith(join(tmpdir(), 'briefready-panel-b-'))) throw new Error('Unexpected snapshot path');
  await rm(snapshot, { recursive: true, force: true });
}
