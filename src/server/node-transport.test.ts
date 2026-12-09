import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { get, request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { test, type TestContext } from 'node:test';
import { fileURLToPath } from 'node:url';

function interruptedUpload(url: URL): Promise<{ status: number | undefined; connection: string | undefined; body: string }> {
  return new Promise((resolve, reject) => {
    const upload = request(url, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': '25' },
    }, (response) => {
      const chunks: Buffer[] = [];
      response.on('data', (chunk: Buffer) => chunks.push(chunk));
      response.on('error', reject);
      response.on('end', () => resolve({
        status: response.statusCode, connection: response.headers.connection, body: Buffer.concat(chunks).toString('utf8'),
      }));
    });
    upload.setTimeout(5_000, () => upload.destroy(new Error('The timed-out upload received no response')));
    upload.on('error', reject);
    // Simulate a caller whose connection remains open after writing the first byte.
    upload.write('{');
  });
}

async function startServer(t: TestContext, cwd: string | URL = new URL('../..', import.meta.url)) {
  const server = spawn(process.execPath, [fileURLToPath(new URL('../../server.ts', import.meta.url))], {
    cwd,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, PORT: '0', BRIEFREADY_HOST: '127.0.0.1', BRIEFREADY_BODY_TIMEOUT_MS: '1000', ADAPTION_API_KEY: '' },
  });
  t.after(async () => {
    if (server.exitCode !== null || server.signalCode !== null) return;
    const closed = once(server, 'close');
    server.kill();
    await closed;
  });
  const lines = createInterface(server.stdout);
  return new Promise<string>((resolve, reject) => {
    lines.once('line', (line) => resolve(line.replace('BriefReady at ', '')));
    server.once('error', reject);
    server.once('exit', (code) => reject(new Error(`Standalone server exited during setup (${code})`)));
  });
}

test('The standalone Node transport accepts the browser host and returns a typed response for a stalled upload', { timeout: 12_000 }, async (t) => {
  const address = await startServer(t);
  const url = new URL('/api/reviews', address);
  const origin = `http://localhost:${url.port}`;
  const sameOrigin = await fetch(new URL(url.pathname, origin), {
    method: 'POST', signal: AbortSignal.timeout(5_000),
    headers: { 'Content-Type': 'application/json', origin },
    body: JSON.stringify({ text: 'Add a contact page.', revision: 1 }),
  });
  assert.equal(sameOrigin.status, 503);
  assert.equal((await sameOrigin.json()).error.code, 'not_configured');
  assert.match(sameOrigin.headers.get('content-security-policy') ?? '', /frame-ancestors 'none'/);

  const unsupportedHost = await new Promise<number | undefined>((resolve, reject) => {
    const health = get(new URL('/api/health', address), { headers: { host: 'workspace.example' } }, (response) => {
      response.resume();
      resolve(response.statusCode);
    });
    health.on('error', reject);
  });
  assert.equal(unsupportedHost, 400);

  const interrupted = await interruptedUpload(url);
  assert.equal(interrupted.status, 408);
  assert.equal(interrupted.connection, 'close');
  assert.equal(JSON.parse(interrupted.body).error.code, 'request_body_timeout');
});

test('The production server opens workspace links with a trailing slash and serves WebP frames as images', async (t) => {
  const cwd = await mkdtemp(join(tmpdir(), 'briefready-pages-'));
  const dist = join(cwd, 'dist');
  await mkdir(dist);
  await Promise.all([
    writeFile(join(dist, 'app.html'), '<body data-page="app">'),
    writeFile(join(dist, 'frame.webp'), 'synthetic frame'),
  ]);
  const address = await startServer(t, cwd);
  t.after(() => rm(cwd, { recursive: true, force: true }));
  const page = await fetch(new URL('/app/?example=booking', address));
  assert.equal(page.status, 200);
  assert.match(await page.text(), /data-page="app"/u);
  const frame = await fetch(new URL('/frame.webp', address), { method: 'HEAD' });
  assert.equal(frame.status, 200);
  assert.equal(frame.headers.get('content-type'), 'image/webp');
});
