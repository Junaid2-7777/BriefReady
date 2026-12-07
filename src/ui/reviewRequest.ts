import { commitments, recordTypes } from '../core/model.ts';
import type { Review, ReviewError } from '../core/model.ts';

const statuses = new Set(['confirmed', 'unclear', 'missing', 'context']);
const types = new Set<string>(recordTypes);
const modes = new Set<string>(commitments);

export class ReviewRequestError extends Error {
  constructor(readonly detail: ReviewError, readonly retryAt: number | null = null) {
    super(detail.message);
    this.name = 'ReviewRequestError';
  }
}

function object(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function nullableString(value: unknown) {
  return value === null || typeof value === 'string';
}

function hasEvidence(value: unknown, sourceId: string, text: string) {
  if (!object(value) || value.sourceId !== sourceId || typeof value.reason !== 'string') return false;
  const { start, end, clauseStart, clauseEnd } = value;
  return typeof start === 'number' && Number.isInteger(start) && typeof end === 'number' && Number.isInteger(end)
    && typeof clauseStart === 'number' && Number.isInteger(clauseStart) && typeof clauseEnd === 'number' && Number.isInteger(clauseEnd)
    && 0 <= clauseStart && clauseStart <= start && start < end && end <= clauseEnd && clauseEnd <= text.length
    && value.quote === text.slice(start, end);
}

function hasDecision(value: unknown, sourceId: string, text: string) {
  return object(value) && typeof value.question === 'string'
    && Array.isArray(value.affects) && value.affects.every((id: unknown) => typeof id === 'string')
    && Array.isArray(value.alternatives) && value.alternatives.every((item: unknown) =>
      object(item) && typeof item.title === 'string' && typeof item.description === 'string'
      && Array.isArray(item.effects) && item.effects.every((effect: unknown) =>
        object(effect) && typeof effect.field === 'string' && typeof effect.value === 'string'))
    && Array.isArray(value.excludedAlternatives) && value.excludedAlternatives.every((item: unknown) =>
      object(item) && typeof item.title === 'string' && typeof item.reason === 'string'
      && (item.evidence === null || hasEvidence(item.evidence, sourceId, text)));
}

function checkedReview(value: unknown): value is Review {
  if (!object(value) || !object(value.source) || !Array.isArray(value.records)) return false;
  const { id, text, revision, kind } = value.source;
  if (typeof id !== 'string' || typeof text !== 'string' || !Number.isSafeInteger(revision) || kind !== 'request') return false;
  const ids = new Set<string>();
  return value.records.every((record: unknown) => {
    if (!object(record) || typeof record.id !== 'string' || !record.id || ids.has(record.id)) return false;
    ids.add(record.id);
    return typeof record.type === 'string' && types.has(record.type)
      && typeof record.status === 'string' && statuses.has(record.status)
      && typeof record.commitment === 'string' && modes.has(record.commitment)
      && typeof record.statement === 'string' && typeof record.reason === 'string'
      && [record.actor, record.quantity, record.phase, record.guard, record.field].every(nullableString)
      && (record.evidence === null
        ? record.status === 'missing' || record.status === 'context'
        : record.status !== 'missing' && hasEvidence(record.evidence, id, text))
      && (record.decision === null || hasDecision(record.decision, id, text));
  });
}

function retryDeadline(header: string | null) {
  if (!header) return null;
  const now = Date.now();
  const delay = /^\d+$/.test(header) ? Number(header) * 1_000 : Date.parse(header) - now;
  return Number.isFinite(delay) && delay > 0 ? now + Math.min(delay, 120_000) : null;
}

function responseError(status: number, value: unknown): ReviewError {
  if (object(value) && typeof value.code === 'string' && typeof value.message === 'string'
    && value.message.length <= 300 && typeof value.retryable === 'boolean') {
    return { code: value.code, message: value.message, retryable: value.retryable };
  }
  if (status === 429) return { code: 'review_rate_limited', message: 'Several reviews started recently. Your request is still here. Wait a moment and try again.', retryable: true };
  if (status === 504 || status === 408) return { code: 'timeout', message: 'The review took too long. Your request is ready to retry.', retryable: true };
  if (status === 413) return { code: 'request_too_large', message: 'Shorten the request before running another review.', retryable: false };
  return { code: 'response', message: 'The review service couldn’t finish this request. Try again in a moment.', retryable: true };
}

export async function requestReview(text: string, revision: number, signal: AbortSignal): Promise<Review> {
  const response = await fetch('/api/reviews', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, revision }),
    signal,
  });
  const body: unknown = response.headers.get('content-type')?.toLowerCase().includes('application/json')
    ? await response.json().catch(() => null) : null;

  if (!response.ok) {
    const detail = responseError(response.status, object(body) && body.error);
    if (response.status === 429) {
      throw new ReviewRequestError({ ...detail, code: 'review_rate_limited' }, retryDeadline(response.headers.get('Retry-After')));
    }
    throw new ReviewRequestError(detail);
  }
  if (!object(body) || !checkedReview(body.review)) {
    throw new ReviewRequestError({ code: 'invalid_result', message: 'The review service returned an unreadable result. Your request is ready to retry.', retryable: true });
  }
  if (body.review.source.text !== text || body.review.source.revision !== revision) {
    throw new ReviewRequestError({ code: 'source', message: 'This result didn’t match the submitted message. Try again.', retryable: true });
  }
  return body.review;
}
