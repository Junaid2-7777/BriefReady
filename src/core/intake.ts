import type { Evidence, Review, Source } from './model.ts';

// Only the server resolves positions. Provider references carry no trusted offsets.
export const relevanceRoles = ['project_ask', 'governing_context', 'unrelated_ask', 'social', 'uncertain'] as const;

export interface RelevanceRef {
  role: typeof relevanceRoles[number];
  quote: string;
  context: string | null;
}

export type IntakeSpan = Omit<Evidence, 'reason'>;
export type IntakeMode = 'v1' | 'mixed' | 'review' | 'off';
export const holdReasons = ['unrelated_ask', 'social_only', 'needs_context'] as const;
export type HoldReason = typeof holdReasons[number];
export type IntakeResult =
  | { outcome: 'reviewed'; review: Review; intake: { kind: 'project' | 'mixed' | 'unclassified'; excluded: IntakeSpan[] } }
  | { outcome: 'held'; source: Source; intake: { reason: HoldReason; evidence: IntakeSpan[] } };
