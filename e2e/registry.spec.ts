import { test, expect, type Page } from '@playwright/test';
import { TECHNICIANS } from './users';

async function search(page: Page, mode: 'By Registration' | 'By Name', query: string) {
  await page.goto('/verify-technician');
  await page.getByRole('button', { name: mode }).click();
  await page.getByPlaceholder(/enter (registration number|technician name)/i).fill(query);
  await page.getByRole('button', { name: 'Search', exact: true }).click();
}

test.describe('public verification portal', () => {
  test('finds a technician by registration number', async ({ page }) => {
    const target = TECHNICIANS[1];
    await search(page, 'By Registration', target.registrationNumber);
    await expect(page.getByRole('heading', { name: target.name })).toBeVisible();
  });

  test('finds a technician by name', async ({ page }) => {
    const target = TECHNICIANS[2];
    await search(page, 'By Name', target.name);
    await expect(page.getByRole('heading', { name: target.name })).toBeVisible();
  });

  test('a wildcard search does not list the registry', async ({ page }) => {
    await search(page, 'By Name', '%%');
    await expect(page.getByRole('heading', { name: 'No Match Found' })).toBeVisible();
    for (const t of TECHNICIANS) await expect(page.getByText(t.name)).toHaveCount(0);

    // The API itself returns no rows for the wildcard either.
    const res = await page.request.get('/api/public/technicians?q=%25%25');
    expect(res.ok()).toBeTruthy();
    expect(await res.json()).toEqual([]);
  });
});
