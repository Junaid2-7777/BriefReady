import mark from '../branding/logos/briefready-mark-reverse.svg?url';
import { fetchPage } from './page-document.ts';
import type { PageName } from './page-document.ts';

const paths = new Map<string, PageName>([
  ['/', 'landing'], ['/index.html', 'landing'],
  ['/app', 'app'], ['/app/', 'app'], ['/app.html', 'app'],
  ['/benchmarks', 'benchmarks'], ['/benchmarks/', 'benchmarks'], ['/benchmarks.html', 'benchmarks'],
]);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const curtain = document.createElement('div');
curtain.className = 'page-curtain';
curtain.hidden = true;
curtain.setAttribute('aria-hidden', 'true');
const logo = new Image(64, 48);
logo.alt = '';
logo.src = mark;
curtain.append(logo);
document.body.append(curtain);

let sequence = Date.now();
function currentEntry(): number {
  if (typeof history.state?.briefReadyEntry === 'number') return history.state.briefReadyEntry;
  const key = ++sequence;
  history.replaceState({ ...history.state, briefReadyEntry: key }, '');
  return key;
}

let entry = currentEntry();
let activeURL = new URL(location.href);
let transition: AbortController | undefined;
let unmount: (() => void) | void;
const positions = new Map<number, number>();
// Keep the most recent workspace in tab memory for Back/Forward. A fresh link
// to the app creates a fresh workspace, including when it selects an example.
let workspace: { entry: number; node: HTMLElement; dispose: () => void } | undefined;

type Mount = (ready?: () => void) => void | (() => void);
async function loadMount(page: PageName): Promise<Mount> {
  if (page === 'landing') return (await import('./landing/main.ts')).mountLanding;
  if (page === 'benchmarks') {
    const { mountBenchmarks } = await import('./benchmarks/main.ts');
    return ready => { mountBenchmarks(); ready?.(); };
  }
  const { mountApp } = await import('./main.tsx');
  return ready => {
    const node = document.getElementById('root')!;
    if (workspace?.entry === entry) {
      node.replaceWith(workspace.node);
    } else {
      workspace?.dispose();
      workspace = { entry, node, dispose: mountApp(node) };
    }
    ready?.();
  };
}

async function slide(cover: boolean, signal: AbortSignal) {
  if (reduced.matches || !curtain.animate) return;
  const animation = curtain.animate(
    { transform: cover ? ['translateY(100%)', 'translateY(0)'] : ['translateY(0)', 'translateY(-100%)'] },
    { duration: cover ? 360 : 460, easing: 'cubic-bezier(.65, 0, .25, 1)' },
  );
  const cancel = () => animation.cancel();
  signal.addEventListener('abort', cancel, { once: true });
  try { await animation.finished; }
  finally { signal.removeEventListener('abort', cancel); }
}

function scrollToEntry(url: URL, restore: boolean) {
  const saved = restore ? positions.get(entry) : undefined;
  let anchor: HTMLElement | null = null;
  if (url.hash && saved === undefined) {
    try { anchor = document.getElementById(decodeURIComponent(url.hash.slice(1))); }
    catch { /* Malformed fragments still open the page. */ }
  }
  if (anchor) anchor.scrollIntoView({ behavior: 'instant' });
  else window.scrollTo({ top: saved ?? 0, behavior: 'instant' });
}

function resetCurtain() {
  transition?.abort();
  transition = undefined;
  curtain.hidden = true;
  document.body.inert = false;
  document.documentElement.classList.remove('keep-scrollbar-gutter');
}

async function navigate(url: URL, page: PageName, restore: boolean) {
  resetCurtain();
  const controller = new AbortController();
  const { signal } = controller;
  transition = controller;
  positions.set(entry, scrollY);
  // Stop any smooth scroll already in flight before covering the outgoing page.
  window.scrollTo({ top: scrollY, left: scrollX, behavior: 'instant' });
  document.documentElement.classList.toggle('keep-scrollbar-gutter', innerWidth > document.documentElement.clientWidth);
  document.body.inert = true;
  curtain.hidden = reduced.matches;
  // If an asset stalls or was replaced by a new deployment, let the browser
  // open the destination normally. A superseding Back/Forward cancels this trip.
  const fallback = () => {
    resetCurtain();
    if (restore || location.href === url.href) location.replace(url.href);
    else location.assign(url.href);
  };
  const timeout = window.setTimeout(fallback, 10_000);
  signal.addEventListener('abort', () => clearTimeout(timeout), { once: true });
  try {
    const [swap, mount] = await Promise.all([fetchPage(url, page, signal), loadMount(page), slide(true, signal)]);
    signal.throwIfAborted();
    if (!restore) history.pushState({ briefReadyEntry: ++sequence }, '', url);
    entry = currentEntry();
    activeURL = url;
    unmount?.();
    swap(curtain);
    // The landing film chooses its first frame from the current scroll position.
    if (page === 'landing') scrollToEntry(url, restore);
    await new Promise<void>(ready => { unmount = mount(ready); });
    signal.throwIfAborted();
    scrollToEntry(url, restore);
    await slide(false, signal);
    signal.throwIfAborted();
    resetCurtain();
    const main = document.querySelector('main');
    if (main) {
      if (!main.hasAttribute('tabindex')) main.tabIndex = -1;
      main.focus({ preventScroll: true });
    }
  } catch {
    if (!signal.aborted) fallback();
  } finally {
    clearTimeout(timeout);
  }
}

function onClick(event: MouseEvent) {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
  const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null;
  if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
  const url = new URL(link.href);
  const page = paths.get(url.pathname);
  if (url.origin !== location.origin || !page) return;
  if (url.pathname === location.pathname && url.search === location.search) {
    positions.set(entry, scrollY);
    if (!url.hash) {
      event.preventDefault();
      if (location.hash) {
        history.pushState({ briefReadyEntry: ++sequence }, '', url);
        entry = currentEntry();
        activeURL = url;
        if (page === 'app' && workspace) workspace.entry = entry;
      }
      window.scrollTo({ top: 0, behavior: reduced.matches ? 'instant' : 'smooth' });
    }
    return;
  }
  event.preventDefault();
  void navigate(url, page, false);
}

async function start() {
  const mount = await loadMount(document.body.dataset.page as PageName);
  unmount = mount();
  history.scrollRestoration = 'manual';
  document.addEventListener('click', onClick);
  window.addEventListener('popstate', () => {
    const url = new URL(location.href);
    const page = paths.get(url.pathname);
    if (!page) return;
    if (activeURL.pathname === url.pathname && activeURL.search === url.search) {
      resetCurtain();
      positions.set(entry, scrollY);
      const knownEntry = typeof history.state?.briefReadyEntry === 'number';
      entry = currentEntry();
      if (page === 'app' && workspace) workspace.entry = entry;
      activeURL = url;
      if (knownEntry) scrollToEntry(url, true);
      return;
    }
    void navigate(url, page, true);
  });
}

void start();
