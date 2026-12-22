import { test, expect } from '@playwright/test';
import { MANAGER, login, expectNoErrors, shot, trackErrors } from './helpers';

test.describe.serial('Global Manager flow (MVP: properties & assignments)', () => {
  test('global manager lands directly on property management with data from database', async ({ page }) => {
    const errs = trackErrors(page);
    await login(page, MANAGER);
    await expect(page).toHaveURL(/\/gm\/properties$/);
    await expect(page.getByRole('heading', { name: 'Property management' })).toBeVisible();
    await expect(page.getByRole('cell', { name: /Bali Nusa Dua Resort & Spa/ })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('cell', { name: /Tokyo Ginza Hotel/ })).toBeVisible();
    await shot(page, '22-gm-properties');
    expectNoErrors(errs);
  });

  test('global manager can create, edit and delete a property', async ({ page }) => {
    const errs = trackErrors(page);
    await login(page, MANAGER);
    await page.getByRole('link', { name: 'Properties', exact: true }).click();
    await expect(page).toHaveURL(/\/gm\/properties$/);
    const code = `TST${Date.now().toString().slice(-5)}`;
    await page.getByRole('button', { name: 'Add property' }).first().click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: 'Create property' }).click();
    await expect(dialog.getByText('Nama properti minimal 3 karakter')).toBeVisible();
    await dialog.locator('#p-name').fill('Test Property Demo');
    await dialog.locator('#p-code').fill(code);
    await dialog.locator('#p-country').fill('Indonesia');
    await dialog.locator('#p-city').fill('Denpasar');
    await dialog.locator('#p-tz').fill('Asia/Makassar');
    await dialog.locator('#p-address').fill('Jl. Test No. 1');
    await shot(page, '25-property-modal');
    await dialog.getByRole('button', { name: 'Create property' }).click();
    await expect(page.getByText('Properti baru berhasil ditambahkan.')).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('cell', { name: code, exact: true })).toBeVisible({ timeout: 20_000 });

    // edit
    const row = page.getByRole('row', { name: new RegExp(code) });
    await row.getByRole('button', { name: 'Edit' }).click();
    await page.getByRole('dialog').locator('#p-name').fill('Test Property Demo Updated');
    await page.getByRole('dialog').getByRole('button', { name: 'Save changes' }).click();
    await expect(page.getByText('Informasi properti diperbarui.')).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('cell', { name: 'Test Property Demo Updated' })).toBeVisible();

    // delete
    await row.getByRole('button', { name: 'Delete' }).click();
    const confirm = page.getByRole('dialog');
    await expect(confirm.getByRole('heading', { name: 'Delete property?' })).toBeVisible();
    await confirm.getByRole('button', { name: 'Delete property' }).click();
    await expect(page.getByText('Properti dihapus.')).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('cell', { name: code, exact: true })).toHaveCount(0);
    await shot(page, '26-properties-list');
    expectNoErrors(errs);
  });

  test('global manager can review role assignments', async ({ page }) => {
    const errs = trackErrors(page);
    await login(page, MANAGER);
    await page.getByRole('link', { name: 'Users & Roles' }).click();
    await expect(page).toHaveURL(/\/gm\/users$/);
    await expect(page.getByRole('heading', { name: 'Users & role assignments' })).toBeVisible();
    await page.getByLabel('Filter role').selectOption('admin');
    await expect(page.getByRole('cell', { name: 'admin.bali@marriott-demo.test' })).toBeVisible({ timeout: 20_000 });
    await page.getByRole('row', { name: /admin\.bali@marriott-demo\.test/ }).getByRole('button', { name: 'Manage' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('heading', { name: 'Manage user' })).toBeVisible();
    await expect(dialog.locator('#u-role')).toHaveValue('admin');
    await shot(page, '27-user-management-modal');
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    expectNoErrors(errs);
  });
});
