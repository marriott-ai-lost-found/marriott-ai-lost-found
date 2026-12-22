import { test, expect } from '@playwright/test';
import { asset, trackErrors, expectNoErrors } from './helpers';

test.describe('Public guest flow (tanpa login)', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('halaman utama langsung menampilkan navbar, search bar, dan lacak laporan tanpa login', async ({ page }) => {
    const errs = trackErrors(page);
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Every lost item has a way home/i })).toBeVisible({ timeout: 25_000 });
    await expect(page.getByRole('navigation', { name: 'Navigasi utama' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Lapor Barang', exact: true }).first()).toBeVisible();
    const bar = page.getByRole('region', { name: 'Pencarian dan pelacakan laporan' });
    await expect(bar).toBeVisible();
    expect(await bar.getByLabel('Cari barang temuan di seluruh properti').isVisible()).toBe(true);
    // Tidak ada ajakan login/daftar untuk pengunjung biasa
    await expect(page.getByRole('link', { name: /^(Sign in|Create account|Register)$/i })).toHaveCount(0);

    // Tab Lacak Laporan langsung bisa dipakai
    await bar.getByRole('tab', { name: /Lacak Laporan/ }).click();
    await expect(bar.getByLabel('Kode laporan')).toBeVisible();
    await expect(bar.getByLabel('Email atau nomor telepon')).toBeVisible();

    // Search bar mengarah ke katalog publik tanpa login
    await bar.getByRole('tab', { name: /Cari Barang Temuan/ }).click();
    await bar.getByLabel('Cari barang temuan di seluruh properti').fill('wallet');
    await bar.getByRole('button', { name: 'Cari Barang' }).click();
    await expect(page).toHaveURL(/\/found\?search=wallet/);
    await expect(page.getByRole('heading', { name: 'Search found items' })).toBeVisible();
    await expect(page.locator('article').filter({ hasText: /wallet/i }).first()).toBeVisible({ timeout: 30_000 });
    expectNoErrors(errs);
  });

  test('tamu dapat melapor, melihat kandidat AI, klaim, dan melacak status tanpa akun', async ({ page }) => {
    const errs = trackErrors(page);
    const uniq = Date.now().toString().slice(-6);
    const itemName = `Uji Publik E2E Dompet ${uniq}`;
    const email = `publik.${uniq}@example.test`;

    // Katalog publik -> prefill wizard (tanpa login)
    await page.goto('/found?search=wallet');
    const foundCard = page.locator('article').filter({ hasText: /wallet/i }).first();
    await expect(foundCard).toBeVisible({ timeout: 30_000 });
    await foundCard.getByRole('button', { name: /Ini barang saya/i }).click();
    await expect(page).toHaveURL(/\/report\?from=/);
    await expect(page.getByRole('heading', { name: 'Report a lost item' })).toBeVisible();
    await expect(page.locator('#item_name')).not.toHaveValue('');

    // Isi ulang data agar laporan unik & jelas
    await page.locator('#item_name').fill(itemName);
    await page.locator('#category').selectOption('Wallet & Purse');
    await page.locator('#color').fill('Brown');
    await page.locator('#brand').fill('Coach');
    await page.locator('#description').fill('Dompet kulit coklat lipat dengan beberapa kartu nama dan kartu transit di dalamnya, kondisi kulit sedikit mengkilap.');
    await page.getByRole('button', { name: 'Continue' }).click();
    await page.locator('#lost_date').fill('2026-12-20');
    await page.locator('#property_id').selectOption({ label: 'Bali Nusa Dua Resort & Spa — Bali, Indonesia' });
    await page.locator('#lost_location').fill('Lobby Lounge');
    await page.getByRole('button', { name: 'Continue' }).click();

    // Kontak wajib salah satu (tanpa akun)
    await page.getByRole('button', { name: /Kirim laporan & lihat kandidat AI/i }).click();
    await expect(page.getByText('Isi email atau nomor telepon agar petugas dapat menghubungi Anda')).toBeVisible();
    await page.locator('input[type=file]').setInputFiles(asset('wallet_lost.jpg'));
    await page.locator('#contact_email').fill(email);
    await page.getByRole('button', { name: /Kirim laporan & lihat kandidat AI/i }).click();

    await page.waitForURL(/\/track\/[0-9a-f-]{36}/, { timeout: 150_000 });
    await expect(page.getByText(/berhasil dikirim/i).first()).toBeVisible({ timeout: 30_000 });
    const bodyText = await page.locator('body').innerText();
    const reportCode = bodyText.match(/LST-2026-\d{4,}/)?.[0];
    expect(reportCode).toBeTruthy();
    await expect(page.getByRole('heading', { name: 'Kandidat barang temuan' })).toBeVisible();
    await expect(page.getByText('Status klaim & pengembalian')).toBeVisible();

    // Ajukan klaim pada kandidat pertama yang tersedia
    const claimBtn = page.getByRole('button', { name: 'Submit claim' }).first();
    await expect(claimBtn).toBeVisible({ timeout: 30_000 });
    await claimBtn.click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('heading', { name: 'Ajukan klaim' })).toBeVisible();
    await dialog.locator('#public-claim-details').fill('Dompet coklat ini milik saya: di dalamnya ada kartu nama dan kartu transit, kulitnya sedikit mengkilap.');
    await dialog.getByRole('button', { name: 'Kirim klaim' }).click();
    await expect(page.getByText(/Klaim berhasil diajukan/i).first()).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText('Pending Verification').first()).toBeVisible({ timeout: 20_000 });

    // Lacak ulang lewat /track (kode laporan + email) tanpa login
    const trackUrl = page.url();
    await page.goto('/track');
    await expect(page.getByRole('heading', { name: 'Lacak status laporan Anda' })).toBeVisible();
    await page.locator('#track-code').fill(reportCode!);
    await page.locator('#track-contact').fill(email);
    await page.getByRole('button', { name: 'Lacak Laporan' }).click();
    await page.waitForURL(/\/track\/[0-9a-f-]{36}/, { timeout: 45_000 });
    expect(page.url()).toBe(trackUrl);
    await expect(page.getByText(reportCode!).first()).toBeVisible();
    expectNoErrors(errs);
  });

  test('area staf terpisah di /admin dan tetap memerlukan login', async ({ page }) => {
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
    await expect(page.getByRole('link', { name: /Laporkan barang hilang tanpa akun/i })).toBeVisible();
    // Halaman login staf tidak memakai navbar publik
    await expect(page.getByRole('navigation', { name: 'Navigasi utama' })).toHaveCount(0);
  });
});
