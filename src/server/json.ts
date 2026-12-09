export class BodyTooLargeError extends Error {}
export class BodyReadError extends Error {}

export async function readJson(message: Request | Response, maxBytes: number, signal?: AbortSignal): Promise<unknown> {
  const declaredLength = message.headers.get('content-length');
  if (declaredLength !== null && !/^\d+$/.test(declaredLength)) throw new SyntaxError('Invalid body length');
  if (declaredLength !== null && Number(declaredLength) > maxBytes) throw new BodyTooLargeError();
  if (message.body === null) throw new SyntaxError('Expected a JSON body');

  const decoder = new TextDecoder('utf-8', { fatal: true });
  const reader = message.body.getReader();
  const cancel = () => { void reader.cancel().catch(() => undefined); };
  signal?.addEventListener('abort', cancel, { once: true });
  let bytes = 0;
  let text = '';
  let finished = false;
  try {
    signal?.throwIfAborted();
    while (true) {
      const { value, done } = await reader.read().catch(() => { throw new BodyReadError(); });
      signal?.throwIfAborted();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxBytes) throw new BodyTooLargeError();
      text += decoder.decode(value, { stream: true });
    }
    finished = true;
    return JSON.parse(text + decoder.decode()) as unknown;
  } finally {
    signal?.removeEventListener('abort', cancel);
    if (!finished) cancel();
    reader.releaseLock();
  }
}
