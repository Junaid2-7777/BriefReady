export type PageName = 'landing' | 'app' | 'benchmarks';

// Each entry keeps its own Vite-generated CSS. Fetch it without applying it
// to the outgoing page, then enable it in the same turn as the markup swap.
async function prepareStyles(next: Document, signal: AbortSignal) {
  const selector = 'link[rel="stylesheet"]';
  const current = [...document.head.querySelectorAll<HTMLLinkElement>(selector)];
  const wanted = [...next.head.querySelectorAll<HTMLLinkElement>(selector)].map(link => link.href);
  const staged: HTMLLinkElement[] = [];
  const discard = () => staged.forEach(link => link.remove());
  signal.addEventListener('abort', discard, { once: true });

  await Promise.all(wanted.filter(href => !current.some(link => link.href === href)).map(href =>
    new Promise<void>((resolve, reject) => {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.media = 'not all';
      link.href = href;
      link.onload = () => resolve();
      link.onerror = () => reject(new Error('Page stylesheet unavailable'));
      staged.push(link);
      document.head.append(link);
    }),
  ));

  return () => {
    signal.removeEventListener('abort', discard);
    staged.forEach(link => { link.media = 'all'; });
    current.filter(link => !wanted.includes(link.href)).forEach(link => link.remove());
  };
}

const metadata = 'meta[name="description"], meta[name="color-scheme"], meta[property^="og:"], meta[name^="twitter:"], link[rel="alternate"]';

export async function fetchPage(url: URL, name: PageName, signal: AbortSignal) {
  const response = await fetch(url, { signal, mode: 'same-origin', headers: { Accept: 'text/html' } });
  if (!response.ok || !response.headers.get('content-type')?.includes('text/html')) throw new Error('Page unavailable');
  const next = new DOMParser().parseFromString(await response.text(), 'text/html');
  if (next.body.dataset.page !== name) throw new Error('Unexpected page');
  next.body.querySelectorAll('script').forEach(script => script.remove());
  signal.throwIfAborted();
  const activateStyles = await prepareStyles(next, signal);

  return (curtain: HTMLElement) => {
    activateStyles();
    document.title = next.title;
    document.head.querySelectorAll(metadata).forEach(node => node.remove());
    document.head.append(...next.head.querySelectorAll(metadata));
    document.body.dataset.page = name;
    document.body.replaceChildren(...next.body.children, curtain);
  };
}
