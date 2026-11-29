import { expect, test } from '@playwright/test';
import { inDays } from './helpers';

/** Visual review: home + plan, desktop/mobile × light/dark → ./screenshots/*.png */
const VIEWPORTS = {
  desktop: { width: 1440, height: 900 },
  mobile: { width: 360, height: 780 },
} as const;

const planUrl = () =>
  `/?from=${encodeURIComponent('Київ~50.4500~30.5241~UA~Україна')}&to=${encodeURIComponent('Kraków~50.0619~19.9369~PL~Polska')}&d=${inDays(14)}&r=${inDays(17)}&p=2&b=optimum`;

for (const [vp, size] of Object.entries(VIEWPORTS)) {
  for (const scheme of ['light', 'dark'] as const) {
    test(`screens ${vp} ${scheme}`, async ({ browser }) => {
      const ctx = await browser.newContext({ viewport: size, colorScheme: scheme, locale: 'uk-UA', deviceScaleFactor: vp === 'mobile' ? 2 : 1 });
      const page = await ctx.newPage();
      await page.goto('/');
      await page.evaluate(() =>
        localStorage.setItem('travel-planner', JSON.stringify({ state: { locale: 'uk', currency: 'UAH', theme: 'system', history: [], packed: {} }, version: 1 })),
      );
      await page.reload();
      await page.waitForTimeout(800);
      await page.screenshot({ path: `screenshots/home-${vp}-${scheme}.png` });

      await page.goto(planUrl());
      await expect(page.locator('[data-testid^="transport-"]').first()).toBeVisible({ timeout: 45_000 });
      await expect(page.locator('[data-testid="place-card"]').first()).toBeAttached({ timeout: 45_000 });
      await expect(page.locator('#stays [data-testid="stay-card"]').first().or(page.locator('#stays [role="alert"]'))).toBeAttached({ timeout: 45_000 });
      // Scroll through to trigger reveal animations and lazy images.
      for (let y = 0; y < 12_000; y += 500) {
        await page.evaluate((v) => window.scrollTo(0, v), y);
        await page.waitForTimeout(120);
      }
      await page.waitForTimeout(1500);
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(500);
      await page.screenshot({ path: `screenshots/plan-${vp}-${scheme}.png`, fullPage: true });
      if (vp === 'mobile') {
        await page.getByTestId('budget-sheet-toggle').click();
        await page.waitForTimeout(700);
        await page.screenshot({ path: `screenshots/plan-${vp}-${scheme}-sheet.png` });
      }
      await ctx.close();
    });
  }
}

test('print / PDF contains every section and the budget', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'uk-UA' });
  const page = await ctx.newPage();
  await page.goto(planUrl());
  await expect(page.locator('[data-testid^="transport-"]').first()).toBeVisible({ timeout: 45_000 });
  await expect(page.locator('[data-testid="place-card"]').first()).toBeAttached({ timeout: 45_000 });
  await page.emulateMedia({ media: 'print' });
  // No scrolling: sections below the fold must still be visible in print.
  for (const id of ['#transport', '#stays', '#weather', '#places', '#extras']) {
    await expect(page.locator(id)).toHaveCSS('opacity', '1');
  }
  await expect(page.getByTestId('budget-total')).toBeVisible();
  await page.setViewportSize({ width: 794, height: 1100 });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: 'screenshots/plan-print.png', fullPage: true });
  await page.pdf({ path: 'screenshots/plan.pdf', format: 'A4', printBackground: true });
  await ctx.close();
});
