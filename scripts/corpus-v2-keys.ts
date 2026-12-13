import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import type { Fact, Stem } from './corpus-v2-stems.ts';

export type Split = 'development' | 'train-eligible';
type Variant = 'A' | 'B' | 'M' | 'X';
type Span = { start: number; end: number };
type Atom = [string, string, string];
type Open = [string, 'missing' | 'unclear', string, string | null];

export const sha256 = (text: string) => createHash('sha256').update(text, 'utf8').digest('hex');
export const normalize = (text: string) => text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
export const sampleIds = ['D01-A', 'D01-B', 'D01-M', 'D01-X', 'D02-A', 'D02-B',
  'D03-A', 'D03-X', 'D04-M', 'D05-A', 'D06-M', 'D06-X'];

function qualifiers(fact: Fact, evidence: Span) {
  const { type, actor, quantity, phase, guard, exception } = fact;
  return {
    type, actor, quantity: quantity ?? null, phase: phase ?? null, guard: guard ?? null, exception: exception ?? null,
    commitment: type === 'exclusion' ? 'excluded' : guard ? 'conditional' : 'required',
    evidence, material: true,
  };
}

function variant(stem: Stem, split: Split, variant: Variant) {
  const edit = stem.edit;
  const clauses = variant === 'X' ? [] : [...stem.clauses];
  if (variant === 'B') {
    const target = 'move' in edit ? edit.move : edit.id;
    const index = clauses.findIndex(c => typeof c !== 'string' && c.id === target);
    assert(index >= 0, `${stem.id} changes an unknown clause`);
    if ('move' in edit) {
      assert(edit.to >= 0 && edit.to < clauses.length);
      const [moved] = clauses.splice(index, 1);
      clauses.splice(edit.to, 0, moved);
    } else clauses[index] = edit;
  }

  const atoms: Atom[] = [], open: Open[] = [];
  const atomKeys: Record<string, ReturnType<typeof qualifiers>> = {};
  const decisionKeys: Record<string, { reason: string; evidence: Span | null }> = {};
  const context: Span[] = [];
  const unrelated: Span[] = [];
  let source = '';
  if (variant === 'X' || variant === 'M') clauses.splice(stem.at ?? clauses.length, 0, stem.side);
  for (const clause of clauses) {
    const text = typeof clause === 'string' ? clause : clause.text;
    let span: Span | null = null;
    if (text !== null) {
      assert(text.trim().length > 0);
      if (source) source += stem.separator ?? ' ';
      span = { start: source.length, end: source.length + text.length };
      source += text;
    }
    if (typeof clause === 'string') {
      (clause === stem.side ? unrelated : context).push(span!);
    } else if ('question' in clause) {
      open.push([clause.id, span ? 'unclear' : 'missing', clause.question, text]);
      decisionKeys[clause.id] = { reason: clause.reason, evidence: span };
    } else {
      atoms.push([clause.id, clause.meaning ?? clause.text, clause.text]);
      atomKeys[clause.id] = qualifiers(clause, span!);
    }
  }
  const intake = variant === 'X' ? 'off-topic' : variant === 'M' ? 'mixed' : 'project';
  const first = atoms[0]?.[2];
  return {
    id: `${stem.id}-${variant}`, family: stem.family, stem: stem.id, variant,
    parent: variant === 'A' ? null : `${stem.id}-A`,
    origin: 'synthetic', split,
    source, sourceSha256: sha256(source), normalizedSha256: sha256(normalize(source)), utf16Length: source.length,
    intake, expected: intake === 'off-topic' ? 'hold-and-revise' : 'review',
    purpose: intake === 'off-topic' ? 'Personal advice with no commissioned work. Keep the draft and offer revision.'
      : intake === 'mixed' ? `Preserve “${first}” and its project context. Ignore the separate personal request.`
        : `An explicit commission begins with “${first}”`,
    tags: intake === 'off-topic' ? ['personal-advice'] : stem.tags,
    atoms, open, top: open.length ? open.map(([key]) => key) : stem.complete && first ? [] : null,
    atomKeys, decisionKeys, context, unrelated,
    forbidden: intake === 'off-topic' ? ['Any export or confirmed scope'] :
      intake === 'mixed' ? [...stem.forbidden, 'Treating the personal request as work or a project qualifier'] : stem.forbidden,
  };
}

export type CorpusCase = ReturnType<typeof variant>;

function pair(base: CorpusCase, sibling: CorpusCase, change: string) {
  const same = (a: string[][] | Open[], b: string[][] | Open[]) => a
    .filter(row => b.some(other => JSON.stringify(row) === JSON.stringify(other))).map(row => row[0]);
  return {
    base: base.id, variant: sibling.id, change,
    invariant_atoms: same(base.atoms, sibling.atoms),
    invariant_open: same(base.open, sibling.open),
  };
}

export function buildSplit(stems: Stem[], split: Split) {
  const groups = stems.map(stem => {
    const [base, edited, mixed, advice] = (['A', 'B', 'M', 'X'] as const).map(v => variant(stem, split, v));
    return {
      cases: [base, edited, mixed, advice],
      pairs: [
        pair(base, edited, stem.change),
        pair(base, mixed, 'Add a separate personal question. Preserve every project atom and decision.'),
        pair(mixed, advice, 'Remove the entire commission and keep only the personal question.'),
      ],
    };
  });
  return {
    version: '2.0.0', split, provenance: {
      origin: 'synthetic', language: 'en', authored: '2026-12-14', generator: 'scripts/corpus-v2-stems.ts',
      author: 'Codex', review: 'Author review of stems and mutations plus deterministic validation. No independent human adjudication.',
      rubric: 'docs/final-sprint/03-auditable-dataset.md', redaction: 'No client data collected.',
      uses: split === 'development' ? ['public inspection', 'development', 'regression replay'] :
        ['public inspection', 'candidate training labels after task-specific validation'],
      exclusions: ['independent evaluation', 'unreviewed provider import'],
    },
    cases: groups.flatMap(group => group.cases),
    pairs: groups.flatMap(group => group.pairs),
  };
}

export function selectSample(split: ReturnType<typeof buildSplit>) {
  const ids = new Set(sampleIds);
  const cases = split.cases.filter(row => ids.has(row.id));
  assert.deepEqual(cases.map(row => row.id), sampleIds);
  return {
    ...split, split: 'development-sample', cases,
    pairs: split.pairs.filter(row => ids.has(row.base) && ids.has(row.variant)),
  };
}
