import { test, expect } from '@playwright/test';
import { GUEST, login, logout, shot, trackErrors, expectNoErrors } from './helpers';

test.describe('Authentication & route protection', () => {
  test('unauthenticated visitor is redirected to login and invalid credentials show an error', async ({ page }) => {
    const errs = trackErrors(page);
    await page.goto('/guest');
    await expect(page).toHaveURL(/\/login$/);
    await page.goto('/admin/reports');
    await expect(page).toHaveURL(/\/login$/);

    await page.locator('#login-email').fill(GUEST);
    await page.locator('#login-password').fill('wrong-password-123');
    await page.getByRole('button', { name: /Sign in/i }).click();
    await expect(page.getByRole('alert').filter({ hasText: /salah|invalid/i })).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
    await shot(page, '01-login-error');
    expectNoErrors(errs);
  });

  test('guest can sign in, is role-redirected, cannot open admin routes, and can sign out', async ({ page }) => {
    const errs = trackErrors(page);
    await page.goto('/login');
    await shot(page, '01-login-desktop');
    await login(page, GUEST);
    await expect(page).toHaveURL(/\/guest\/reports$/);
    await expect(page.getByRole('heading', { name: 'My lost reports' })).toBeVisible();
    await shot(page, '02-guest-dashboard');

    // Role guard: guest tidak boleh membuka halaman admin / global manager
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/guest\/reports$/);
    await page.goto('/gm/users');
    await expect(page).toHaveURL(/\/guest\/reports$/);
    await page.goto('/admin/claims');
    await expect(page).toHaveURL(/\/guest\/reports$/);

    await logout(page);
    await expect(page).toHaveURL(/\/login$/);
    expectNoErrors(errs);
  });

  test('registration form validates input and exposes role restrictions note', async ({ page }) => {
    await page.goto('/register');
    await page.getByRole('button', { name: /Create account/i }).click();
    await expect(page.getByText('Nama lengkap minimal 2 karakter')).toBeVisible();
    await expect(page.getByText('Masukkan email yang valid')).toBeVisible();
    await page.locator('#reg-name').fill('Test Guest');
    await page.locator('#reg-email').fill('not-an-email');
    await page.locator('#reg-password').fill('weak');
    await page.locator('#reg-confirm').fill('weak');
    await page.getByRole('button', { name: /Create account/i }).click();
    await expect(page.getByText(/Password belum memenuhi syarat/i)).toBeVisible();
    await expect(page.getByText(/Akun baru selalu terdaftar sebagai Guest/i)).toBeVisible();
    await shot(page, '01-register-validation');
  });

  test('forgot password page sends reset request safely', async ({ page }) => {
    await page.goto('/forgot-password');
    await page.locator('#fp-email').fill('guest.ayu@marriott-demo.test');
    await page.getByRole('button', { name: /Send reset link/i }).click();
    // Supabase default SMTP membatasi pengiriman email (429). UI harus menampilkan sukses ATAU pesan error yang jelas.
    const success = page.getByText(/Jika email/i);
    const failure = page.getByRole('alert');
    await expect(success.or(failure)).toBeVisible({ timeout: 25_000 });
    await shot(page, '01-forgot-password-sent');
  });
});
