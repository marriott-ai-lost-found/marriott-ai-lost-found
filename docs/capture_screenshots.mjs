// Ambil screenshot aplikasi untuk laporan UAS (docs/laporan-assets/*.jpg).
// Prasyarat: frontend (5173), backend (5000), AI service (8001) berjalan; data demo tersedia.
// Jalankan: node docs/capture_screenshots.mjs
import { chromium } from 'file:///C:/Users/ASUS/marriott-ai-lost-found/tests/frontend/node_modules/@playwright/test/index.mjs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

const dir = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(dir, 'laporan-assets');
fs.mkdirSync(out, { recursive: true });
const BASE = 'http://127.0.0.1:5173';
const PASSWORD = 'Marriott#2026';

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.25 });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 160)));

async function shot(name, opts = {}) {
  await page.waitForTimeout(opts.wait ?? 1200);
  const file = path.join(out, name + '.jpg');
  await page.screenshot({ path: file, type: 'jpeg', quality: 86, fullPage: opts.fullPage ?? false });
  console.log('shot', name);
}

async function login(email) {
  await page.goto(BASE + '/login');
  await page.locator('#login-email').waitFor();
  await page.locator('#login-email').fill(email);
  await page.locator('#login-password').fill(PASSWORD);
  await page.getByRole('button', { name: /Sign in/i }).click();
  await page.waitForURL(/\/(guest|hk|admin|gm)(\/|$)/, { timeout: 40000 });
  await page.locator('header').first().waitFor();
}

async function logout() {
  // Bersihkan sesi lokal lalu kembali ke login (lebih andal daripada klik tombol di sidebar mobile/desktop).
  await page.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('sb-')) localStorage.removeItem(k); });
  await page.goto(BASE + '/login');
  await page.locator('#login-email').waitFor();
}

async function waitText(text, timeout = 45000) {
  await page.getByText(text).first().waitFor({ timeout });
}

// 1. Landing
await page.goto(BASE + '/');
await page.getByRole('heading', { name: /Every lost item/i }).waitFor();
await shot('01-landing', { wait: 1600 });

// 2. Login
await page.goto(BASE + '/login');
await page.locator('#login-email').waitFor();
await shot('02-login', { wait: 1400 });

// 3-4. Guest — My lost reports
await login('guest.ayu@marriott-demo.test');
await page.waitForURL(/\/guest\/reports$/);
await waitText('Jam tangan silver');
await shot('03-guest-reports', { wait: 2200 });

// 5. Guest — Katalog barang temuan
await page.goto(BASE + '/guest/search');
await page.getByRole('heading', { name: 'Search found items' }).waitFor();
await waitText('barang temuan tersedia');
await page.locator('article').first().waitFor({ timeout: 30000 });
await shot('04-guest-catalog', { wait: 3500 });

// 6. Guest — Wizard terisi otomatis dari katalog
const firstBtn = page.getByRole('button', { name: /Ini barang saya/i }).first();
await firstBtn.click();
await page.waitForURL(/\/guest\/new\?from=/, { timeout: 20000 });
await waitText('diisi otomatis', 30000);
await shot('05-guest-wizard', { wait: 1200 });

// 7. Guest — Detail laporan + kandidat AI (input & output AI)
await page.goto(BASE + '/guest/reports');
await waitText('Jam tangan silver');
await page.getByLabel('Cari laporan').fill('Jam tangan silver');
await page.getByLabel('Cari laporan').press('Enter');
await page.waitForTimeout(1200);
await page.getByRole('row', { name: /Jam tangan silver/ }).getByRole('link', { name: 'Details' }).click();
await page.waitForURL(/\/guest\/reports\/[0-9a-f-]{36}$/);
await waitText('AI match candidates', 30000);
await waitText('Combined score', 35000);
await page.waitForTimeout(3500);
await page.evaluate(() => window.scrollTo(0, 250));
await shot('06-guest-ai-detail', { wait: 800 });

// 8-9. Guest — Claims & Returns
await page.goto(BASE + '/guest/claims');
await page.getByRole('heading', { name: 'Claims & returns' }).waitFor();
await page.getByRole('tab', { name: 'Return tracking' }).waitFor();
await page.waitForTimeout(2200);
await shot('07-guest-claims', { wait: 800 });
await page.getByRole('tab', { name: 'Return tracking' }).click();
await shot('08-guest-returns', { wait: 1800 });

await logout();

// 10-11. Housekeeping — Found items + modal
await login('hk.bali@marriott-demo.test');
await page.waitForURL(/\/hk\/found$/);
await page.getByRole('heading', { name: 'Found items' }).waitFor();
await page.waitForTimeout(3000);
await shot('09-housekeeping-found', { wait: 600 });
await page.getByRole('button', { name: 'Record found item' }).first().click();
const dlg = page.getByRole('dialog');
await dlg.getByRole('heading', { name: 'Record a found item' }).waitFor();
await dlg.locator('#fi-name').fill('Brown leather wallet');
await dlg.locator('#fi-category').selectOption('Wallet & Purse');
await dlg.locator('#fi-color').fill('Brown');
await dlg.locator('#fi-brand').fill('Coach');
await dlg.locator('#fi-found').fill('Room 1204');
await dlg.locator('#fi-storage').fill('Front Desk Drawer 2');
await dlg.locator('#fi-desc').fill('Brown leather bifold wallet with several business cards inside.');
await shot('10-housekeeping-modal', { wait: 700 });
await dlg.getByRole('button', { name: 'Cancel' }).click();
await logout();

// 12. Admin — AI Matches
await login('admin.bali@marriott-demo.test');
await page.waitForURL(/\/admin\/matches$/);
await waitText('AI matching results');
await page.waitForTimeout(3200);
await shot('11-admin-matches', { wait: 600 });
await logout();

// 13. Admin Jakarta — verifikasi klaim (pending laptop)
await login('admin.jakarta@marriott-demo.test');
await page.goto(BASE + '/admin/claims');
await page.getByRole('heading', { name: 'Claim verification' }).waitFor();
await waitText('Black 14-inch laptop', 35000);
await page.waitForTimeout(1500);
const row = page.getByRole('row', { name: /Black 14-inch laptop/ }).first();
const verifyBtn = row.getByRole('button', { name: /Verify|View/ }).first();
await verifyBtn.click();
const claimDlg = page.getByRole('dialog');
await claimDlg.getByText('Guest verification details').waitFor({ timeout: 30000 });
await page.evaluate(() => { const d = document.querySelector('[role=dialog]'); if (d && d.parentElement) d.parentElement.scrollTop = 0; });
await shot('12-admin-claim-modal', { wait: 1400 });
await claimDlg.getByRole('button', { name: 'Cancel' }).click();

// 14. Admin — Returns modal
await page.goto(BASE + '/admin/returns');
await page.getByRole('heading', { name: 'Return management' }).waitFor();
await page.waitForTimeout(3200);
const upd = page.getByRole('button', { name: 'Update status' }).first();
if (await upd.isVisible().catch(() => false)) {
  await upd.click();
  await page.getByRole('dialog').getByRole('heading', { name: 'Return processing' }).waitFor();
  await page.evaluate(() => { const d = document.querySelector('[role=dialog]'); if (d && d.parentElement) d.parentElement.scrollTop = 0; });
  await shot('13-admin-return-modal', { wait: 1000 });
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
} else {
  await shot('13-admin-return-modal', { wait: 500 });
}
await logout();

// 15-16. Global Manager — Properties & Users
await login('manager@marriott-demo.test');
await page.waitForURL(/\/gm\/properties$/);
await page.getByRole('heading', { name: 'Property management' }).waitFor();
await waitText('Bali Nusa Dua Resort & Spa', 30000);
await shot('14-gm-properties', { wait: 2200 });
await page.goto(BASE + '/gm/users');
await page.getByRole('heading', { name: 'Users & role assignments' }).waitFor();
await page.waitForTimeout(3000);
await shot('15-gm-users', { wait: 600 });
await logout();

// 17. Guest — Notifikasi
await login('guest.ayu@marriott-demo.test');
await page.goto(BASE + '/notifications');
await page.getByRole('heading', { name: 'Notifications' }).waitFor();
await page.waitForTimeout(3000);
await shot('16-guest-notifications', { wait: 600 });

console.log('errors:', JSON.stringify(errors));
await browser.close();
