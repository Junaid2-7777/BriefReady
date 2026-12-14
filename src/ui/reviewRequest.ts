import { commitments, MAX_SOURCE_LENGTH, recordTypes } from '../core/model.ts';
import { holdReasons, type HoldReason, type IntakeResult, type IntakeSpan } from '../core/intake.ts';
import type { Review, ReviewError, Source } from '../core/model.ts';
import { retryAfterSeconds } from '../retry-after.ts';

const statuses = new Set(['confirmed', 'unclear', 'missing', 'context']);
const types = new Set<string>(recordTypes);
const modes = new Set<string>(commitments);

export class ReviewRequestError extends Error {
  readonly detail: ReviewError;
  readonly retryAt: number | null;
  constructor(detail: ReviewError, retryAt: number | null = null) {
    super(detail.message);
    this.name = 'ReviewRequestError';
    this.detail = detail;
    this.retryAt = retryAt;
  }
}

function object(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function nullableString(value: unknown) {
  return value === null || typeof value === 'string';
}

function hasSpan(value: unknown, sourceId: string, text: string): value is IntakeSpan {
  if (!object(value) || value.sourceId !== sourceId) return false;
  const { start, end, clauseStart, clauseEnd } = value;
  return typeof start === 'number' && Number.isInteger(start) && typeof end === 'number' && Number.isInteger(end)
    && typeof clauseStart === 'number' && Number.isInteger(clauseStart) && typeof clauseEnd === 'number' && Number.isInteger(clauseEnd)
    && 0 <= clauseStart && clauseStart <= start && start < end && end <= clauseEnd && clauseEnd <= text.length
    && value.quote === text.slice(start, end);
}

function hasEvidence(value: unknown, sourceId: string, text: string) {
  return object(value) && typeof value.reason === 'string' && hasSpan(value, sourceId, text);
}

function spans(value: unknown, source: Source): value is IntakeSpan[] {
  if (!Array.isArray(value) || value.length > 8) return false;
  let previous = 0;
  for (const span of value) {
    if (!hasSpan(span, source.id, source.text) || span.clauseStart < previous || span.quote.length > 240
      || span.clauseEnd - span.clauseStart > 600 || !span.quote.trim()) return false;
    previous = span.clauseEnd;
  }
  return true;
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

function checkedSource(value: unknown): value is Source {
  return object(value) && typeof value.id === 'string' && !!value.id.trim() && typeof value.text === 'string'
    && Number.isSafeInteger(value.revision) && value.kind === 'request';
}

function checkedReview(value: unknown): value is Review {
  if (!object(value) || !checkedSource(value.source) || !Array.isArray(value.records)) return false;
  const { id, text } = value.source;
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

function responseError(status: number, value: unknown): ReviewError {
  if (object(value) && typeof value.code === 'string' && typeof value.message === 'string'
    && value.message.length <= 300 && typeof value.retryable === 'boolean') {
    return { code: value.code, message: value.message, retryable: value.retryable };
  }
  if (status === 429) return { code: 'review_rate_limited', message: 'Several reviews started recently. Your request is still here. Wait a moment and try again.', retryable: true };
  if (status === 504 || status === 408) return { code: 'timeout', message: 'The review took too long. Your request is ready to retry.', retryable: true };
  if (status === 400) return { code: 'invalid_request', message: 'The request was incomplete or unreadable. Check the text or paste it again.', retryable: false };
  if (status === 413) return { code: 'request_too_large', message: `Shorten the request to ${MAX_SOURCE_LENGTH.toLocaleString('en-US')} characters or fewer.`, retryable: false };
  if (status === 415) return { code: 'unsupported_media_type', message: 'The service couldn’t read the request format. Paste the message as plain text.', retryable: false };
  if (status === 422) return { code: 'verification_failed', message: 'We couldn’t match the suggested work to your request. Check the wording or retry with the same text.', retryable: true };
  return { code: 'response', message: 'The review service couldn’t finish this request. Try again in a moment.', retryable: true };
}

function invalidResult(): never {
  throw new ReviewRequestError({ code: 'invalid_result', message: 'The review service returned an unreadable result. Your request is ready to retry.', retryable: true });
}

export function parseReviewResponse(body: unknown, text: string, revision: number): IntakeResult {
  if (!object(body) || 'error' in body) invalidResult();
  function requireSource(source: Source) {
    if (source.text !== text || source.revision !== revision) {
      throw new ReviewRequestError({ code: 'source', message: 'This result didn’t match the submitted message. Try again.', retryable: true });
    }
  }
  if (body.outcome === 'held') {
    if ('review' in body || 'records' in body || !checkedSource(body.source) || !object(body.intake)
      || 'kind' in body.intake || 'excluded' in body.intake) invalidResult();
    requireSource(body.source);
    const { reason, evidence } = body.intake;
    if (!holdReasons.includes(reason as HoldReason) || !spans(evidence, body.source)
      || (!evidence.length && reason !== 'needs_context')) invalidResult();
    return { outcome: 'held', source: body.source, intake: { reason: reason as HoldReason, evidence } };
  }
  if ('source' in body || !checkedReview(body.review)) invalidResult();
  const { review } = body;
  requireSource(review.source);
  // An already-open workspace can still use the server after rollback.
  if (!('outcome' in body) && !('intake' in body)) {
    return { outcome: 'reviewed', review, intake: { kind: 'unclassified', excluded: [] } };
  }
  if (body.outcome !== 'reviewed' || !object(body.intake) || 'reason' in body.intake || 'evidence' in body.intake
    || !review.records.length) invalidResult();
  const { kind, excluded } = body.intake;
  if ((kind !== 'project' && kind !== 'mixed' && kind !== 'unclassified') || !spans(excluded, review.source)
    || (kind === 'mixed') !== (excluded.length > 0)) invalidResult();
  if (kind === 'mixed') {
    if (!review.records.some(record => record.evidence && record.status !== 'context')) invalidResult();
    for (const record of review.records) {
      const proof = [record.evidence, ...(record.decision?.excludedAlternatives.map(item => item.evidence) ?? [])];
      if (proof.some(item => item && excluded.some(span =>
        span.clauseStart < item.clauseEnd && item.clauseStart < span.clauseEnd))) invalidResult();
    }
  }
  return { outcome: 'reviewed', review, intake: { kind, excluded } };
}

export type WorkspaceResult = IntakeResult & { bankHolidays?: true };

export async function requestReview(text: string, revision: number, signal: AbortSignal): Promise<WorkspaceResult> {
  const response = await fetch('/api/reviews', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, revision, intake: 'v1' }),
    signal,
  });
  const body: unknown = response.headers.get('content-type')?.toLowerCase().includes('application/json')
    ? await response.json().catch(() => null) : null;

  if (!response.ok) {
    const detail = responseError(response.status, object(body) && body.error);
    const now = Date.now();
    const wait = detail.retryable ? retryAfterSeconds(response.headers.get('Retry-After'), now) : null;
    throw new ReviewRequestError(response.status === 429 ? { ...detail, code: 'review_rate_limited' } : detail,
      wait ? now + wait * 1_000 : null);
  }
  const result = parseReviewResponse(body, text, revision);
  return result.outcome === 'reviewed' && object(body) && object(body.meta) && body.meta.bankHolidays === true
    ? { ...result, bankHolidays: true } : result;
}
