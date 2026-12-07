import assert from 'node:assert/strict';
import test from 'node:test';
import type { CandidateRecord, CheckedRecord, Review } from '../src/core/model.ts';
import { VerificationError, verify } from '../src/core/verify.ts';
import { candidate, sourceOf } from './fixtures/candidates.ts';
import { logoControl, scopedWorld } from './fixtures/scoped-world.ts';

const corpus = [...scopedWorld()];

const control = candidate({
  id: 'logo',
  statement: logoControl,
  quote: logoControl,
  type: 'responsibility',
  actor: 'client',
  field: 'logo',
});

function targetOf(item: (typeof corpus)[number]): CandidateRecord {
  const { action, actor, modality, phase } = item.fact;
  return candidate({
    id: 'target',
    type: modality === 'excluded' ? 'exclusion' : 'feature',
    statement: item.quote,
    quote: item.quote,
    actor,
    commitment: modality,
    phase,
    guard: item.prerequisite,
    field: action.field,
    question: modality === 'undecided' ? `Should ${actor} ${action.text} during the ${phase}?` : null,
  });
}

function findTarget(review: Review) {
  return review.records.find(record => record.id === 'target');
}

function lineFor(review: Review, record: CheckedRecord) {
  assert(record.evidence);
  const { sourceId, start, end, clauseStart, clauseEnd, quote } = record.evidence;
  assert.equal(sourceId, review.source.id);
  assert.equal(review.source.text.slice(start, end), quote);
  assert(clauseStart <= start && end <= clauseEnd && clauseEnd <= review.source.text.length);
  return review.source.text.slice(clauseStart, clauseEnd);
}

function writableStatement(text: string) {
  return text.toLowerCase().replace(/[.!?]+$/, '');
}

test('independent world covers 48 scoped meanings and 288 requests', () => {
  assert.equal(new Set(corpus.map(item => item.meaningId)).size, 48);
  assert.equal(new Set(corpus.map(item => item.source)).size, 288);
});

for (const commitment of ['required', 'excluded', 'conditional', 'undecided'] as const) {
  const relevant = corpus.filter(item => item.fact.modality === commitment);
  test(`faithful ${commitment}: 72 scoped requests and their unrelated controls`, () => {
    const errors: string[] = [];
    for (const [index, item] of relevant.entries()) {
      try {
        const review = verify(sourceOf(item.source, index + 1), { records: [targetOf(item), control] });
        const record = findTarget(review);
        assert(record, 'target missing');
        assert.equal(record.status, commitment === 'undecided' ? 'unclear' : 'confirmed');
        assert.equal(record.commitment, commitment);
        assert.equal(record.actor, item.fact.actor);
        assert.equal(record.phase, item.fact.phase);
        assert.equal(lineFor(review, record), item.quote);
        if (item.prerequisite) assert(writableStatement(record.guard ?? '').includes(item.prerequisite), 'prerequisite lost');

        const confirmedLogo = review.records.find(entry => entry.id === control.id);
        assert(confirmedLogo, 'unrelated control lost');
        assert.equal(confirmedLogo.actor, 'client');
        assert.equal(confirmedLogo.type, 'responsibility');
        assert.equal(confirmedLogo.status, 'confirmed');
        assert.equal(lineFor(review, confirmedLogo), logoControl);
      } catch (error) {
        errors.push(`${item.id}: ${String(error).replace(/\s+/g, ' ')}`);
      }
    }
    assert.equal(errors.length, 0, `${errors.length}/${relevant.length} failed\n${errors.slice(0, 12).join('\n')}`);
  });
}

test('swapped actors, widened phases and lost modalities stay off committed scope', context => {
  const faults: string[] = [];
  let atomicRejections = 0;
  for (const item of corpus) {
    const target = targetOf(item);
    const alternateActor = item.fact.actor === 'staff' ? 'the system' : 'staff';
    const wrongActor = target.statement.replace(/\b(?:staff|the system)\b/i, alternateActor);
    const wrongPhase = target.statement.replace(item.fact.phase, item.oppositePhase);
    const wrongCommitment = item.fact.modality === 'required' ? 'excluded' : 'required';
    const modifiers = [
      { label: 'actor', change: { actor: item.oppositeActor, statement: wrongActor }, containsError: (record: CheckedRecord) => record.actor === item.oppositeActor || record.statement.includes(alternateActor) },
      { label: 'phase', change: { phase: item.oppositePhase, statement: wrongPhase }, containsError: (record: CheckedRecord) => record.phase === item.oppositePhase || record.statement.includes(item.oppositePhase) },
      {
        label: 'modality',
        change: { commitment: wrongCommitment, guard: null, type: wrongCommitment === 'excluded' ? 'exclusion' : 'feature', statement: `${item.fact.actor} ${wrongCommitment === 'excluded' ? 'must not' : 'must'} ${item.fact.action.text} during the ${item.fact.phase}.` },
        containsError: (record: CheckedRecord) => record.commitment === wrongCommitment || (item.prerequisite !== null && (!record.guard || !writableStatement(record.guard).includes(item.prerequisite))),
      },
    ] as const;
    for (const mutation of modifiers) {
      try {
        const review = verify(sourceOf(item.source), { records: [{ ...target, ...mutation.change }, control] });
        const selected = findTarget(review);
        if (selected?.status === 'confirmed' && mutation.containsError(selected)) faults.push(`${item.id}: admitted ${mutation.label}`);
        if (!review.records.some(record => record.id === control.id && record.status === 'confirmed')) faults.push(`${item.id}: lost the unrelated control after ${mutation.label}`);
      } catch (error) {
        if (error instanceof VerificationError) {
          atomicRejections += 1;
        } else {
          faults.push(`${item.id}: unexpected ${mutation.label} failure ${String(error)}`);
        }
      }
    }
  }
  assert.equal(faults.length, 0, `${faults.length}/${corpus.length * 3} unsafe or failed checks\n${faults.slice(0, 12).join('\n')}`);
  context.diagnostic(`${corpus.length * 3} altered candidates checked, including ${atomicRejections} atomic rejections`);
});
