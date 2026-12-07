export class BodyTooLargeError extends Error {}

export async function readJson(message: Request | Response, maxBytes: number): Promise<unknown> {
  const declaredLength = Number(message.headers.get('content-length'));
  if (declaredLength > maxBytes) throw new BodyTooLargeError();
  if (message.body === null) throw new SyntaxError('Expected a JSON body');

  const decoder = new TextDecoder('utf-8', { fatal: true });
  const reader = message.body.getReader();
  let bytes = 0;
  let text = '';
  let finished = false;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxBytes) throw new BodyTooLargeError();
      text += decoder.decode(value, { stream: true });
    }
    finished = true;
    return JSON.parse(text + decoder.decode()) as unknown;
  } finally {
    if (!finished) void reader.cancel().catch(() => undefined);
    reader.releaseLock();
  }
}
