import { test, expect } from '@playwright/test';
import { GUEST, asset, login, expectNoErrors, shot, trackErrors } from './helpers';

const uniqueSuffix = Date.now().toString().slice(-6);
const reportName = `Test kamera mirrorless hitam ${uniqueSuffix}`;

test.describe.serial('Guest lost & found flow', () => {
  test('submit a lost report with photo, run AI matching, and view results', async ({ page }) => {
    const errs = trackErrors(page);
    await login(page, GUEST);
    await page.getByRole('link', { name: 'Report Lost Item' }).click();
    await expect(page).toHaveURL(/\/guest\/new$/);

    // Wizard langkah 1 — validasi sisi klien saat klik Continue dengan form kosong
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await expect(page.getByText('Nama barang minimal 2 karakter')).toBeVisible();
    await expect(page.getByText('Deskripsi minimal 10 karakter agar AI dapat mencocokkan dengan baik')).toBeVisible();

    await page.locator('#item_name').fill(reportName);
    await page.locator('#category').selectOption('Electronics');
    await page.locator('#color').fill('Black');
    await page.locator('#brand').fill('Sony');
    await page.locator('#description').fill('Kamera mirrorless hitam dengan lensa kit, ada tas kamera hitam dan pengisi daya di dalamnya.');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();

    // Langkah 2 — lokasi & tanggal
    await expect(page.locator('#lost_date')).toBeVisible();
    const today = new Date().toISOString().slice(0, 10);
    await page.locator('#lost_date').fill(today);
    await page.locator('#property_id').selectOption({ label: 'Bali Nusa Dua Resort & Spa — Bali, Indonesia' });
    await page.locator('#lost_location').fill('Pool Deck');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();

    // Langkah 3 — foto & kontak, lalu submit
    await expect(page.getByText('Photo of the item').first()).toBeVisible();
    await page.locator('#contact_phone').fill('+62 812 1000 1001');
    await page.locator('input[type=file]').setInputFiles(asset('camera_lost.jpg'));
    await expect(page.getByAltText('Pratinjau gambar')).toBeVisible();
    await shot(page, '03-new-report-form');

    // Klik via DOM: tombol langsung berubah label ("Mengunggah laporan...") dan halaman berpindah
    // setelah submit, sehingga pengecekan actionability Playwright bisa kehilangan elemen.
    await page.getByRole('button', { name: /Submit report & run AI matching/i }).evaluate((el) => (el as HTMLButtonElement).click());
    // redirect ke detail laporan setelah laporan + AI matching selesai
    await page.waitForURL(/\/guest\/reports\/[0-9a-f-]{36}$/, { timeout: 170_000 });
    await expect(page.getByRole('heading', { name: reportName })).toBeVisible();
    await expect(page.getByText(/LST-\d{4}-\d{4}/).first()).toBeVisible();
    await expect(page.getByText(/AI match candidates/i)).toBeVisible();
    // harus ada minimal satu kartu kandidat dengan skor
    await expect(page.locator('text=/Combined score/i').first()).toBeVisible({ timeout: 20_000 });
    await expect(page.locator('text=/Visual similarity \\(CLIP\\)/i').first()).toBeVisible();
    // Alur ringkas: tamu bisa langsung klaim kandidat (pending/approved) tanpa menunggu approval kandidat.
    await expect(page.getByRole('button', { name: 'Submit claim' }).first()).toBeVisible({ timeout: 20_000 });
    await shot(page, '04-report-detail-matches');
    expectNoErrors(errs);
  });

  test('my reports list supports search and status filter, and owns the new report', async ({ page }) => {
    const errs = trackErrors(page);
    await login(page, GUEST);
    await page.getByRole('link', { name: 'My Reports' }).click();
    await expect(page).toHaveURL(/\/guest\/reports$/);
    await page.getByLabel('Cari laporan').fill(reportName);
    await page.getByLabel('Cari laporan').press('Enter');
    await expect(page.getByRole('cell', { name: reportName })).toBeVisible({ timeout: 20_000 });

    await page.getByLabel('Cari laporan').fill('');
    await page.getByLabel('Cari laporan').press('Enter');
    // Filter status harus konsisten menampilkan baris berstatus terpilih (atau empty state bila tidak ada).
    await page.getByLabel('Filter status').selectOption('submitted');
    await expect(page.locator('table tbody tr').first().or(page.getByText('Tidak ada laporan').first())).toBeVisible({ timeout: 25_000 });
    const filteredRows = page.locator('table tbody tr');
    const filteredCount = await filteredRows.count();
    for (let i = 0; i < filteredCount; i++) {
      await expect(filteredRows.nth(i)).toContainText('Submitted');
    }
    await page.getByLabel('Filter status').selectOption('');
    await expect(page.getByRole('cell', { name: reportName })).toBeVisible({ timeout: 25_000 });
    await shot(page, '05-my-reports');
    expectNoErrors(errs);
  });

  test('guest can submit a claim for an approved AI match (watch report)', async ({ page }) => {
    const errs = trackErrors(page);
    await login(page, GUEST);
    await page.goto('/guest/reports');
    await page.getByLabel('Cari laporan').fill('Jam tangan silver');
    await page.getByLabel('Cari laporan').press('Enter');
    await expect(page.getByRole('cell', { name: /Jam tangan silver/ })).toBeVisible({ timeout: 20_000 });
    await page.getByRole('row', { name: /Jam tangan silver/ }).getByRole('link', { name: 'Details' }).click();
    await expect(page).toHaveURL(/\/guest\/reports\/[0-9a-f-]{36}$/);
    await page.waitForLoadState('networkidle');

    const claimBtn = page.getByRole('button', { name: 'Submit claim' }).first();
    if (await claimBtn.isVisible().catch(() => false)) {
      await claimBtn.click();
      const dialog = page.getByRole('dialog');
      await expect(dialog).toBeVisible();
      // validasi minimal karakter
      await dialog.locator('#claim-details').fill('pendek');
      await dialog.getByRole('button', { name: 'Submit claim' }).click();
      await expect(dialog.getByText('Detail identifikasi tambahan minimal 10 karakter')).toBeVisible();
      await dialog.locator('#claim-details').fill('Jam tangan silver tali kulit coklat, ada goresan halus di kaca dan nomor seri di belakang.');
      await shot(page, '05-claim-modal');
      await dialog.getByRole('button', { name: 'Submit claim' }).click();
      await expect(page.getByText(/Klaim berhasil diajukan/i)).toBeVisible({ timeout: 20_000 });
    }

    await page.getByRole('link', { name: 'Claims & Returns' }).first().click();
    await expect(page).toHaveURL(/\/guest\/claims$/);
    await expect(page.getByRole('heading', { name: 'Claims & returns' })).toBeVisible();
    // Klaim bisa baru dibuat pada run ini, atau sudah ada dari run sebelumnya (spec dirancang idempotent).
    await expect(page.getByText(/Silver wristwatch|Jam tangan silver/).first()).toBeVisible({ timeout: 20_000 });
    await shot(page, '06-my-claims');
    await page.getByRole('tab', { name: 'Return tracking' }).click();
    await expect(page.getByText('Return tracking').first()).toBeVisible();
    await shot(page, '07-my-returns');
    expectNoErrors(errs);
  });

  test('notifications page lists updates and can mark all as read', async ({ page }) => {
    const errs = trackErrors(page);
    await login(page, GUEST);
    await page.goto('/notifications');
    await expect(page.getByRole('heading', { name: 'Notifications' })).toBeVisible();
    await expect(page.getByText(/Lost report submitted/i).first()).toBeVisible({ timeout: 20_000 });
    await page.getByRole('button', { name: /Mark all as read/i }).click();
    await expect(page.getByText(/Semua notifikasi ditandai sudah dibaca/i)).toBeVisible();
    await shot(page, '08-notifications');
    expectNoErrors(errs);
  });
});
