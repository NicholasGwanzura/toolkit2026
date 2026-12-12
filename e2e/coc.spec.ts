import { test, expect } from '@playwright/test';
import { loginViaApi } from './helpers';
import { USERS } from './users';

test('a technician requests a COC, an admin approves it, and it verifies publicly', async ({ page, context }) => {
  // 1. The technician submits the request from the seeded, fully checked installation.
  await loginViaApi(page, USERS.technician.email);
  await page.goto('/jobs/request-coc');
  await page.getByLabel('Saved installation').selectOption({ label: 'Mbare Cold Storage · 12 Fife Avenue, Harare' });
  await page.getByPlaceholder('Unit Serial Number').fill('SN-E2E-0001');
  await page.getByLabel(/I certify that this installation complies/).check();
  await page.getByRole('button', { name: 'Submit for Verification' }).click();
  await expect(page.getByRole('heading', { name: 'Request Submitted!' })).toBeVisible();

  // 2. The org admin approves it.
  await context.clearCookies();
  await loginViaApi(page, USERS.orgAdmin.email);
  await page.goto('/admin/coc-requests');
  const pending = page.locator('div.px-5.py-4').filter({ hasText: 'Mbare Cold Storage' });
  await expect(pending).toHaveCount(1);
  await pending.getByRole('button', { name: 'Review File' }).click();
  await pending.getByRole('button', { name: 'Approve', exact: true }).click();
  await page.getByRole('button', { name: 'Approve and Issue' }).click();
  await expect(page.getByRole('heading', { name: /Pending Review \(0\)/ })).toBeVisible();

  // 3. The technician sees the approved certificate, can download its PDF, and it verifies publicly.
  await context.clearCookies();
  await loginViaApi(page, USERS.technician.email);
  await page.goto('/jobs/request-coc');
  const row = page.locator('div.px-5.py-4').filter({ hasText: 'Mbare Cold Storage' });
  await expect(row.getByText('approved', { exact: true })).toBeVisible();
  const downloadPromise = page.waitForEvent('download');
  await row.getByRole('button', { name: 'PDF' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^COC-[0-9A-F]+\.pdf$/);

  const mine = await (await page.request.get('/api/coc-requests')).json() as Array<{ certificateNumber: string; verificationToken: string; status: string }>;
  const issued = mine.find((r) => r.status === 'approved');
  expect(issued?.verificationToken).toBeTruthy();

  await context.clearCookies();
  await page.goto('/verify-coc');
  await page.getByPlaceholder(/Certificate number/).fill(issued!.certificateNumber);
  await page.getByLabel('Verification token').fill(issued!.verificationToken);
  await page.getByRole('button', { name: 'Verify', exact: true }).click();
  await expect(page.getByText(issued!.certificateNumber)).toBeVisible();
  await expect(page.getByText(USERS.technician.name)).toBeVisible();
});
