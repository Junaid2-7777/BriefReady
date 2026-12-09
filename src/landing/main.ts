const FRAMES = 192;
// Where the subject sits across the width of the frame, so narrow screens can follow it.
const focusStops = [[0, 0.7], [0.3, 0.76], [0.56, 0.5], [1, 0.52]] as const;

function focusAt(progress: number) {
  for (let i = 1; i < focusStops.length; i += 1) {
    const [p0, x0] = focusStops[i - 1];
    const [p1, x1] = focusStops[i];
    if (progress <= p1) return x0 + (x1 - x0) * ((progress - p0) / (p1 - p0));
  }
  return focusStops[focusStops.length - 1][1];
}

function clamp(value: number, low: number, high: number) {
  return Math.min(high, Math.max(low, value));
}

function window01(progress: number, from: number, to: number, fade = 0.05) {
  return Math.min(clamp((progress - from) / fade, 0, 1), clamp((to - progress) / fade, 0, 1));
}

export function mountLanding(onReady?: () => void) {
  const root = document.documentElement;
  root.classList.add('js');
  const controller = new AbortController();
  const { signal } = controller;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const film = document.querySelector<HTMLElement>('.film')!;
  const canvas = film.querySelector<HTMLCanvasElement>('.film-canvas')!;
  const context = canvas.getContext('2d', { alpha: false });
  const beats = [...film.querySelectorAll<HTMLElement>('.beat')].map((element) => ({
    element, from: Number(element.dataset.in), to: Number(element.dataset.out),
  }));
  const rail = film.querySelector<HTMLElement>('.film-rail span')!;
  const nav = document.querySelector<HTMLElement>('.nav')!;
  const loader = document.querySelector<HTMLElement>('.loader')!;
  loader.hidden = Boolean(onReady) || getComputedStyle(loader).display === 'none';
  const behindLoader = loader.hidden ? [] : document.querySelectorAll<HTMLElement>('body > :is(a, header, main, footer)');
  for (const element of behindLoader) element.inert = true;
  function dismissLoader() {
    loader.hidden = true;
    for (const element of behindLoader) element.inert = false;
  }
  root.addEventListener('animationend', event => {
    if (event.target === root && event.animationName === 'hold-loader-scroll') dismissLoader();
  }, { signal });
  const loaderBar = loader.querySelector<HTMLElement>('.loader-bar span')!;
  const loaderCount = loader.querySelector<HTMLElement>('.loader-count')!;

  const small = Math.min(window.innerWidth, 900) * Math.min(window.devicePixelRatio, 2) < 1000;
  const images: (HTMLImageElement | undefined)[] = new Array(FRAMES);
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  let loaded = 0;
  let target = 0;
  let shown = 0;
  let last = 0;
  let frame: number | null = null;
  let revealTimer: number;
  let revealed = false;
  let signature = '';

  function load(index: number) {
    return new Promise<void>((resolve) => {
      const image = new Image();
      image.decoding = 'async';
      const cancel = () => {
        image.onload = image.onerror = null;
        image.removeAttribute('src');
        resolve();
      };
      const settle = () => {
        signal.removeEventListener('abort', cancel);
        image.onload = image.onerror = null;
        loaded += 1;
        resolve();
      };
      signal.addEventListener('abort', cancel, { once: true });
      image.onload = () => { images[index] = image; settle(); };
      image.onerror = settle;
      image.src = `/hero/${small ? 's' : 'l'}/${String(index + 1).padStart(3, '0')}.webp`;
    });
  }

  function nearest(index: number) {
    for (let offset = 0; offset < FRAMES; offset += 1) {
      if (images[index - offset]) return index - offset;
      if (images[index + offset]) return index + offset;
    }
    return -1;
  }

  function resize() {
    const ratio = Math.min(window.devicePixelRatio, 2);
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
    signature = '';
  }

  function draw(progress: number) {
    if (!context) return;
    const position = progress * (FRAMES - 1);
    const lower = nearest(Math.floor(position));
    if (lower < 0) return;
    const upper = nearest(Math.min(FRAMES - 1, lower + 1));
    // Blend neighbouring frames so slow scrolling glides between them instead of stepping.
    const mix = upper > lower ? clamp((position - lower) / (upper - lower), 0, 1) : 0;
    const { width, height } = canvas;
    const portrait = height > width;
    const image = images[lower]!;
    // Cover on wide screens, with a little overscan for the pointer drift.
    // On tall screens show about half the frame's width and follow the subject.
    const scale = portrait ? (width * 1.85) / image.width : Math.max(width / image.width, height / image.height) * 1.035;
    const w = image.width * scale;
    const h = image.height * scale;
    const x = portrait
      ? clamp(width / 2 - focusAt(progress) * w, width - w, 0)
      : clamp((width - w) / 2 - pointer.x * width * 0.012, width - w, 0);
    const y = portrait
      ? (height - h) * 0.2
      : clamp((height - h) / 2 - pointer.y * height * 0.012, height - h, 0);
    const next = `${lower}:${upper}:${mix.toFixed(3)}:${x.toFixed(1)}:${y.toFixed(1)}`;
    if (next === signature) return;
    signature = next;
    if (portrait) {
      context.fillStyle = '#05070e';
      context.fillRect(0, 0, width, height);
    }
    context.globalAlpha = 1;
    context.drawImage(image, x, y, w, h);
    if (mix > 0.004) {
      context.globalAlpha = mix;
      context.drawImage(images[upper]!, x, y, w, h);
      context.globalAlpha = 1;
    }
  }

  function paint(progress: number) {
    draw(progress);
    for (const { element, from, to } of beats) {
      const visible = window01(progress, from, to);
      element.style.opacity = String(visible);
      element.style.transform = `translate3d(0, ${(1 - visible) * (progress < (from + to) / 2 ? 28 : -28)}px, 0)`;
      element.style.visibility = visible > 0.01 ? 'visible' : 'hidden';
    }
    rail.style.transform = `scaleY(${progress})`;
  }

  function measure() {
    const span = film.offsetHeight - window.innerHeight;
    target = span > 0 ? clamp(-film.getBoundingClientRect().top / span, 0, 1) : 0;
    nav.classList.toggle('nav-solid', window.scrollY > film.offsetHeight - 80);
    film.classList.toggle('film-started', target > 0.02);
  }

  function tick(now: number) {
    // Time-based easing, so a slow frame rate catches up instead of lagging behind the scroll.
    const ease = 1 - Math.exp(-Math.min(250, now - last) / 130);
    last = now;
    shown += (target - shown) * ease;
    pointer.x += (pointer.tx - pointer.x) * ease * 0.6;
    pointer.y += (pointer.ty - pointer.y) * ease * 0.6;
    const settled = Math.abs(target - shown) < 0.00005
      && Math.abs(pointer.tx - pointer.x) < 0.001 && Math.abs(pointer.ty - pointer.y) < 0.001;
    if (settled) shown = target;
    paint(shown);
    frame = settled ? null : requestAnimationFrame(tick);
  }

  function wake() {
    if (frame !== null) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }

  function reveal() {
    if (signal.aborted || revealed) return;
    revealed = true;
    window.clearTimeout(revealTimer);
    root.classList.add('loaded');
    if (onReady) {
      onReady();
    } else if (!loader.hidden) {
      // Keep the content inert until the last frame of the loader's exit.
      const exit = loader.getAnimations().map(animation => animation.finished);
      void Promise.allSettled(exit).then(dismissLoader);
    }
  }

  async function startFilm() {
    resize();
    measure();
    shown = target;
    window.addEventListener('scroll', () => { measure(); wake(); }, { passive: true, signal });
    window.addEventListener('resize', () => { resize(); measure(); wake(); }, { signal });
    if (fine) {
      film.addEventListener('pointermove', (event) => {
        pointer.tx = (event.clientX / window.innerWidth) * 2 - 1;
        pointer.ty = (event.clientY / window.innerHeight) * 2 - 1;
        wake();
      }, { signal });
    }
    // Never hold the page behind the loader for long on a slow connection.
    revealTimer = window.setTimeout(reveal, onReady ? 1200 : 6000);
    const entryFrame = Math.round(shown * (FRAMES - 1));

    function loadFrame(index: number) {
      return load(index).then(() => {
        if (signal.aborted) return;
        if (!onReady) {
          loaderBar.style.transform = `scaleX(${loaded / FRAMES})`;
          loaderCount.textContent = String(Math.round((loaded / FRAMES) * 100)).padStart(3, '0');
        } else if (index === entryFrame && images[index]) {
          paint(shown);
          reveal();
        }
      });
    }

    const requested = new Set([entryFrame]);
    const firstFrame = loadFrame(entryFrame);
    // Coarse-to-fine, so an early scroll still has frames to show.
    for (const step of [16, 8, 4, 2, 1]) {
      const batch: Promise<void>[] = step === 16 ? [firstFrame] : [];
      for (let index = 0; index < FRAMES; index += step) {
        if (requested.has(index)) continue;
        requested.add(index);
        batch.push(loadFrame(index));
      }
      await Promise.all(batch);
      if (signal.aborted) return;
      signature = '';
      paint(shown);
      if (onReady && images.some(Boolean)) reveal();
    }
    reveal();
  }

  async function startStill() {
    film.classList.add('film-still');
    resize();
    window.addEventListener('resize', () => { resize(); draw(1); }, { signal });
    window.addEventListener('scroll', () => nav.classList.toggle('nav-solid', window.scrollY > film.offsetHeight - 80), { passive: true, signal });
    revealTimer = window.setTimeout(reveal, onReady ? 1200 : 3000);
    await load(FRAMES - 1);
    if (signal.aborted) return;
    draw(1);
    reveal();
  }

  void (reduced ? startStill() : startFilm());

  if (fine && !reduced) {
    // Primary buttons lean a little toward the pointer.
    for (const pill of document.querySelectorAll<HTMLElement>('.pill-lime')) {
      pill.addEventListener('pointermove', (event) => {
        const box = pill.getBoundingClientRect();
        const dx = (event.clientX - box.left - box.width / 2) * 0.22;
        const dy = (event.clientY - box.top - box.height / 2) * 0.3;
        pill.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
      }, { signal });
      pill.addEventListener('pointerleave', () => { pill.style.transform = ''; }, { signal });
    }

    // Output sheets carry a faint light under the pointer.
    for (const sheet of document.querySelectorAll<HTMLElement>('.sheet')) {
      sheet.addEventListener('pointermove', (event) => {
        const box = sheet.getBoundingClientRect();
        sheet.style.setProperty('--mx', `${event.clientX - box.left}px`);
        sheet.style.setProperty('--my', `${event.clientY - box.top}px`);
      }, { signal });
    }
  }

  // The traced example: a record lights the clause it came from.
  const trace = document.querySelector<HTMLElement>('.trace')!;
  const records = [...trace.querySelectorAll<HTMLButtonElement>('[data-record]')];
  let tour: number | undefined;

  function activate(id: string) {
    trace.dataset.active = id;
    for (const record of records) record.setAttribute('aria-pressed', String(record.dataset.record === id));
  }

  for (const record of records) {
    const id = record.dataset.record!;
    const pick = () => { window.clearInterval(tour); activate(id); };
    record.addEventListener('pointerenter', pick, { signal });
    record.addEventListener('focus', pick, { signal });
    record.addEventListener('click', pick, { signal });
  }
  activate('book');

  const seen = new IntersectionObserver((entries) => {
    if (signal.aborted) return;
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('in');
      seen.unobserve(entry.target);
      if (entry.target === trace && !reduced) {
        let step = 0;
        tour = window.setInterval(() => {
          step += 1;
          if (step >= records.length) { window.clearInterval(tour); activate('book'); return; }
          activate(records[step].dataset.record!);
        }, 1100);
      }
    }
  }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
  for (const element of document.querySelectorAll('.reveal')) seen.observe(element);

  return () => {
    controller.abort();
    window.clearTimeout(revealTimer);
    window.clearInterval(tour);
    if (frame !== null) cancelAnimationFrame(frame);
    seen.disconnect();
    images.length = 0;
    root.classList.remove('js', 'loaded');
  };
}
