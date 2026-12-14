import { randomUUID } from 'node:crypto';
import type { IntakeMode, IntakeResult } from '../core/intake.ts';
import { closedProjectIntake } from '../core/closed-project-intake.ts';
import { exactEditIntake } from '../core/exact-edit-intake.ts';
import { MAX_SOURCE_LENGTH, type Review, type ReviewError, type Source } from '../core/model.ts';
import { reviewIntake, reviewWithAssistedAsides } from '../core/relevance.ts';
import { assessGuardedRequest } from '../core/guarded-request-intake.ts';
import { assessRequest, guardedRelevance, maskExcluded, possibleConversationalHold, restoreProjectSource } from '../core/request-intake.ts';
import { sparseProjectIntake } from '../core/sparse-project-intake.ts';
import { VerificationError, verify, verifySparseWebsite } from '../core/verify.ts';
import { AdaptionError, ExtractionShapeError, adaptionConfig, boundedInteger, isObject, type AdaptionUsage } from './adaption.ts';
import { BROAD_RELEVANCE_VERSION, EXTRACTOR_VERSION, GUARDED_RELEVANCE_VERSION, QUALITY_EXTRACTOR_VERSION, extractAdaption, verificationRepairHints, type RepairReason, type VerificationRepairHint } from './extract.ts';
import { BodyTooLargeError, readJson } from './json.ts';
import { createReviewLimiter } from './rate-limit.ts';
import { productionSecurityHeaders } from './security-headers.ts';

const MAX_REQUEST_BYTES = MAX_SOURCE_LENGTH * 6 + 1_024;
const REQUEST_CEILING_MS = 55_000;
const MIN_REPAIR_BUDGET_MS = 10_000;

interface ReviewMetadata {
  provider: 'Adaption' | 'BriefReady';
  model: string | null;
  extractor: string;
  durationMs: number;
  sourceCodeUnits: number;
  usage: AdaptionUsage | null;
  attempts: number;
  firstFailure?: RepairReason;
}

function json(body: object, status = 200, headers?: Record<string, string>): Response {
  return Response.json(body, {
    status,
    headers: {
      ...productionSecurityHeaders,
      'Cache-Control': 'no-store',
      ...headers,
    },
  });
}

function failure(status: number, error: ReviewError, headers?: Record<string, string>, meta?: ReviewMetadata): Response {
  return json({ error, meta }, status, headers);
}

function tooLarge(): Response {
  return failure(413, {
    code: 'request_too_large', message: `Shorten the request to ${MAX_SOURCE_LENGTH.toLocaleString('en-US')} characters or fewer.`, retryable: false,
  });
}

function wrongMethod(method: 'GET' | 'POST'): Response {
  return failure(405, { code: 'method_not_allowed', message: `Use ${method} for this endpoint.`, retryable: false }, { Allow: method });
}

function browserOriginAllowed(request: Request, origin: string): boolean {
  const fetchSite = request.headers.get('sec-fetch-site');
  const browserOrigin = request.headers.get('origin');
  return fetchSite !== 'cross-site' && fetchSite !== 'same-site' && (browserOrigin === null || browserOrigin === origin);
}

function limitReached(scope: 'client' | 'instance', retryAfter: number): Response {
  const error = scope === 'client'
    ? { code: 'review_rate_limited', message: 'Too many reviews were started on this connection. Your request is ready to retry.', retryable: true }
    : { code: 'service_busy', message: 'BriefReady is reviewing several requests. Wait a moment and try again.', retryable: true };
  return failure(429, error, { 'Retry-After': String(retryAfter) });
}

function recoverableReason(error: unknown): RepairReason | undefined {
  if (error instanceof VerificationError) return 'verification_failed';
  if (error instanceof ExtractionShapeError) return 'provider_invalid_output';
  return undefined;
}

function combinedUsage(a: AdaptionUsage | null, b: AdaptionUsage | null): AdaptionUsage | null {
  if (!a || !b) return null;
  const promptTokens = a.promptTokens + b.promptTokens;
  const completionTokens = a.completionTokens + b.completionTokens;
  if (!Number.isSafeInteger(promptTokens) || !Number.isSafeInteger(completionTokens)) return null;
  return {
    promptTokens, completionTokens,
    cachedTokens: a.cachedTokens === null || b.cachedTokens === null ? null : a.cachedTokens + b.cachedTokens,
    reasoningTokens: a.reasoningTokens === null || b.reasoningTokens === null ? null : a.reasoningTokens + b.reasoningTokens,
  };
}

interface RequestPeer {
  // This is provided by a hosting adapter, never by a public request header or JSON property.
  address?: string;
}

export function createApiHandler({
  env = process.env,
  extract = extractAdaption,
  now = () => performance.now(),
  allowRepair = true,
}: {
  env?: Record<string, string | undefined>;
  extract?: typeof extractAdaption;
  now?: () => number;
  allowRepair?: boolean;
} = {}): (request: Request, peer?: RequestPeer) => Promise<Response> {
  const config = adaptionConfig(env);
  const preference = env.BRIEFREADY_INTAKE ?? 'guarded';
  const intakeMode: IntakeMode = preference === 'v1' || preference === 'v2' || preference === 'screen' || preference === 'guarded' || preference === 'assist' ||
    preference === 'mixed' || preference === 'review' ? preference : 'off';
  const maxConcurrent = boundedInteger(env.BRIEFREADY_MAX_CONCURRENT_REVIEWS, 8, 1, 24);
  const startsPerMinute = boundedInteger(env.BRIEFREADY_MAX_REVIEWS_PER_MINUTE, 180, 1, 600);
  const clientStartsPerMinute = boundedInteger(env.BRIEFREADY_MAX_REVIEWS_PER_CLIENT_PER_MINUTE, 30, 1, 240);
  const bodyTimeoutMs = boundedInteger(env.BRIEFREADY_BODY_TIMEOUT_MS, 10_000, 1_000, 30_000);
  const reserve = createReviewLimiter(startsPerMinute, clientStartsPerMinute);
  const offerLookup = env.BRIEFREADY_BANK_HOLIDAYS === '1' ? { bankHolidays: true } : {};
  const guardedConversation = env.BRIEFREADY_CONVERSATIONAL_HOLDS === '1';
  const contextualIntake = env.BRIEFREADY_CONTEXTUAL_INTAKE === '1';
  const broadRelevance = contextualIntake && env.BRIEFREADY_BROAD_RELEVANCE === '1';
  const screenFragments = contextualIntake && env.BRIEFREADY_SCREEN_FRAGMENTS === '1';
  let active = 0;

  return async function api(request, peer) {
    const { pathname, origin } = new URL(request.url);
    if (pathname === '/api/health') {
      if (request.method !== 'GET') return wrongMethod('GET');
      return json({
        status: config.apiKey ? 'ready' : 'unconfigured',
        provider: 'Adaption',
        model: config.model,
        configuration: intakeMode === 'assist' ? QUALITY_EXTRACTOR_VERSION : EXTRACTOR_VERSION,
        intake: intakeMode,
        ...(intakeMode === 'guarded' && guardedConversation && { conversationalHolds: true }),
        ...(intakeMode === 'guarded' && contextualIntake && { contextualIntake: true }),
        ...(intakeMode === 'guarded' && broadRelevance && { broadRelevance: true }),
        ...(intakeMode === 'guarded' && screenFragments && { screenFragments: true }),
      }, config.apiKey ? 200 : 503);
    }
    if (pathname !== '/api/reviews') {
      return failure(404, { code: 'not_found', message: 'This API endpoint does not exist.', retryable: false });
    }
    if (request.method !== 'POST') return wrongMethod('POST');
    if (!browserOriginAllowed(request, origin)) {
      return failure(403, { code: 'cross_site', message: 'Open BriefReady to review the request.', retryable: false });
    }
    const contentType = request.headers.get('content-type')?.split(';', 1)[0]?.trim().toLowerCase();
    if (contentType !== 'application/json') {
      return failure(415, { code: 'unsupported_media_type', message: 'Send the request as JSON.', retryable: false });
    }
    const contentEncoding = request.headers.get('content-encoding')?.trim().toLowerCase();
    if (contentEncoding && contentEncoding !== 'identity') {
      return failure(415, { code: 'unsupported_content_encoding', message: 'Send the request as uncompressed JSON.', retryable: false });
    }

    const requestStartedAt = now();
    const bodyDeadline = AbortSignal.timeout(bodyTimeoutMs);
    let body: unknown;
    try {
      body = await readJson(request, MAX_REQUEST_BYTES, AbortSignal.any([request.signal, bodyDeadline]));
    } catch (error) {
      if (request.signal.aborted) {
        const interrupted = new AdaptionError('cancelled');
        return failure(interrupted.status, { code: interrupted.code, message: interrupted.message, retryable: true });
      }
      if (bodyDeadline.aborted) {
        return failure(408, { code: 'request_body_timeout', message: 'The request took too long to upload. Try again with the same request.', retryable: true });
      }
      if (error instanceof BodyTooLargeError) return tooLarge();
      return failure(400, { code: 'invalid_request', message: 'The review request was incomplete or unreadable.', retryable: false });
    }
    if (!isObject(body) || typeof body.text !== 'string' || !body.text.trim()
      || typeof body.revision !== 'number' || !Number.isSafeInteger(body.revision) || body.revision < 0) {
      return failure(400, { code: 'invalid_request', message: 'Paste a client request before starting a review.', retryable: false });
    }
    if (body.text.length > MAX_SOURCE_LENGTH) return tooLarge();
    if (body.intake !== undefined && body.intake !== 'v1') {
      return failure(400, { code: 'invalid_intake', message: 'This review format isn’t supported. Reload the workspace and try again.', retryable: false });
    }
    const mode = body.intake === 'v1' ? intakeMode : 'off';
    if (request.signal.aborted) {
      const error = new AdaptionError('cancelled');
      return failure(error.status, { code: error.code, message: error.message, retryable: true });
    }

    if (active >= maxConcurrent) return limitReached('instance', 5);
    const startedAt = now();
    const limit = reserve(peer ?? {}, startedAt);
    if (limit) return limitReached(limit.scope, limit.retryAfter);

    active += 1;
    const source: Source = { id: randomUUID(), text: body.text, revision: body.revision, kind: 'request' };
    const modern = mode === 'v2' || mode === 'screen' || mode === 'guarded' || mode === 'assist';
    const legacyIntake = mode === 'v1' || mode === 'mixed' || mode === 'review';
    const guarded = mode === 'guarded' || mode === 'assist' ? assessGuardedRequest(source) : null;
    const intake = guarded && ('outcome' in guarded || mode === 'guarded') ? guarded
      : modern ? assessRequest(source, mode === 'v2' || mode === 'assist', mode === 'assist') : { excluded: [] };
    const exclusions = 'excluded' in intake ? intake.excluded : [];
    const contextual = mode === 'guarded' && contextualIntake && !('outcome' in intake) ?
      guardedRelevance(source, broadRelevance, screenFragments) : null;
    const possibleAsides = mode === 'assist' ? exclusions : contextual ? [...contextual.asides, ...contextual.supplemental] : [];
    const supplementalStart = contextual?.asides.length ?? possibleAsides.length;
    const broaderAsides = supplementalStart < possibleAsides.length;
    const excluded = mode === 'assist' ? [] : exclusions;
    const conversationAllowed = mode === 'assist' || mode === 'guarded' && guardedConversation;
    const possibleHold = contextual?.hold ?? (conversationAllowed && !('outcome' in intake) && possibleAsides.length === 0
      ? possibleConversationalHold(source) : null);
    const guardedExtraction = contextual !== null && Boolean(contextual.hold || possibleAsides.length);
    const assistedExtraction = !guardedExtraction && (mode === 'assist' || possibleHold !== null);
    const project = maskExcluded(source, excluded);
    const deadlineAt = Math.min(requestStartedAt + REQUEST_CEILING_MS, startedAt + config.timeoutMs);
    const modelDeadline = AbortSignal.timeout(Math.max(0, Math.ceil(deadlineAt - now())));
    const signal = AbortSignal.any([request.signal, modelDeadline]);
    let usage: AdaptionUsage | null = null;
    let model = config.model;
    let attempts = 0;
    let firstFailure: RepairReason | undefined;
    const metadata = (): ReviewMetadata => ({
      provider: 'Adaption', model, extractor: guardedExtraction && attempts > 0 ?
        (broaderAsides || broadRelevance && contextual?.hold ? BROAD_RELEVANCE_VERSION : GUARDED_RELEVANCE_VERSION)
        : mode === 'assist' || assistedExtraction && attempts > 0 ? QUALITY_EXTRACTOR_VERSION
        : `${EXTRACTOR_VERSION}${mode === 'v2' ? '-scope-v2' : legacyIntake ? '-intake-v1' : ''}`,
      durationMs: Math.round(now() - startedAt), sourceCodeUnits: source.text.length, usage, attempts,
      ...(firstFailure ? { firstFailure } : {}),
    });
    const deadlineError = () => request.signal.aborted ? new AdaptionError('cancelled')
      : modelDeadline.aborted || now() >= deadlineAt ? new AdaptionError('timeout') : null;
    const requireAvailableTime = () => {
      const error = deadlineError();
      if (error) throw error;
    };
    const recordUsage = (value: AdaptionUsage | null) => { usage = attempts === 1 ? value : combinedUsage(usage, value); };
    const checkedProject = (review: Review): IntakeResult | { review: Review } => {
      if (mode === 'off') return { review };
      return { outcome: 'reviewed', review: restoreProjectSource(review, source, excluded),
        intake: { kind: excluded.length ? 'mixed' : 'project', excluded } };
    };

    async function attempt(repairReason?: RepairReason, repairHint?: VerificationRepairHint): Promise<IntakeResult | { review: Review }> {
      requireAvailableTime();
      attempts += 1;
      if (repairReason) firstFailure = repairReason;
      let extracted: Awaited<ReturnType<typeof extractAdaption>>;
      try {
        extracted = await extract(project.text, config, {
          signal, ...(repairReason && { repairReason }), ...(repairHint && { repairHint }),
          ...(legacyIntake && { intake: 'v1' }), ...(mode === 'v2' && { scopeOnly: true }),
          ...(mode === 'guarded' && { recoverAdvisoryIds: true }),
          ...((assistedExtraction || guardedExtraction) && { quality: assistedExtraction, guardedRelevance: guardedExtraction,
            ...(broaderAsides && { broaderAsides: true }),
            possibleAsides: possibleAsides.map(span => span.quote), screenConversation: Boolean(possibleHold) }),
        });
      } catch (error) {
        if (error instanceof AdaptionError) recordUsage(error.usage);
        throw error;
      }
      model = extracted.model;
      recordUsage(extracted.usage);
      requireAvailableTime();
      if (possibleHold && extracted.unrelated && extracted.candidates.records.length === 0) return possibleHold;
      const approved = possibleAsides.filter((_, index) => extracted.approvedAsides?.includes(index));
      const supplementalApproved = possibleAsides.slice(supplementalStart).some(span => approved.includes(span));
      const fallback = supplementalApproved ? contextual?.asides.filter(span => approved.includes(span)) : undefined;
      const result = legacyIntake ? reviewIntake(source, extracted.candidates, extracted.relevance ?? [], mode)
        : mode === 'assist' || guardedExtraction && possibleAsides.length > 0 ?
          reviewWithAssistedAsides(source, extracted.candidates, approved, { guarded: guardedExtraction, fallback })
        : checkedProject(verify(project, extracted.candidates));
      requireAvailableTime();
      return result;
    }

    try {
      if ('outcome' in intake) {
        return json({ ...intake, meta: { ...metadata(), provider: 'BriefReady', model: null } });
      }
      const edit = exactEditIntake(project.text);
      let local = verifySparseWebsite(project) ?? (modern ? sparseProjectIntake(project) : null);
      if (!local && mode === 'guarded') local = closedProjectIntake(project);
      if (!local && edit) {
        try {
          const checked = verify(project, { records: edit });
          if (edit.every((candidate) => checked.records.some((record) =>
            record.id === candidate.id && record.type === candidate.type && record.status === 'confirmed'))) local = checked;
        } catch (error) {
          if (!(error instanceof VerificationError)) throw error;
        }
      }
      if (local) {
        return json({ ...checkedProject(local), meta: { ...metadata(), ...offerLookup, provider: 'BriefReady', model: null } });
      }
      if (!config.apiKey) {
        const error = new AdaptionError('not_configured');
        return failure(error.status, { code: error.code, message: error.message, retryable: true });
      }
      let result: Awaited<ReturnType<typeof attempt>>;
      try {
        result = await attempt();
      } catch (error) {
        const reason = recoverableReason(error);
        const retryAt = now();
        if (!allowRepair || !reason || signal.aborted || deadlineAt - retryAt < MIN_REPAIR_BUDGET_MS || reserve(null, retryAt)) throw error;
        const hint = error instanceof VerificationError && Object.hasOwn(verificationRepairHints, error.message)
          ? error.message as VerificationRepairHint : undefined;
        result = await attempt(reason, hint);
      }
      return json({ ...result, meta: { ...metadata(), ...('outcome' in result && result.outcome === 'held' ? {} : offerLookup) } });
    } catch (caught) {
      const error = deadlineError() ?? caught;
      if (error instanceof AdaptionError) {
        const headers = error.status === 429 ? { 'Retry-After': String(error.retryAfter ?? 5) } : undefined;
        return failure(error.status, { code: error.code, message: error.message, retryable: true }, headers, metadata());
      }
      if (error instanceof VerificationError) {
        if (modern && error.message === 'no-checkable-records') return failure(422, {
          code: 'needs_project_details',
          message: 'We couldn’t find work to put in a project brief. Add what you want someone to do, and include a goal, deliverable or constraint.',
          retryable: false,
        }, undefined, metadata());
        return failure(422, {
          code: 'verification_failed',
          message: 'Some model suggestions could not be matched to the request. Your text is ready to retry.',
          retryable: true,
        }, undefined, metadata());
      }
      return failure(500, {
        code: 'review_failed', message: 'The review could not finish. Try again with the same request.', retryable: true,
      }, undefined, metadata());
    } finally {
      active -= 1;
    }
  };
}

export const handleApi = createApiHandler();
