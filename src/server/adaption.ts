import { BodyReadError, readJson } from './json.ts';
import { retryAfterSeconds } from '../retry-after.ts';

export const ADAPTION_CHAT_ENDPOINT = 'https://api.prod.adaptionlabs.ai/api/v1/chat/completions';
const DEFAULT_MODEL = 'glm-5.3-flash';
const MAX_RESPONSE_BYTES = 256 * 1024;
const MODEL_ID = /^[\w./:@-]{1,128}$/;
const reasoningEfforts = ['none', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max'] as const;
type ReasoningEffort = typeof reasoningEfforts[number];

export interface AdaptionConfig {
  apiKey: string | undefined;
  model: string;
  timeoutMs: number;
  maxCompletionTokens: number;
  reasoningEffort?: ReasoningEffort;
}

export interface AdaptionUsage {
  promptTokens: number;
  completionTokens: number;
  cachedTokens: number | null;
  reasoningTokens: number | null;
}

export interface Completion {
  content: string;
  model: string;
  usage: AdaptionUsage | null;
}

export type ChatMessage = { role: 'system' | 'user'; content: string };

export type CompletionFormat = {
  type: 'json_schema';
  json_schema: { name: string; strict: true; schema: object };
};

export interface CompletionOptions {
  format?: CompletionFormat;
  signal?: AbortSignal;
  fetchImpl?: typeof fetch;
}

type ProviderErrorCode =
  | 'not_configured'
  | 'timeout'
  | 'cancelled'
  | 'provider_busy'
  | 'provider_quota'
  | 'provider_unavailable'
  | 'provider_invalid_output';

const providerErrors: Record<ProviderErrorCode, [number, string]> = {
  not_configured: [503, 'The review service is preparing its model connection. Try again shortly.'],
  timeout: [504, 'The model took too long to respond. Try submitting the same request again.'],
  cancelled: [408, 'The review was interrupted. You can try again with the same request.'],
  provider_busy: [429, 'The model is receiving too many requests. Wait a moment and try again.'],
  provider_quota: [503, 'The model allowance is temporarily unavailable. Try again later.'],
  provider_unavailable: [502, 'The model connection was interrupted. Try again with the same request.'],
  provider_invalid_output: [502, 'The model did not finish a usable review. Try again with the same request.'],
};

export class AdaptionError extends Error {
  readonly status: number;
  readonly code: ProviderErrorCode;
  readonly usage: AdaptionUsage | null;
  readonly retryAfter: number | null;

  constructor(code: ProviderErrorCode, usage: AdaptionUsage | null = null, retryAfter: number | null = null) {
    const [status, message] = providerErrors[code];
    super(message);
    this.name = 'AdaptionError';
    this.status = status;
    this.code = code;
    this.usage = usage;
    this.retryAfter = retryAfter;
  }
}

export class ExtractionShapeError extends AdaptionError {
  constructor(usage: AdaptionUsage | null = null) {
    super('provider_invalid_output', usage);
    this.name = 'ExtractionShapeError';
  }
}

export function boundedInteger(value: string | undefined, fallback: number, min: number, max: number): number {
  if (value === undefined || !/^\d+$/.test(value)) return fallback;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed >= min && parsed <= max ? parsed : fallback;
}

export function adaptionConfig(env: Record<string, string | undefined> = process.env): AdaptionConfig {
  const model = env.ADAPTION_MODEL?.trim() || DEFAULT_MODEL;
  const reasoningEffort = reasoningEfforts.find((effort) => effort === env.ADAPTION_REASONING_EFFORT)
    ?? (model === DEFAULT_MODEL ? 'none' : undefined);
  return {
    apiKey: MODEL_ID.test(model) ? env.ADAPTION_API_KEY?.trim() || undefined : undefined,
    model: MODEL_ID.test(model) ? model : DEFAULT_MODEL,
    timeoutMs: boundedInteger(env.ADAPTION_TIMEOUT_MS, 40_000, 5_000, 90_000),
    maxCompletionTokens: boundedInteger(env.ADAPTION_MAX_COMPLETION_TOKENS, 5_000, 512, 12_000),
    ...(reasoningEffort ? { reasoningEffort } : {}),
  };
}

export function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function tokenCount(value: unknown): number | null {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : null;
}

function parseUsage(raw: unknown): AdaptionUsage | null {
  if (!isObject(raw)) return null;
  const promptTokens = tokenCount(raw.prompt_tokens);
  const completionTokens = tokenCount(raw.completion_tokens);
  if (promptTokens === null || completionTokens === null) return null;
  const cachedTokens = isObject(raw.prompt_tokens_details) ? tokenCount(raw.prompt_tokens_details.cached_tokens) : null;
  const reasoningTokens = isObject(raw.completion_tokens_details)
    ? tokenCount(raw.completion_tokens_details.reasoning_tokens)
    : null;
  return {
    promptTokens,
    completionTokens,
    cachedTokens: cachedTokens !== null && cachedTokens <= promptTokens ? cachedTokens : null,
    reasoningTokens: reasoningTokens !== null && reasoningTokens <= completionTokens ? reasoningTokens : null,
  };
}

function upstreamError(response: Response): AdaptionError {
  const { status } = response;
  if (status === 401 || status === 403) return new AdaptionError('not_configured');
  if (status === 402) return new AdaptionError('provider_quota');
  if (status === 429) return new AdaptionError('provider_busy', null, retryAfterSeconds(response.headers.get('Retry-After')));
  return new AdaptionError('provider_unavailable');
}

export async function completeAdaption(
  messages: ChatMessage[],
  config: AdaptionConfig,
  { format, signal, fetchImpl = fetch }: CompletionOptions = {},
): Promise<Completion> {
  if (!config.apiKey) throw new AdaptionError('not_configured');
  const deadline = AbortSignal.timeout(config.timeoutMs);
  const combined = signal ? AbortSignal.any([deadline, signal]) : deadline;
  let payload: unknown;
  try {
    const response = await fetchImpl(ADAPTION_CHAT_ENDPOINT, {
      method: 'POST',
      redirect: 'error',
      headers: { authorization: `Bearer ${config.apiKey}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        model: config.model,
        messages,
        response_format: format,
        max_completion_tokens: config.maxCompletionTokens,
        reasoning_effort: config.reasoningEffort,
        temperature: 0,
        store: false,
        stream: false,
      }),
      signal: combined,
    });
    if (!response.ok) {
      void response.body?.cancel().catch(() => undefined);
      throw upstreamError(response);
    }
    try {
      payload = await readJson(response, MAX_RESPONSE_BYTES, combined);
    } catch (error) {
      void response.body?.cancel().catch(() => undefined);
      throw new AdaptionError(error instanceof BodyReadError ? 'provider_unavailable' : 'provider_invalid_output');
    }
  } catch (error) {
    if (deadline.aborted) throw new AdaptionError('timeout');
    if (signal?.aborted) throw new AdaptionError('cancelled');
    if (error instanceof AdaptionError) throw error;
    throw new AdaptionError('provider_unavailable');
  }

  const usage = isObject(payload) ? parseUsage(payload.usage) : null;
  if (!isObject(payload) || !Array.isArray(payload.choices) || payload.choices.length !== 1) {
    throw new AdaptionError('provider_invalid_output', usage);
  }
  const choice: unknown = payload.choices[0];
  if (!isObject(choice) || !isObject(choice.message)) {
    throw new AdaptionError('provider_invalid_output', usage);
  }
  const { content, refusal, tool_calls, function_call } = choice.message;
  if (refusal || function_call || (Array.isArray(tool_calls) && tool_calls.length)) {
    throw new AdaptionError('provider_invalid_output', usage);
  }
  const hasContent = typeof content === 'string' && content.trim().length > 0;
  if (format && (choice.finish_reason === 'length' || (choice.finish_reason === 'stop' && !hasContent))) {
    throw new ExtractionShapeError(usage);
  }
  if (choice.finish_reason !== 'stop' || !hasContent) {
    throw new AdaptionError('provider_invalid_output', usage);
  }
  return {
    content,
    model: typeof payload.model === 'string' && MODEL_ID.test(payload.model) ? payload.model : config.model,
    usage,
  };
}
