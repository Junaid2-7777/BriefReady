import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { Readable } from 'node:stream';
import type { ReadableStream as NodeReadableStream } from 'node:stream/web';
import { handleApi } from './src/server/api.ts';

const dev = process.argv.includes('--dev');
const port = Number(process.env.PORT || (dev ? 5173 : 4173));
const host = process.env.BRIEFREADY_HOST || '127.0.0.1';
const output = resolve('dist');
const contentTypes: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.png': 'image/png',
};

const app = createServer(async (incoming, outgoing) => {
  try {
    const url = new URL(incoming.url ?? '/', `http://${host}:${port}`);
    const method = incoming.method ?? 'GET';
    if (url.pathname.startsWith('/api/')) {
      const abort = new AbortController();
      outgoing.on('close', () => abort.abort());
      const hasBody = method !== 'GET' && method !== 'HEAD';
      const request = new Request(url, {
        method,
        headers: new Headers(Object.entries(incoming.headers).flatMap(([name, value]) =>
          value === undefined ? [] : [[name, Array.isArray(value) ? value.join(', ') : value]])),
        signal: abort.signal,
        ...(hasBody && { body: Readable.toWeb(incoming) as ReadableStream, duplex: 'half' }),
      });
      const result = await handleApi(request);
      if (outgoing.destroyed) return;
      outgoing.writeHead(result.status, Object.fromEntries(result.headers));
      if (result.body) Readable.fromWeb(result.body as unknown as NodeReadableStream<Uint8Array>).pipe(outgoing);
      else outgoing.end();
      return;
    }

    if (devServer) {
      devServer.middlewares(incoming, outgoing, () => outgoing.writeHead(404).end());
      return;
    }
    if (method !== 'GET' && method !== 'HEAD') {
      outgoing.writeHead(405, { Allow: 'GET, HEAD' }).end();
      return;
    }

    const file = resolve(output, `.${decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname)}`);
    if (!file.startsWith(output + sep) || !(await stat(file).catch(() => null))?.isFile()) {
      outgoing.writeHead(404).end('Page not found');
      return;
    }
    outgoing.writeHead(200, {
      'Content-Type': contentTypes[extname(file)] ?? 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
    });
    if (method === 'HEAD') outgoing.end();
    else createReadStream(file).on('error', () => outgoing.destroy()).pipe(outgoing);
  } catch {
    if (!outgoing.headersSent) outgoing.writeHead(500);
    outgoing.end();
  }
});

const devServer = dev ? await (await import('vite')).createServer({
  server: { middlewareMode: true, hmr: { server: app } },
  appType: 'spa',
}) : null;

app.listen(port, host, () => process.stdout.write(`BriefReady at http://${host}:${port}\n`));
