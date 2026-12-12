import { test, expect, type Page } from '@playwright/test';
import { loginViaApi } from './helpers';
import { CERTIFICATE, TECHNICIANS, USERS } from './users';

async function search(page: Page, mode: 'Registration' | 'Name', query: string) {
  await page.goto('/verify-technician');
  await page.getByRole('button', { name: mode, exact: true }).click();
  await page.getByPlaceholder(/enter (registration number|technician name)/i).fill(query);
  await page.getByRole('button', { name: 'Check', exact: true }).click();
}

test.describe('public verification portal', () => {
  test('finds a technician by registration number', async ({ page }) => {
    const target = TECHNICIANS[1];
    await search(page, 'Registration', target.registrationNumber);
    await expect(page.getByRole('heading', { name: target.name })).toBeVisible();
  });

  test('finds a technician by name', async ({ page }) => {
    const target = TECHNICIANS[2];
    await search(page, 'Name', target.name);
    await expect(page.getByRole('heading', { name: target.name })).toBeVisible();
  });

  test('a wildcard search does not list the registry', async ({ page }) => {
    await search(page, 'Name', '%%%');
    await expect(page.getByText('NOT FOUND', { exact: true })).toBeVisible();
    for (const t of TECHNICIANS) await expect(page.getByText(t.name)).toHaveCount(0);

    // The API itself returns no rows for the wildcard either.
    const res = await page.request.get('/api/public/technicians?mode=name&q=%25%25%25');
    expect(res.ok()).toBeTruthy();
    expect(await res.json()).toEqual([]);
  });

  test('public results carry only the minimal fields', async ({ page }) => {
    const res = await page.request.get(`/api/public/technicians?q=${encodeURIComponent(TECHNICIANS[0].registrationNumber.toLowerCase())}`);
    const [row] = await res.json() as Array<Record<string, unknown>>;
    expect(Object.keys(row).sort()).toEqual(['expiryDate', 'id', 'licenceClasses', 'name', 'province', 'registrationNumber', 'status']);
    // Name search needs three characters and returns at most five people.
    expect((await page.request.get('/api/public/technicians?mode=name&q=te')).status()).toBe(400);
  });

  test('an unknown registration number is neutral "not found" with a switch to name search', async ({ page }) => {
    await search(page, 'Registration', 'ZIM/TECH/0000/999');
    await expect(page.getByText('NOT FOUND', { exact: true })).toBeVisible();
    await expect(page.getByText('Check the number, or this person may not be registered.')).toBeVisible();
    await page.getByRole('button', { name: 'Search by Name Instead' }).click();
    await expect(page.getByLabel('Technician Name')).toBeVisible();
  });

  test('a certificate link verifies automatically, and shows REVOKED after an admin revokes it', async ({ page, context }) => {
    const link = `/verify-technician?mode=certificate&q=${CERTIFICATE.number}&token=${CERTIFICATE.token}`;
    await page.goto(link);
    await expect(page.getByText('VALID', { exact: true })).toBeVisible();
    await expect(page.getByLabel('Verification Token')).toHaveCount(0);

    await loginViaApi(page, USERS.orgAdmin.email);
    const list = await (await page.request.get('/api/certificate-requests')).json() as Array<{ id: string; certificateNumber?: string }>;
    const id = list.find((c) => c.certificateNumber === CERTIFICATE.number)!.id;
    expect((await page.request.post(`/api/certificate-requests/${id}/revoke`, { data: { reason: '' } })).status()).toBe(400);
    const revoked = await page.request.post(`/api/certificate-requests/${id}/revoke`, { data: { reason: 'Issued in error' } });
    expect(revoked.ok()).toBeTruthy();
    // Idempotent: the first reason is kept.
    const again = await (await page.request.post(`/api/certificate-requests/${id}/revoke`, { data: { reason: 'Other' } })).json() as { revokedReason: string };
    expect(again.revokedReason).toBe('Issued in error');

    await context.clearCookies();
    await page.goto(link);
    await expect(page.getByText('REVOKED', { exact: true })).toBeVisible();
    await expect(page.getByText('Issued in error').first()).toBeVisible();
  });
});
