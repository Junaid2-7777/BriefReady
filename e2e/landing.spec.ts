import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('landing page leads into the app and stays within the viewport', async ({ page }) => {
  const errors: Error[] = [];
  page.on('pageerror', (error) => errors.push(error));
  for (const width of [320, 768, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    await expect(page.getByRole('status', { name: 'Loading BriefReady' })).toBeHidden();
    await expect(page.getByRole('heading', { level: 1, name: 'Scope you can trace.' })).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), { timeout: 4_000 }).toBe(0);
  }
  await page.getByRole('heading', { name: 'Four sentences. Six lines of scope.' }).scrollIntoViewIfNeeded();
  await page.getByRole('button', { name: /Each class has 12 places/ }).click();
  await expect(page.locator('.trace')).toHaveAttribute('data-active', 'places');
  await page.getByRole('link', { name: 'Class booking' }).click();
  await expect(page).toHaveURL(/\/app#class-booking$/);
  await expect(page.getByRole('textbox', { name: 'Paste your client’s message' })).toHaveValue(/Each class has 12 places/);
  await expect(page.getByRole('button', { name: 'Review request' })).toBeEnabled();
  await page.getByRole('link', { name: 'BriefReady home' }).click();
  await expect(page.getByRole('status', { name: 'Loading BriefReady' })).toBeHidden();
  await page.getByRole('link', { name: 'Review a request' }).first().click();
  await expect(page.getByRole('textbox', { name: 'Paste your client’s message' })).toBeEmpty();
  expect(errors).toEqual([]);
});

test('landing page is accessible with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Leave with the brief.' })).toBeVisible();
  await expect(page.getByRole('status', { name: 'Loading BriefReady' })).toBeHidden();
  const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  expect(axe.violations).toEqual([]);
});
