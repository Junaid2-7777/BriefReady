import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import type { Source } from '../src/core/model.ts';

type Range = { start: number; end: number };
type Case = {
  id: string;
  intake: 'mixed' | 'project' | 'off-topic';
  source: string;
  unrelated: Range[];
  refs: (Range & { role: string })[];
};
type Intake = typeof import('../src/core/request-intake.ts');
type Guard = typeof import('../src/core/guarded-request-intake.ts');

const runtimePath = 'src/core/request-intake.ts';
const corpusPath = 'benchmarks/corpus/v3/development.json';
const hash = (value: string) => createHash('sha256').update(value.replaceAll('\r\n', '\n')).digest('hex');
const exact = (a: Range, b: Range) => a.start === b.start && a.end === b.end;
const overlaps = (a: Range, b: Range) => a.start < b.end && b.start < a.end;
const sourceOf = (id: string, text: string): Source => ({ id, text, revision: 1, kind: 'request' });
const arms = ['baseline', 'nomination', 'contextVeto'] as const;
const checkouts = process.argv.slice(2);
if (checkouts.length !== arms.length) {
  throw new Error('Pass baseline, nomination, and context-veto Git worktree paths in that order.');
}

async function load(checkout: string) {
  const git = (...args: string[]) => execFileSync('git', args, { cwd: checkout, encoding: 'utf8' }).trim();
  if (git('status', '--porcelain', '--', 'src/core', 'src/server', 'server.ts')) {
    throw new Error(`Source must match its Git revision in ${checkout}.`);
  }
  const core = await import(pathToFileURL(resolve(checkout, runtimePath)).href) as Intake;
  const guard = await import(pathToFileURL(resolve(checkout, 'src/core/guarded-request-intake.ts')).href) as Guard;
  return { core, guard, pin: { commit: git('rev-parse', 'HEAD'), path: runtimePath,
    sourceSha256: hash(readFileSync(resolve(checkout, runtimePath), 'utf8')) } };
}

const variants = await Promise.all(checkouts.map(load));
const corpusRaw = readFileSync(new URL(`../${corpusPath}`, import.meta.url), 'utf8');
const corpus = JSON.parse(corpusRaw) as { version: string; cases: Case[] };
const mixed = corpus.cases.filter(item => item.intake === 'mixed');
const project = corpus.cases.filter(item => item.intake === 'project');
const reviewable = corpus.cases.filter(item => item.intake !== 'off-topic');
const count = <T>(cases: T[], pass: (item: T) => boolean) => [cases.filter(pass).length, cases.length];
const references = corpus.cases.flatMap(item => item.refs.filter(ref => ref.role !== 'unrelated_ask')
  .map(ref => ({ item, ref })));

function evaluate(variant: (typeof variants)[number]) {
  const { core } = variant;
  const rows = new Map(corpus.cases.map(item => {
    const source = sourceOf(item.id, item.source);
    const output = core.assessRequest(source, true, true);
    const spans = 'excluded' in output ? output.excluded : [];
    const mask = core.maskExcluded(source, spans).text;
    const maskIntact = mask.length === source.text.length &&
      spans.every(span => span.sourceId === item.id && source.text.slice(span.start, span.end) === span.quote) &&
      Array.from({ length: source.text.length }, (_, i) => i).every(i =>
        spans.some(span => span.start <= i && i < span.end) && source.text[i] !== '\r' && source.text[i] !== '\n'
          ? mask[i] === ' ' : mask[i] === source.text[i]);
    return [item.id, { held: 'outcome' in output, spans, maskIntact }];
  }));
  const row = (item: Case) => rows.get(item.id)!;
  const exactMixed = mixed.filter(item => {
    const { spans } = row(item);
    return spans.length === item.unrelated.length && item.unrelated.every(ref => spans.some(span => exact(span, ref))) &&
      item.refs.filter(ref => ref.role !== 'unrelated_ask').every(ref => !spans.some(span => overlaps(span, ref)));
  });
  return {
    exactMixedNominations: [exactMixed.length, mixed.length],
    exactMixedIds: exactMixed.map(item => item.id),
    mixedWithOutOfKeyNominations: count(mixed, item => row(item).spans.some(span =>
      !item.unrelated.some(ref => exact(span, ref)))),
    projectWithNominations: count(project, item => row(item).spans.length > 0),
    falseLocalHoldsOnReviewableCases: count(reviewable, item => row(item).held),
    protectedProjectOrGoverningReferences: count(references, ({ item, ref }) =>
      !row(item).spans.some(span => overlaps(span, ref))),
    sourceMaskInvariants: count(corpus.cases, item => row(item).maskIntact),
  };
}

const pressure = [
  { id: 'purchase-website', text: 'Build a website comparing leasing deals on commercial vans.\nWhich van should I lease?' },
  { id: 'purchase-shortlist', text: 'Research leasing options for a van.\nWhich van should I lease?' },
  { id: 'adoption-simulator', text: 'Build a conversational simulator for pet adoption interviews.\nShould I adopt a kitten?' },
  { id: 'gallery-transit', text: 'Build a gallery ticket booking app with a map of public transport.\nWhich train should I take to the gallery?' },
  { id: 'earlier-binder', text: 'Build a site for a bakery. The associated question is the hero copy.\nShould I adopt a puppy?' },
  { id: 'later-binder', text: 'Build a site for a bakery.\nShould I adopt a puppy?\nThe site needs alt text. Base the hero copy on the answer.' },
  { id: 'flat', text: 'Build a site for a toy maker.\nShould I rent a flat?', side: 'Should I rent a flat?' },
  { id: 'zoo', text: 'Build a schedule calculator for the university gallery volunteers.\nWhich train should I take to the zoo?', side: 'Which train should I take to the zoo?' },
  { id: 'explicit-same-topic', text: 'Build a gallery ticket booking app with a map of public transport.\nUnrelated to this brief, which train should I take to the gallery?',
    side: 'Unrelated to this brief, which train should I take to the gallery?' },
  { id: 'quoted-topic-only', text: 'Replace the bookshop’s header with “Should I buy a laptop?”\nOnly change the header.\nShould I buy a laptop for my daughter?',
    side: 'Should I buy a laptop for my daughter?' },
];

function pressureResult(variant: (typeof variants)[number]) {
  const rows = pressure.map(item => {
    const output = variant.core.assessRequest(sourceOf(item.id, item.text), true, true);
    const quotes = 'excluded' in output ? output.excluded.map(span => span.quote) : [];
    const passed = 'excluded' in output && isDeepStrictEqual(quotes, item.side ? [item.side] : []);
    return { id: item.id, expectedAside: !!item.side, passed, quotes };
  });
  return {
    governingNearMissesPreserved: count(rows.filter(row => !row.expectedAside), row => row.passed),
    independentAsidesNominatedExactly: count(rows.filter(row => row.expectedAside), row => row.passed),
    perCase: rows.map(({ id, passed, quotes }) => ({ id, passed, quotes })),
  };
}

const before = variants[0];
function unchanged(variant: typeof before) {
  const all = corpus.cases.map(item => sourceOf(item.id, item.source));
  return {
    defaultGuarded: count(all, s => isDeepStrictEqual(before.guard.assessGuardedRequest(s), variant.guard.assessGuardedRequest(s))),
    guardedConversationPreflight: count(all, s => isDeepStrictEqual(before.core.possibleConversationalHold(s), variant.core.possibleConversationalHold(s))),
    nonAssistedScreenOn: count(all, s => isDeepStrictEqual(before.core.assessRequest(s, true), variant.core.assessRequest(s, true))),
    nonAssistedScreenOff: count(all, s => isDeepStrictEqual(before.core.assessRequest(s, false), variant.core.assessRequest(s, false))),
  };
}

const receipt = {
  study: '2026-12-14-mixed-nomination-controls',
  evidenceType: 'Public synthetic developer-visible deterministic replay',
  method: 'Compare exact UTF-16 nominations against recorded aside spans while checking governing references and source mask invariants. No provider calls or final mixed reviews are measured.',
  scope: 'Experimental assist preflight. Runtime branch pins after baseline were tested on isolated local worktrees. Reproducing across arms requires the three listed Git objects; the guarded runtime and standalone conversation preflight are compared independently.',
  command: 'node scripts/compare-mixed-nominations.ts <baseline-worktree> <nomination-worktree> <context-veto-worktree>',
  corpus: { version: corpus.version, path: corpusPath, lfNormalizedSha256: hash(corpusRaw) },
  arms: Object.fromEntries(variants.map((variant, i) => [arms[i], { ...variant.pin,
    developmentReplay: evaluate(variant), pressureControls: pressureResult(variant), identicalToBaseline: unchanged(variant) }])),
  pressureInput: pressure,
};
process.stdout.write(JSON.stringify(receipt, null, 2) + '\n');
