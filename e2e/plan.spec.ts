import { expect, test, type Page } from '@playwright/test';
import { inDays } from './helpers';

export async function pickCity(page: Page, name: 'from' | 'to', query: string, optionText: RegExp) {
  const input = page.locator(`input[name="${name}"]`);
  await input.fill(query);
  const option = page.getByRole('option', { name: optionText }).first();
  await expect(option).toBeVisible({ timeout: 20_000 });
  await option.click();
}

export async function planKyivKrakow(page: Page) {
  await page.goto('/');
  await page.evaluate(() => localStorage.setItem('travel-planner', JSON.stringify({ state: { locale: 'uk', currency: 'UAH', theme: 'system' }, version: 1 })));
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Куди поїдемо?');
  await pickCity(page, 'from', 'Київ', /Київ/);
  await pickCity(page, 'to', 'Краків', /Краків|Kraków/);
  await page.locator('#depart').fill(inDays(14));
  await page.locator('#ret').fill(inDays(17));
  await page.getByRole('button', { name: /Спланувати поїздку/ }).click();
}

test('Київ → Краків: full plan renders with every section', async ({ page }) => {
  await planKyivKrakow(page);

  // URL carries the trip (shareable link).
  await expect(page).toHaveURL(/from=.*to=.*d=\d{4}-\d{2}-\d{2}/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText(/Київ.*(Краків|Kraków)/);

  // Transport: at least two options, one of them marked best value; no flights from Ukraine.
  const transport = page.locator('#transport');
  await expect(transport.getByRole('heading', { name: 'Як дістатися' })).toBeVisible();
  await expect(transport.locator('[data-testid^="transport-"]').first()).toBeVisible({ timeout: 45_000 });
  expect(await transport.locator('[data-testid^="transport-"]').count()).toBeGreaterThanOrEqual(2);
  await expect(transport.getByText('Найкраще ціна/якість')).toBeVisible();
  await expect(transport.locator('[data-testid="transport-flight"]')).toHaveCount(0);
  await expect(transport.getByText(/цивільні аеропорти/)).toBeVisible();
  await expect(transport.getByText('≈ оцінка').first()).toBeVisible();
  await expect(transport.getByRole('link', { name: /Omio|Google Maps|FlixBus/ }).first()).toHaveAttribute('href', /^https:\/\//);

  // Stays: either real cards or a friendly empty/error state — never a blank section.
  const stays = page.locator('#stays');
  await expect(stays.locator('[data-testid="stay-card"]').first().or(stays.getByRole('alert'))).toBeVisible({ timeout: 45_000 });

  // Weather: one card per day (4 days) — forecast and/or climate normal.
  const weather = page.locator('#weather');
  await expect(weather.locator('ul > li')).toHaveCount(4, { timeout: 30_000 });

  // Must-see places with photos and Wikipedia links.
  const places = page.locator('#places');
  await places.scrollIntoViewIfNeeded();
  await expect(places.locator('[data-testid="place-card"]').first()).toBeVisible({ timeout: 30_000 });
  expect(await places.locator('[data-testid="place-card"]').count()).toBeGreaterThanOrEqual(6);
  await expect(places.getByRole('link', { name: 'Вікіпедія' }).first()).toHaveAttribute('href', /wikipedia\.org\/wiki\//);

  // Budget sidebar with totals.
  await expect(page.getByTestId('budget-total')).toContainText(/\d/);

  // Extras: packing list persists ticks across reloads.
  const firstItem = page.locator('#extras').getByRole('checkbox').first();
  await firstItem.check({ force: true });
  await page.reload();
  await expect(page.locator('#extras').getByRole('checkbox').first()).toBeChecked();

  // Phrases in Polish.
  await expect(page.getByText('Dzień dobry')).toBeVisible();
});

test('shared link opens the plan directly and English switch works', async ({ page }) => {
  const url = `/?from=${encodeURIComponent('Київ~50.4500~30.5241~UA~Україна')}&to=${encodeURIComponent('Kraków~50.0619~19.9369~PL~Polska')}&d=${inDays(14)}&r=${inDays(17)}&p=2&b=economy`;
  await page.goto(url);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Kraków');
  await page.getByRole('button', { name: 'ENG' }).click();
  await expect(page.getByRole('heading', { name: 'Getting there' })).toBeVisible();
});

test('broken link shows a friendly state', async ({ page }) => {
  await page.goto('/?from=garbage&to=x');
  await expect(page.getByText(/пошкоджене|broken/)).toBeVisible();
});

test('budget selection survives a currency change', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const url = `/?from=${encodeURIComponent('Київ~50.4500~30.5241~UA~Україна')}&to=${encodeURIComponent('Kraków~50.0619~19.9369~PL~Polska')}&d=${inDays(14)}&r=${inDays(17)}&p=2&b=optimum`;
  await page.goto(url);
  const cards = page.locator('#transport [data-testid^="transport-"]');
  await expect(cards.first()).toBeVisible({ timeout: 45_000 });
  // Cards are ordered by score, so the second one is not the default selection.
  const second = cards.nth(1);
  const id = await second.getAttribute('data-testid');
  await second.getByRole('button', { name: 'Додати в бюджет' }).click();
  await page.locator('#currency').selectOption('EUR');
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(page.locator(`[data-testid="${id}"]`).getByRole('button', { name: 'У бюджеті' })).toBeVisible();
});
