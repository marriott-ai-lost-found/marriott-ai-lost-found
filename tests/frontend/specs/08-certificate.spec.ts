import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { asset, expectNoErrors, login, MANAGER, trackErrors } from './helpers';

test.describe('Surat Tanda Kehilangan (STK)', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('klaim disetujui admin → STK berkode terbit, bisa dicari, tampil di halaman lacak & bisa dicetak', async ({ page, request, browser }) => {
    const errs = trackErrors(page);
    const uniq = Date.now().toString().slice(-6);
    const email = `sertifikat.${uniq}@example.test`;

    // 1) Laporan publik + klaim lewat API (tanpa login)
    const propsResp = await request.get('/api/public/properties');
    expect(propsResp.ok()).toBeTruthy();
    const bali = (await propsResp.json()).items.find((p: { property_code: string }) => p.property_code === 'MAR-BALI');
    expect(bali).toBeTruthy();
    const createResp = await request.post('/api/public/lost-reports', {
      multipart: {
        item_name: `Uji Publik E2E Sertifikat ${uniq}`,
        category: 'Wallet & Purse',
        description: 'Dompet kulit coklat lipat dengan beberapa kartu nama dan kartu transit di dalamnya, kulit sedikit mengkilap.',
        color: 'Brown',
        brand: 'Coach',
        lost_date: '2026-12-20',
        property_id: bali.id,
        lost_location: 'Lobby Lounge',
        contact_information: JSON.stringify({ email, phone: '+62 812 7777 8888' }),
        image: { name: 'wallet.jpg', mimeType: 'image/jpeg', buffer: fs.readFileSync(asset('wallet_lost.jpg')) },
      },
      timeout: 170_000,
    });
    expect(createResp.status()).toBe(201);
    const created = await createResp.json();
    const token: string = created.tracking_token;
    const reportCode: string = created.report_code;
    expect(token).toBeTruthy();

    const trackResp = await request.get(`/api/public/track/${token}`);
    expect(trackResp.ok()).toBeTruthy();
    const track = await trackResp.json();
    const cand = track.matches.find((m: { found_status: string; review_status: string }) => ['stored', 'matched'].includes(m.found_status) && m.review_status !== 'rejected');
    expect(cand, 'kandidat barang temuan tersedia').toBeTruthy();
    const claimResp = await request.post(`/api/public/track/${token}/claims`, {
      data: {
        found_item_id: cand.found_item_id,
        verification_details: 'Dompet coklat ini milik saya: ada kartu nama dan kartu transit di dalamnya, kulit sedikit mengkilap.',
      },
    });
    expect(claimResp.status()).toBe(201);

    // 2) Admin (global manager) menyetujui klaim lewat UI → Surat Tanda Kehilangan terbit
    await login(page, MANAGER);
    await page.goto('/admin/claims');
    const search = page.getByLabel('Cari klaim');
    await search.fill(reportCode);
    await search.press('Enter');
    const row = page.locator('table tbody tr').filter({ hasText: reportCode }).first();
    await expect(row).toBeVisible({ timeout: 25_000 });
    await row.getByRole('button', { name: 'Verify' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('heading', { name: 'Claim verification' })).toBeVisible();
    await dialog.getByText('Approve claim').click();
    await expect(dialog.getByText(/Surat Tanda Kehilangan/)).toBeVisible();
    await dialog.getByRole('button', { name: 'Confirm approval' }).click();

    const banner = page.getByText(/disetujui · Surat Tanda Kehilangan STK-\d{4}-[A-Z0-9]{6}/).first();
    await expect(banner).toBeVisible({ timeout: 30_000 });
    const stk = (await banner.innerText()).match(/STK-\d{4}-[A-Z0-9]{6}/)![0];

    // Pencarian berdasarkan kode STK (dipakai resepsionis saat tamu menunjukkan surat)
    await search.fill(stk);
    await search.press('Enter');
    const stkRow = page.locator('table tbody tr').filter({ hasText: stk }).first();
    await expect(stkRow).toBeVisible({ timeout: 25_000 });
    await expect(stkRow).toContainText(reportCode);
    await stkRow.getByRole('button', { name: 'View' }).click();
    const viewDialog = page.getByRole('dialog');
    await expect(viewDialog.getByText(stk)).toBeVisible();
    await expect(viewDialog.getByRole('button', { name: 'Kirim surat ke email' })).toBeVisible();
    await viewDialog.getByRole('button', { name: 'Close' }).click();
    expectNoErrors(errs);

    // 3) Halaman pelacakan publik: kartu Surat Tanda Kehilangan + salin kode + cetak surat
    const guestCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] });
    const guest = await guestCtx.newPage();
    const guestErrs = trackErrors(guest);
    await guest.goto(`/track/${token}`);
    const cert = guest.locator('section[aria-label="Surat Tanda Kehilangan"]');
    await expect(cert).toBeVisible({ timeout: 25_000 });
    await expect(cert).toContainText(stk);
    await expect(cert).toContainText(reportCode);
    await expect(cert).toContainText('Tanda pengambilan barang Anda');
    await expect(cert).toContainText('Ready for Collection');
    await expect(cert.getByRole('button', { name: /Cetak \/ Simpan PDF/ })).toBeVisible();

    await cert.getByRole('button', { name: 'Salin kode' }).click();
    await expect(cert.getByRole('button', { name: 'Kode tersalin' })).toBeVisible();
    expect(await guest.evaluate(() => navigator.clipboard.readText())).toBe(stk);

    const [popup] = await Promise.all([
      guestCtx.waitForEvent('page', { timeout: 15_000 }),
      cert.getByRole('button', { name: /Cetak \/ Simpan PDF/ }).click(),
    ]);
    await popup.waitForLoadState('domcontentloaded');
    await expect(popup.locator('body')).toContainText('Surat Tanda Kehilangan Barang');
    await expect(popup.locator('body')).toContainText(stk);
    await expect(popup.locator('body')).toContainText(reportCode);
    await expect(popup.locator('body')).toContainText('Cara mengambil barang');
    await popup.close();

    expect(await guest.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)).toBe(false);
    expectNoErrors(guestErrs);
    await guestCtx.close();
  });
});
