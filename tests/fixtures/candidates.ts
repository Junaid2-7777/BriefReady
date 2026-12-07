import type { CandidateRecord, Source } from '../../src/core/model.ts';

export function sourceOf(text: string, revision = 1): Source {
  return { id: `synthetic-${revision}`, kind: 'request', revision, text };
}

export function candidate(overrides: Partial<CandidateRecord> & Pick<CandidateRecord, 'id' | 'statement' | 'quote'>): CandidateRecord {
  return {
    type: 'feature',
    context: null,
    commitment: 'required',
    actor: null,
    quantity: null,
    phase: null,
    guard: null,
    field: null,
    reason: 'Check the supplied wording for this record.',
    question: null,
    affects: [],
    alternatives: [],
    ...overrides,
  };
}
