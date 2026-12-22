import { test, expect } from '@playwright/test';
import { ADMIN_BALI, ADMIN_JKT, login, expectNoErrors, shot, trackErrors } from './helpers';

test.describe.serial('Admin verification flow', () => {
  test('admin lands directly on AI matches review queue', async ({ page }) => {
    const errs = trackErrors(page);
    await login(page, ADMIN_BALI);
    await expect(page).toHaveURL(/\/admin\/matches$/);
    await expect(page.getByRole('heading', { name: 'AI matching results' })).toBeVisible();
    await expect(page.getByText(/Lost & Found Admin · Review queue/i)).toBeVisible();
    // Sidebar tidak lagi memuat dashboard/analytics untuk admin
    await expect(page.getByRole('link', { name: 'Dashboard' })).toHaveCount(0);
    await shot(page, '13-admin-matches-home');
    expectNoErrors(errs);
  });

  test('admin reviews lost reports, AI matches, and can open report detail', async ({ page }) => {
    const errs = trackErrors(page);
    await login(page, ADMIN_BALI);
    await page.getByRole('link', { name: 'Lost Reports' }).click();
    await expect(page).toHaveURL(/\/admin\/reports$/);
    await expect(page.getByRole('heading', { name: 'Lost reports' })).toBeVisible();
    // hanya laporan properti Bali yang terlihat (admin properti)
    const rows = page.locator('table tbody tr');
    await expect(rows.first()).toBeVisible({ timeout: 20_000 });
    const count = await rows.count();
    for (let i = 0; i < count; i++) {
      await expect(rows.nth(i)).toContainText('Bali');
    }
    await shot(page, '14-admin-reports');

    // buka detail laporan pertama yang punya match
    await page.getByRole('link', { name: 'Review' }).first().click();
    await expect(page).toHaveURL(/\/admin\/reports\/[0-9a-f-]{36}$/);
    // Halaman detail laporan staf fokus pada rincian laporan; kandidat barang lain hanya di menu AI Matches.
    await expect(page.getByText('Rincian informasi')).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText('Foto barang')).toBeVisible();
    await expect(page.getByText('AI match candidates')).toHaveCount(0);
    await shot(page, '15-admin-report-detail');
    await page.goBack();

    await page.getByRole('link', { name: 'AI Matches' }).click();
    await expect(page).toHaveURL(/\/admin\/matches$/);
    await expect(page.getByRole('heading', { name: 'AI matching results' })).toBeVisible();
    await page.getByLabel('Filter level').selectOption('high');
    await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 20_000 });
    await shot(page, '16-admin-matches');
    expectNoErrors(errs);
  });

  test('admin verifies the pending claim (approve) and processes the return to ready-for-collection', async ({ page }) => {
    const errs = trackErrors(page);
    await login(page, ADMIN_BALI);
    await page.getByRole('link', { name: 'Claims', exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/claims$/);
    const row = page.getByRole('row', { name: /Silver wristwatch/ }).first();
    await expect(row).toBeVisible({ timeout: 20_000 });

    if (await row.getByRole('button', { name: 'Verify' }).isVisible().catch(() => false)) {
      await row.getByRole('button', { name: 'Verify' }).click();
      const dialog = page.getByRole('dialog');
      await expect(dialog.getByRole('heading', { name: 'Claim verification' })).toBeVisible();
      await expect(dialog.getByText('Guest verification details')).toBeVisible();
      // coba submit tanpa keputusan -> error
      await dialog.getByRole('button', { name: 'Submit decision' }).click();
      await expect(dialog.getByText('Pilih keputusan: Approve atau Reject')).toBeVisible();
      await dialog.getByRole('button', { name: /Approve claim/i }).click();
      await dialog.locator('#claim-method').selectOption('pickup');
      await dialog.locator('#claim-notes').fill('Identifikasi sesuai: goresan kaca dan tali kulit cocok dengan barang temuan.');
      await shot(page, '17-claim-verification-modal');
      await dialog.getByRole('button', { name: 'Confirm approval' }).click();
      await expect(page.getByText(/Klaim disetujui/i)).toBeVisible({ timeout: 20_000 });
    }
    await expect(row.getByText('Claim Approved').first()).toBeVisible({ timeout: 20_000 });
    await shot(page, '18-admin-claims');

    // Returns: update claim_approved -> preparing_for_return -> ready_for_collection
    await page.getByRole('link', { name: 'Returns', exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/returns$/);
    const retRow = page.getByRole('row', { name: /Silver wristwatch/ }).first();
    await expect(retRow).toBeVisible({ timeout: 20_000 });
    if (await retRow.getByRole('button', { name: 'Update status' }).isVisible().catch(() => false)) {
      await retRow.getByRole('button', { name: 'Update status' }).click();
      const modal = page.getByRole('dialog');
      await expect(modal.getByRole('heading', { name: 'Return processing' })).toBeVisible();
      const next = modal.locator('#return-status');
      const options = await next.locator('option').allTextContents();
      if (options.includes('Preparing for Return')) {
        await next.selectOption({ label: 'Preparing for Return' });
        await modal.locator('#return-notes').fill('Barang disiapkan di front desk untuk diambil tamu.');
        await modal.getByRole('button', { name: 'Update status' }).click();
        await expect(page.getByText(/Status pengembalian diperbarui/i)).toBeVisible({ timeout: 20_000 });
        await retRow.getByRole('button', { name: 'Update status' }).click();
        await expect(page.getByRole('dialog').getByRole('heading', { name: 'Return processing' })).toBeVisible();
        await page.getByRole('dialog').locator('#return-status').selectOption({ label: 'Ready for Collection' });
        await page.getByRole('dialog').locator('#return-notes').fill('Siap diambil di Front Desk Bali Nusa Dua.');
        await shot(page, '19-return-update-modal');
        await page.getByRole('dialog').getByRole('button', { name: 'Update status' }).click();
        await expect(page.getByText(/Status pengembalian diperbarui/i).last()).toBeVisible({ timeout: 20_000 });
      }
    }
    await expect(retRow.getByText(/Ready for Collection|Preparing for Return|Returned to Guest|Closed/).first()).toBeVisible({ timeout: 20_000 });
    await shot(page, '20-admin-returns');
    expectNoErrors(errs);
  });

  test('admin from another property (Jakarta) sees only Jakarta-scoped data and cannot approve Bali claims', async ({ page }) => {
    const errs = trackErrors(page);
    await login(page, ADMIN_JKT);
    await page.getByRole('link', { name: 'Claims', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Claim verification' })).toBeVisible();
    await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 20_000 });
    // Klaim "Silver wristwatch" ada di found item Bali -> tidak boleh terlihat oleh admin Jakarta
    await expect(page.getByRole('row', { name: /Silver wristwatch/ })).toHaveCount(0);
    await shot(page, '21-admin-jakarta-claims');

    // Global manager-only route diarahkan kembali ke halaman utama admin (review queue)
    await page.goto('/gm/users');
    await expect(page).toHaveURL(/\/admin\/matches$/);
    expectNoErrors(errs);
  });
});
