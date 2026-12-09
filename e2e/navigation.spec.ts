import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

// Read rendered frames so either CSS or Web Animations can drive the movement.
function observePanel(page: Page, selector: string) {
  return page.evaluateHandle((selector) => {
    const entering = new Set<string>();
    const leaving = new Set<string>();
    let brandedCover = false;
    let frame = 0;

    function sample() {
      const panel = document.querySelector<HTMLElement>(selector);
      if (panel) {
        const style = getComputedStyle(panel);
        const box = panel.getBoundingClientRect();
        const top = box.y / innerHeight;
        if (box.height >= innerHeight - 1 && style.visibility === 'visible' && Number(style.opacity) > 0) {
          if (top > 0.02 && top < 0.98) entering.add(document.title);
          if (top < -0.02 && top > -0.98) leaving.add(document.title);
          if (Math.abs(top) < 0.02) {
            const logo = panel.querySelector('img');
            const mark = logo?.getBoundingClientRect();
            const rgb = style.backgroundColor.match(/^rgb\((\d+), (\d+), (\d+)\)$/u);
            if (logo?.naturalWidth && mark && rgb && panel.getAttribute('aria-hidden') === 'true') {
              brandedCover ||= rgb.slice(1).every(value => Number(value) <= 20)
                && mark.width > 0 && mark.height > 0
                && Math.abs(mark.x + mark.width / 2 - innerWidth / 2) < 3
                && Math.abs(mark.y + mark.height / 2 - (box.y + box.height / 2)) < 3;
            }
          }
        }
      }
      frame = requestAnimationFrame(sample);
    }

    sample();
    return {
      read: () => ({ entering: [...entering], leaving: [...leaving], brandedCover }),
      stop: () => cancelAnimationFrame(frame),
    };
  }, selector);
}

async function expectScrollLocked(page: Page) {
  const before = await page.evaluate(() => scrollY);
  await page.mouse.wheel(0, 480);
  await page.keyboard.press('PageDown');
  // Wheel and keyboard scrolling can start on a later compositor frame.
  const after = await page.evaluate(async () => {
    for (let frame = 0; frame < 3; frame++) await new Promise(requestAnimationFrame);
    return scrollY;
  });
  expect(after).toBe(before);
}

async function checkSlidingPanel(page: Page, selector: string, direction: 'enter' | 'exit') {
  // Hold the actual animation partway through its travel while sending real input.
  const animations = await page.waitForFunction(({ selector, direction }) => {
    const panel = document.querySelector(selector);
    if (!panel) return;
    const progress = panel.getBoundingClientRect().top / innerHeight * (direction === 'enter' ? 1 : -1);
    if (progress <= 0.1 || progress >= 0.9) return;
    const moving = panel.getAnimations();
    moving.forEach(animation => animation.pause());
    return moving.length ? moving : undefined;
  }, { selector, direction });
  try { await expectScrollLocked(page); }
  finally { await animations.evaluate(moving => moving!.forEach(animation => animation.play())); }
}

test('the landing loader slides up, then the logo curtain rises over the old page and off the new one', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  // Hold one film frame until the observer is attached, even on a warm local build.
  let releaseFrame!: () => void;
  const filmGate = new Promise<void>(resolve => { releaseFrame = resolve; });
  await page.route('**/hero/*/001.webp', async route => {
    await filmGate;
    await route.continue();
  });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  const homeTitle = await page.title();
  const loader = await observePanel(page, '.loader');
  await expectScrollLocked(page);
  releaseFrame();
  await checkSlidingPanel(page, '.loader', 'exit');
  await expect(page.getByRole('status', { name: 'Loading BriefReady' })).toBeHidden();
  expect((await loader.evaluate(watch => watch.read())).leaving).toContain(homeTitle);
  await loader.evaluate(watch => watch.stop());
  await page.mouse.wheel(0, 480);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);

  const curtain = await observePanel(page, '.page-curtain');
  await page.getByRole('link', { name: 'Benchmarks', exact: true }).first().click();
  await checkSlidingPanel(page, '.page-curtain', 'enter');
  await checkSlidingPanel(page, '.page-curtain', 'exit');
  await expect(page.getByRole('heading', { level: 1, name: 'BriefReady benchmarks' })).toBeVisible();
  const reportTitle = 'Benchmarks · BriefReady';
  await expect(page).toHaveTitle(reportTitle);
  // The handle also proves that the original JavaScript document is still alive.
  await expect.poll(() => curtain.evaluate(watch => watch.read())).toEqual({
    entering: [homeTitle], leaving: [reportTitle], brandedCover: true,
  });
  await curtain.evaluate(watch => watch.stop());
  await expect(page.locator('.page-curtain')).toBeHidden();
  await page.keyboard.press('PageDown');
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);

  const anchors = await observePanel(page, '.page-curtain');
  await page.getByRole('button', { name: 'First questions' }).click();
  await page.getByRole('link', { name: 'What shipped' }).click();
  await expect(page).toHaveURL(/\/benchmarks#release$/u);
  await expect(page.locator('#release')).toBeInViewport();
  await expect(page.getByRole('button', { name: 'First questions' })).toHaveAttribute('aria-pressed', 'true');
  expect((await anchors.evaluate(watch => watch.read())).entering).toEqual([]);
  await anchors.evaluate(watch => watch.stop());
});

test('reduced-motion navigation supports a mobile workspace, Back and Forward in the same document', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/benchmarks');
  const curtain = await observePanel(page, '.page-curtain');
  // Reduced motion skips the curtain, but the old page still waits for the destination.
  let releaseApp!: () => void;
  const appGate = new Promise<void>(resolve => { releaseApp = resolve; });
  await page.route('**/app', async route => { await appGate; await route.continue(); }, { times: 1 });
  await page.getByRole('link', { name: 'Open the app' }).click();
  try { await expectScrollLocked(page); }
  finally { releaseApp(); }
  const input = page.getByRole('textbox', { name: 'Paste your client’s message' });
  const draft = 'Please design the volunteer signup page.';
  await input.fill(draft);
  const home = page.getByRole('link', { name: 'BriefReady home' });
  await home.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1, name: 'Scope you can trace.' })).toBeVisible();

  await page.goBack();
  await expect(page).toHaveURL(/\/app$/u);
  await expect(input).toHaveValue(draft);
  await page.goForward();
  await expect(page.getByRole('heading', { level: 1, name: 'Scope you can trace.' })).toBeVisible();

  await page.getByRole('link', { name: 'Open the app' }).click();
  await expect(input).toBeEmpty();
  const { entering, leaving } = await curtain.evaluate(watch => watch.read());
  expect(entering).toEqual([]);
  expect(leaving).toEqual([]);
  await curtain.evaluate(watch => watch.stop());
});
