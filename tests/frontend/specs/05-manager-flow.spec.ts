import { test, expect } from '@playwright/test';
import * as fs from 'node:fs';
import { MANAGER, login, expectNoErrors, shot, trackErrors } from './helpers';

test.describe.serial('Global Manager flow', () => {
  test('global dashboard shows cross-property statistics from database', async ({ page }) => {
    const errs = trackErrors(page);
    await login(page, MANAGER);
    await expect(page).toHaveURL(/\/gm$/);
    await expect(page.getByRole('heading', { name: 'Global operations' })).toBeVisible();
    await expect(page.getByText('Reports by country')).toBeVisible();
    await expect(page.getByText('Recent system activity')).toBeVisible();
    const statValue = page.locator('.card-base p.tabular-nums').first();
    await expect(statValue).toBeVisible();
    const num = Number((await statValue.innerText()).replace(/,/g, ''));
    expect(num).toBeGreaterThan(0);
    await shot(page, '22-global-dashboard');
    expectNoErrors(errs);
  });

  test('reports & analytics page renders charts, applies filters, and exports CSV', async ({ page }) => {
    const errs = trackErrors(page);
    await login(page, MANAGER);
    await page.getByRole('link', { name: 'Reports & Analytics' }).click();
    await expect(page).toHaveURL(/\/gm\/reports$/);
    await expect(page.getByRole('heading', { name: 'Reports & analytics' })).toBeVisible();
    await expect(page.getByText('Monthly reports')).toBeVisible();
    await expect(page.getByText('AI matching performance')).toBeVisible();
    await expect(page.locator('.recharts-responsive-container').first()).toBeVisible({ timeout: 25_000 });
    await expect(page.getByRole('table').getByText('Bali Nusa Dua Resort & Spa')).toBeVisible();
    await shot(page, '23-gm-analytics');

    // filter negara Indonesia
    await page.locator('#flt-country').selectOption('Indonesia');
    await page.getByRole('button', { name: 'Apply filters' }).click();
    await expect(page.getByText(/Menghitung analytics/)).toBeHidden({ timeout: 25_000 }).catch(() => undefined);
    await expect(page.getByRole('table').getByText('Bali Nusa Dua Resort & Spa')).toBeVisible({ timeout: 25_000 });
    await expect(page.getByRole('table').getByText('Tokyo Ginza Hotel')).toHaveCount(0);
    await shot(page, '24-gm-analytics-filtered');

    // export CSV
    const [download] = await Promise.all([
      page.waitForEvent('download', { timeout: 20_000 }),
      page.getByRole('button', { name: 'Export CSV' }).click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/^marriott-lost-found-report-\d{4}-\d{2}-\d{2}\.csv$/);
    const filePath = await download.path();
    const csv = fs.readFileSync(filePath, 'utf8');
    expect(csv.split('\n')[0]).toContain('property_name,country,city,lost_reports');
    expect(csv).toContain('Bali Nusa Dua Resort & Spa');
    expect(csv).not.toContain('Tokyo Ginza Hotel');

    // reset filter
    await page.getByRole('button', { name: 'Reset' }).click();
    await expect(page.getByRole('table').getByText('Tokyo Ginza Hotel')).toBeVisible({ timeout: 25_000 });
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

  test('global manager can manage role assignments and view audit logs', async ({ page }) => {
    const errs = trackErrors(page);
    await login(page, MANAGER);
    await page.getByRole('link', { name: 'Users & Roles' }).click();
    await expect(page).toHaveURL(/\/gm\/users$/);
    await page.getByLabel('Filter role').selectOption('admin');
    await expect(page.getByRole('cell', { name: 'admin.bali@marriott-demo.test' })).toBeVisible({ timeout: 20_000 });
    // buka modal kelola user lalu tutup tanpa perubahan
    await page.getByRole('row', { name: /admin\.bali@marriott-demo\.test/ }).getByRole('button', { name: 'Manage' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('heading', { name: 'Manage user' })).toBeVisible();
    await expect(dialog.locator('#u-role')).toHaveValue('admin');
    await shot(page, '27-user-management-modal');
    await dialog.getByRole('button', { name: 'Cancel' }).click();

    await page.getByRole('link', { name: 'Audit Logs' }).click();
    await expect(page).toHaveURL(/\/gm\/audit$/);
    await expect(page.getByRole('heading', { name: 'Audit logs' })).toBeVisible();
    await page.getByLabel('Cari audit log').fill('review_claim');
    await page.getByLabel('Cari audit log').press('Enter');
    await expect(page.getByText('review_claim').first()).toBeVisible({ timeout: 20_000 });
    await page.getByLabel('Cari audit log').fill('create_lost_report');
    await page.getByLabel('Cari audit log').press('Enter');
    await expect(page.getByText('create_lost_report').first()).toBeVisible({ timeout: 20_000 });
    await shot(page, '28-audit-logs');
    expectNoErrors(errs);
  });
});
