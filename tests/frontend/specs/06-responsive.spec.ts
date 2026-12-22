import { test, expect } from '@playwright/test';
import { GUEST, MANAGER, login, shot, trackErrors, expectNoErrors } from './helpers';

test.describe('Responsive interface', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('login and guest dashboard render on mobile without horizontal overflow', async ({ page }) => {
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
    await expect(page.getByRole('heading', { name: /Good day, Ayu/i })).toBeVisible();
    const overflowDash = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    expect(overflowDash).toBe(false);
    await shot(page, '30-mobile-guest-dashboard');

    // sidebar tersembunyi di mobile, muncul lewat tombol menu
    await expect(page.getByRole('navigation', { name: 'Main navigation' })).toHaveCount(0);
    await page.getByRole('button', { name: 'Buka menu navigasi' }).click();
    await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeVisible();
    await shot(page, '31-mobile-sidebar-open');
    await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'My Reports' }).click();
    await expect(page).toHaveURL(/\/guest\/reports$/);

    // halaman report form mobile
    await page.goto('/guest/new');
    await expect(page.getByRole('heading', { name: 'Report a lost item' })).toBeVisible();
    const overflowForm = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    expect(overflowForm).toBe(false);
    await shot(page, '32-mobile-new-report');
    expectNoErrors(errs);
  });

  test('manager analytics renders on tablet width', async ({ page }) => {
    await page.setViewportSize({ width: 820, height: 1180 });
    const errs = trackErrors(page);
    await login(page, MANAGER);
    await page.goto('/gm/reports');
    await expect(page.locator('.recharts-responsive-container').first()).toBeVisible({ timeout: 30_000 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    expect(overflow).toBe(false);
    await shot(page, '33-tablet-analytics');
    expectNoErrors(errs);
  });
});
