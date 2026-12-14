import { createServer } from 'node:http';
import type { IncomingMessage } from 'node:http';
import { createReadStream } from 'node:fs';
import { realpath, stat } from 'node:fs/promises';
import { isIP, SocketAddress } from 'node:net';
import { extname, resolve, sep } from 'node:path';
import { Readable } from 'node:stream';
import type { ReadableStream as NodeReadableStream } from 'node:stream/web';
import { handleApi } from './src/server/api.ts';
import { handleBankHolidays } from './src/server/bankHolidays.ts';
import { productionSecurityHeaders } from './src/server/security-headers.ts';

const dev = process.argv.includes('--dev');
const port = Number(process.env.PORT || (dev ? 5173 : 4173));
const host = process.env.BRIEFREADY_HOST || '127.0.0.1';
const displayHost = isIP(host) === 6 ? `[${host}]` : host;
const fallbackHost = `${displayHost}:${port}`;
const output = dev ? null : await realpath('dist').catch(() => null);
const contentTypes: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.png': 'image/png', '.webp': 'image/webp',
  '.ico': 'image/vnd.microsoft.icon', '.webmanifest': 'application/manifest+json',
};

function isLoopbackHost(hostname: string): boolean {
  const local = hostname.toLowerCase().replace(/^\[|\]$/gu, '');
  const version = isIP(local);
  if (version === 4) return local.startsWith('127.');
  if (version === 6) {
    const canonical = new SocketAddress({ address: local, family: 'ipv6' }).address;
    return canonical === '::1' || canonical.startsWith('::ffff:127.');
  }
  return local === 'localhost' || local.endsWith('.localhost');
}

const localListener = isLoopbackHost(host);

function pageEntry(pathname: string): string {
  if (pathname === '/app' || pathname === '/app/') return '/app.html';
  if (pathname === '/benchmarks' || pathname === '/benchmarks/') return '/benchmarks.html';
  return pathname;
}

function requestUrl(incoming: IncomingMessage): URL | null {
  const target = incoming.url;
  const authority = incoming.headers.host ?? fallbackHost;
  if (!target?.startsWith('/') || target.startsWith('//') || /[\\#]/u.test(target) || /[\/\\?#@\s]/u.test(authority)) return null;
  try {
    const url = new URL(target, `http://${authority}`);
    return localListener && !isLoopbackHost(url.hostname) ? null : url;
  } catch {
    return null;
  }
}

function requestBody(incoming: IncomingMessage): ReadableStream<Uint8Array> {
  // Cancelling a Web stream backed directly by IncomingMessage destroys the socket.
  // Keep it writable long enough to deliver a typed body error to the client.
  const chunks = incoming.iterator({ destroyOnReturn: false });
  let cancelled = false;
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        const chunk = await chunks.next();
        if (cancelled) return;
        if (chunk.done) controller.close();
        else controller.enqueue(chunk.value as Uint8Array);
      } catch (error) {
        if (!cancelled) controller.error(error);
      }
    },
    cancel() {
      cancelled = true;
      void chunks.return?.().catch(() => undefined);
    },
  });
}

const app = createServer({ headersTimeout: 15_000, requestTimeout: 45_000 }, async (incoming, outgoing) => {
  if (!dev) for (const [name, value] of Object.entries(productionSecurityHeaders)) outgoing.setHeader(name, value);
  try {
    const url = requestUrl(incoming);
    if (!url) {
      outgoing.writeHead(400, { Connection: 'close' }).end('Invalid request');
      return;
    }
    const method = incoming.method ?? 'GET';
    if (url.pathname.startsWith('/api/')) {
      if (method === 'TRACE' || method === 'TRACK' || method === 'CONNECT') {
        outgoing.writeHead(405, { Allow: ['/api/reviews', '/api/bank-holidays'].includes(url.pathname) ? 'POST' : 'GET', Connection: 'close' }).end();
        return;
      }
      const abort = new AbortController();
      outgoing.on('close', () => abort.abort());
      const hasBody = method !== 'GET' && method !== 'HEAD';
      const request = new Request(url, {
        method,
        headers: new Headers(Object.entries(incoming.headers).flatMap<[string, string]>(([name, value]) =>
          value === undefined ? [] : [[name, Array.isArray(value) ? value.join(', ') : value]])),
        signal: abort.signal,
        ...(hasBody && { body: requestBody(incoming), duplex: 'half' }),
      });
      const handler = url.pathname === '/api/bank-holidays' ? handleBankHolidays : handleApi;
      const result = await handler(request, { address: incoming.socket.remoteAddress });
      if (outgoing.destroyed) return;
      const headers = Object.fromEntries(result.headers);
      if (hasBody && !incoming.complete) headers.connection = 'close';
      outgoing.writeHead(result.status, headers);
      if (result.body) Readable.fromWeb(result.body as unknown as NodeReadableStream<Uint8Array>).pipe(outgoing);
      else outgoing.end();
      return;
    }

    if (devServer) {
      const entry = pageEntry(url.pathname);
      if (entry !== url.pathname) incoming.url = entry + url.search;
      devServer.middlewares(incoming, outgoing, () => outgoing.writeHead(404).end());
      return;
    }
    if (method !== 'GET' && method !== 'HEAD') {
      outgoing.writeHead(405, { Allow: 'GET, HEAD' }).end();
      return;
    }

    let pathname: string;
    try {
      pathname = pageEntry(decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname));
    } catch {
      outgoing.writeHead(400).end('Invalid request');
      return;
    }
    const candidate = output && resolve(output, `.${pathname}`);
    const file = candidate && output && candidate.startsWith(output + sep) ? await realpath(candidate).catch(() => null) : null;
    if (!output || !file || !file.startsWith(output + sep) || !(await stat(file).catch(() => null))?.isFile()) {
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

app.listen(port, host, () => {
  const address = app.address();
  const boundPort = typeof address === 'object' && address !== null ? address.port : port;
  process.stdout.write(`BriefReady at http://${displayHost}:${boundPort}\n`);
});
