import { expect, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

export const PASSWORD = 'Marriott#2026';
export const GUEST = 'guest.ayu@marriott-demo.test';
export const GUEST2 = 'guest.daniel@marriott-demo.test';
export const HK_BALI = 'hk.bali@marriott-demo.test';
export const ADMIN_BALI = 'admin.bali@marriott-demo.test';
export const ADMIN_JKT = 'admin.jakarta@marriott-demo.test';
export const MANAGER = 'manager@marriott-demo.test';

export const ROOT = path.resolve(__dirname, '../../..');
export const SHOTS = path.resolve(__dirname, '../screenshots');
export const ASSETS = path.join(ROOT, 'seed_assets');

export function asset(name: string): string {
  const p = path.join(ASSETS, name);
  if (!fs.existsSync(p)) throw new Error(`Asset tidak ditemukan: ${p}`);
  return p;
}

export interface ErrorTracker {
  consoleErrors: string[];
  networkErrors: string[];
  pageErrors: string[];
}

export function trackErrors(page: Page): ErrorTracker {
  const tracker: ErrorTracker = { consoleErrors: [], networkErrors: [], pageErrors: [] };
  page.on('console', (msg) => {
    if (msg.type() !== 'error') return;
    const text = msg.text();
    // abaikan error jaringan gambar eksternal / font yang tidak memengaruhi fungsi
    if (/Failed to load resource/.test(text)) return;
    if (/favicon/.test(text)) return;
    tracker.consoleErrors.push(text);
  });
  page.on('pageerror', (err) => tracker.pageErrors.push(String(err)));
  page.on('response', (resp) => {
    const url = resp.url();
    if (resp.status() >= 400 && url.includes('/api/')) {
      tracker.networkErrors.push(`${resp.status()} ${resp.request().method()} ${url}`);
    }
  });
  return tracker;
}

export function expectNoErrors(tracker: ErrorTracker): void {
  expect(tracker.pageErrors, `Uncaught page errors: ${tracker.pageErrors.join(' | ')}`).toEqual([]);
  expect(tracker.consoleErrors, `Console errors: ${tracker.consoleErrors.join(' | ')}`).toEqual([]);
  expect(tracker.networkErrors, `API errors: ${tracker.networkErrors.join(' | ')}`).toEqual([]);
}

export async function shot(page: Page, name: string): Promise<void> {
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: true });
}

export async function login(page: Page, email: string, password = PASSWORD): Promise<void> {
  await page.goto('/login');
  await page.locator('#login-email').fill(email);
  await page.locator('#login-password').fill(password);
  await page.getByRole('button', { name: /Sign in/i }).click();
  await page.waitForURL(/\/(guest|hk|admin|gm)(\/|$)/, { timeout: 30_000 });
  // Header selalu tampil di semua ukuran; sidebar tersembunyi di mobile (drawer).
  await expect(page.locator('header').first()).toBeVisible();
}

export async function logout(page: Page): Promise<void> {
  const btn = page.getByRole('button', { name: /Sign out/i }).first();
  if (await btn.isVisible().catch(() => false)) {
    await btn.click();
  } else {
    await page.evaluate(() => {
      for (const k of Object.keys(localStorage)) if (k.startsWith('sb-')) localStorage.removeItem(k);
    });
    await page.goto('/login');
  }
  await page.waitForURL(/\/login/, { timeout: 20_000 });
}
