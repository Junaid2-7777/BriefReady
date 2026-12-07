import { randomUUID } from 'node:crypto';
import { MAX_SOURCE_LENGTH, type ReviewError, type Source } from '../core/model.ts';
import { VerificationError, verify } from '../core/verify.ts';
import { AdaptionError, adaptionConfig, boundedInteger, isObject, type AdaptionUsage } from './adaption.ts';
import { EXTRACTOR_VERSION, extractAdaption } from './extract.ts';
import { BodyTooLargeError, readJson } from './json.ts';

const MAX_REQUEST_BYTES = MAX_SOURCE_LENGTH * 6 + 1_024;
const WINDOW_MS = 60_000;

interface ReviewMetadata {
  provider: 'Adaption';
  model: string;
  extractor: string;
  durationMs: number;
  sourceCodeUnits: number;
  usage: AdaptionUsage | null;
}

function json(body: object, status = 200, headers?: Record<string, string>): Response {
  return Response.json(body, {
    status,
    headers: {
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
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

export function createApiHandler({
  env = process.env,
  extract = extractAdaption,
}: {
  env?: Record<string, string | undefined>;
  extract?: typeof extractAdaption;
} = {}): (request: Request) => Promise<Response> {
  const config = adaptionConfig(env);
  const maxConcurrent = boundedInteger(env.BRIEFREADY_MAX_CONCURRENT_REVIEWS, 3, 1, 12);
  const startsPerMinute = boundedInteger(env.BRIEFREADY_MAX_REVIEWS_PER_MINUTE, 30, 1, 240);
  const recentStarts: number[] = [];
  let active = 0;

  return async function api(request) {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/health') {
      if (request.method !== 'GET') return wrongMethod('GET');
      return json({
        status: config.apiKey ? 'ready' : 'unconfigured',
        provider: 'Adaption',
        model: config.model,
        configuration: EXTRACTOR_VERSION,
      }, config.apiKey ? 200 : 503);
    }
    if (pathname !== '/api/reviews') {
      return failure(404, { code: 'not_found', message: 'This API endpoint does not exist.', retryable: false });
    }
    if (request.method !== 'POST') return wrongMethod('POST');
    if (request.headers.get('sec-fetch-site') === 'cross-site') {
      return failure(403, { code: 'cross_site', message: 'Open BriefReady to review the request.', retryable: false });
    }
    const contentType = request.headers.get('content-type')?.split(';', 1)[0]?.trim().toLowerCase();
    if (contentType !== 'application/json') {
      return failure(415, { code: 'unsupported_media_type', message: 'Send the request as JSON.', retryable: false });
    }

    let body: unknown;
    try {
      body = await readJson(request, MAX_REQUEST_BYTES);
    } catch (error) {
      if (error instanceof BodyTooLargeError) return tooLarge();
      return failure(400, { code: 'invalid_request', message: 'The review request was incomplete or unreadable.', retryable: false });
    }
    if (!isObject(body) || typeof body.text !== 'string' || !body.text.trim()
      || typeof body.revision !== 'number' || !Number.isSafeInteger(body.revision) || body.revision < 0) {
      return failure(400, { code: 'invalid_request', message: 'Paste a client request before starting a review.', retryable: false });
    }
    if (body.text.length > MAX_SOURCE_LENGTH) return tooLarge();
    if (!config.apiKey || request.signal.aborted) {
      const error = new AdaptionError(config.apiKey ? 'cancelled' : 'not_configured');
      return failure(error.status, { code: error.code, message: error.message, retryable: true });
    }

    const now = performance.now();
    while (recentStarts[0] !== undefined && now - recentStarts[0] >= WINDOW_MS) recentStarts.shift();
    if (active >= maxConcurrent || recentStarts.length >= startsPerMinute) {
      const retryAfter = recentStarts.length >= startsPerMinute
        ? Math.ceil((WINDOW_MS - (now - recentStarts[0]!)) / 1_000)
        : 5;
      return failure(429, {
        code: 'service_busy', message: 'BriefReady is reviewing several requests. Wait a moment and try again.', retryable: true,
      }, { 'Retry-After': String(retryAfter) });
    }

    recentStarts.push(now);
    active += 1;
    const source: Source = { id: randomUUID(), text: body.text, revision: body.revision, kind: 'request' };
    let usage: AdaptionUsage | null = null;
    let model = config.model;
    const metadata = (): ReviewMetadata => ({
      provider: 'Adaption', model, extractor: EXTRACTOR_VERSION,
      durationMs: Math.round(performance.now() - now), sourceCodeUnits: source.text.length, usage,
    });

    try {
      const extracted = await extract(source.text, config, { signal: request.signal });
      ({ usage, model } = extracted);
      const review = verify(source, extracted.candidates);
      return json({ review, meta: metadata() });
    } catch (error) {
      if (error instanceof AdaptionError) {
        usage = error.usage;
        return failure(error.status, { code: error.code, message: error.message, retryable: true }, undefined, metadata());
      }
      if (error instanceof VerificationError) {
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
