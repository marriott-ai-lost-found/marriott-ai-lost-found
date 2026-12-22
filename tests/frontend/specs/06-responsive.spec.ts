import { test, expect } from '@playwright/test';
import { GUEST, MANAGER, login, shot, trackErrors, expectNoErrors } from './helpers';

test.describe('Responsive interface', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('landing, login and guest report list render on mobile without horizontal overflow', async ({ page }) => {
    const errs = trackErrors(page);
    // Landing page publik dengan foto hero juga harus rapi di mobile
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Every lost item has a way home/i })).toBeVisible({ timeout: 25_000 });
    const overflowLanding = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    expect(overflowLanding).toBe(false);
    await shot(page, '00-landing-mobile');

    await page.goto('/login');
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
    const overflowLogin = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    expect(overflowLogin).toBe(false);
    await shot(page, '29-mobile-login');

    await login(page, GUEST);
    await expect(page).toHaveURL(/\/guest\/reports$/);
    await expect(page.getByRole('heading', { name: 'My lost reports' })).toBeVisible();
    const overflowList = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    expect(overflowList).toBe(false);
    await shot(page, '30-mobile-guest-reports');

    // sidebar tersembunyi di mobile, muncul lewat tombol menu
    await expect(page.getByRole('navigation', { name: 'Main navigation' })).toHaveCount(0);
    await page.getByRole('button', { name: 'Buka menu navigasi' }).click();
    await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeVisible();
    await shot(page, '31-mobile-sidebar-open');
    await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Report Lost Item' }).click();
    await expect(page).toHaveURL(/\/guest\/new$/);

    // halaman report wizard mobile
    await expect(page.getByRole('heading', { name: 'Report a lost item' })).toBeVisible();
    const overflowForm = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    expect(overflowForm).toBe(false);
    await shot(page, '32-mobile-new-report');
    expectNoErrors(errs);
  });

  test('global manager properties page renders on tablet width', async ({ page }) => {
    await page.setViewportSize({ width: 820, height: 1180 });
    const errs = trackErrors(page);
    await login(page, MANAGER);
    await expect(page).toHaveURL(/\/gm\/properties$/);
    await expect(page.getByRole('heading', { name: 'Property management' })).toBeVisible();
    await expect(page.getByRole('cell', { name: /Bali Nusa Dua Resort & Spa/ })).toBeVisible({ timeout: 25_000 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    expect(overflow).toBe(false);
    await shot(page, '33-tablet-properties');
    expectNoErrors(errs);
  });
});
