export const MAX_SOURCE_LENGTH = 12_000;

export const recordTypes = [
  'deliverable', 'feature', 'constraint', 'responsibility', 'exclusion',
  'date', 'quality', 'workflow', 'context',
] as const;

export const commitments = [
  'required', 'excluded', 'conditional', 'undecided', 'missing', 'context',
] as const;

export type RecordType = typeof recordTypes[number];
export type Commitment = typeof commitments[number];
export type RecordStatus = 'confirmed' | 'unclear' | 'missing' | 'context';

export interface Source {
  id: string;
  text: string;
  revision: number;
  kind: 'request' | 'reply';
}

export interface Alternative {
  title: string;
  description: string;
  effects: { field: string; value: string }[];
}

export interface CandidateRecord {
  id: string;
  type: RecordType;
  statement: string;
  quote: string | null;
  context: string | null;
  commitment: Commitment;
  actor: string | null;
  quantity: string | null;
  phase: string | null;
  guard: string | null;
  field: string | null;
  reason: string;
  question: string | null;
  affects: string[];
  alternatives: Alternative[];
}

export interface CandidateBatch {
  records: CandidateRecord[];
}

export interface Evidence {
  sourceId: string;
  start: number;
  end: number;
  clauseStart: number;
  clauseEnd: number;
  quote: string;
  reason: string;
}

export interface Decision {
  question: string;
  affects: string[];
  alternatives: Alternative[];
  excludedAlternatives: { title: string; reason: string; evidence: Evidence | null }[];
}

export interface CheckedRecord {
  id: string;
  type: RecordType;
  statement: string;
  status: RecordStatus;
  commitment: Commitment;
  actor: string | null;
  quantity: string | null;
  phase: string | null;
  guard: string | null;
  field: string | null;
  reason: string;
  evidence: Evidence | null;
  decision: Decision | null;
}

export interface Review {
  source: Source;
  records: CheckedRecord[];
}

export interface ReviewError {
  code: string;
  message: string;
  retryable: boolean;
}
