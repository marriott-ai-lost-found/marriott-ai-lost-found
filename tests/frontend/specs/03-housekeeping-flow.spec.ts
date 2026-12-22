import { test, expect } from '@playwright/test';
import { HK_BALI, asset, login, expectNoErrors, shot, trackErrors } from './helpers';

const uniqueSuffix = Date.now().toString().slice(-6);
const itemName = `Test travel adapter hitam ${uniqueSuffix}`;

test.describe.serial('Housekeeping flow', () => {
  test('housekeeping lands directly on found items for their property', async ({ page }) => {
    const errs = trackErrors(page);
    await login(page, HK_BALI);
    await expect(page).toHaveURL(/\/hk\/found$/);
    await expect(page.getByRole('heading', { name: 'Found items' })).toBeVisible();
    await expect(page.getByText(/Bali Nusa Dua Resort & Spa/).first()).toBeVisible();
    await shot(page, '09-housekeeping-found-items');
    expectNoErrors(errs);
  });

  test('housekeeping records a found item with photo, then updates storage location & status', async ({ page }) => {
    const errs = trackErrors(page);
    await login(page, HK_BALI);
    await page.getByRole('link', { name: 'Record Found Item' }).click();
    await expect(page).toHaveURL(/\/hk\/found(\?new=1)?$/);
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Record a found item' })).toBeVisible();

    // submit kosong -> validasi muncul
    await dialog.getByRole('button', { name: 'Save found item' }).click();
    await expect(dialog.getByText('Nama barang minimal 2 karakter')).toBeVisible();
    await expect(dialog.getByText('Foto barang temuan wajib diunggah').first()).toBeVisible();

    await dialog.locator('#fi-name').fill(itemName);
    await dialog.locator('#fi-category').selectOption('Electronics');
    await dialog.locator('#fi-date').fill(new Date().toISOString().slice(0, 10));
    await dialog.locator('#fi-color').fill('Black');
    await dialog.locator('#fi-brand').fill('Anker');
    await dialog.locator('#fi-found').fill('Room 1204');
    await dialog.locator('#fi-storage').fill('Lost & Found Room B-01');
    // Regresi fokus: mengetik satu kalimat penuh harus masuk tanpa kehilangan fokus per kata.
    const descriptionText = 'Black universal travel adapter with two USB-C ports, small scratch on the side, stored with a short cable.';
    await dialog.locator('#fi-desc').click();
    await dialog.locator('#fi-desc').pressSequentially(descriptionText, { delay: 3 });
    await expect(dialog.locator('#fi-desc')).toHaveValue(descriptionText);
    await dialog.locator('input[type=file]').setInputFiles(asset('laptop_found.jpg'));
    await expect(dialog.getByAltText('Pratinjau gambar')).toBeVisible();
    await shot(page, '10-found-item-modal');
    await dialog.getByRole('button', { name: 'Save found item' }).click();
    await expect(page.getByText('Barang temuan berhasil dicatat.')).toBeVisible({ timeout: 30_000 });
    await expect(dialog).toBeHidden();

    // cari item yang baru dibuat
    await page.getByLabel('Cari barang temuan').fill(itemName);
    await page.getByLabel('Cari barang temuan').press('Enter');
    const row = page.getByRole('row', { name: new RegExp(itemName) });
    await expect(row).toBeVisible({ timeout: 20_000 });
    await expect(row.getByText('FND-', { exact: false })).toBeVisible();

    // update storage location
    await row.getByRole('button', { name: 'Update' }).click();
    const editDialog = page.getByRole('dialog');
    await expect(editDialog.getByRole('heading', { name: 'Update found item' })).toBeVisible();
    await editDialog.locator('#edit-storage').fill('Lost & Found Room B-02');
    await shot(page, '11-found-item-update');
    await editDialog.getByRole('button', { name: 'Save changes' }).click();
    await expect(page.getByText('Data barang temuan diperbarui.')).toBeVisible({ timeout: 20_000 });
    await expect(row.getByText('Lost & Found Room B-02')).toBeVisible({ timeout: 20_000 });

    // view detail
    await row.getByRole('button', { name: 'View' }).click();
    await expect(page.getByRole('dialog').getByText('Black universal travel adapter')).toBeVisible();
    await shot(page, '12-found-item-detail');
    await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click();

    // housekeeping tidak boleh mengakses halaman admin
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/hk\/found$/);
    expectNoErrors(errs);
  });
});
