import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import { loginViaApi } from './helpers';
import { USERS } from './users';

test('an admin approves one compliance request and rejects another with a reason', async ({ page }) => {
  await loginViaApi(page, USERS.orgAdmin.email);
  await page.goto('/admin/supplier-compliance');
  await expect(page.getByRole('heading', { name: 'Supplier Compliance Certificates' })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Pending (2)' })).toBeVisible();

  // Approve the first request.
  await openFirstRequest(page);
  await page.getByRole('button', { name: 'Approve', exact: true }).click();
  await page.getByRole('button', { name: 'Approve', exact: true }).click();
  await expect(page.getByRole('tab', { name: 'Pending (1)' })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Approved (1)' })).toBeVisible();

  // Rejecting needs a reason.
  await openFirstRequest(page);
  await page.getByRole('button', { name: 'Reject', exact: true }).click();
  await page.getByRole('button', { name: 'Confirm Rejection' }).click();
  await expect(page.getByText('A reason is required.')).toBeVisible();
  await page.getByLabel('Reason for Rejection').fill('The month covered does not match the ledger.');
  await page.getByRole('button', { name: 'Confirm Rejection' }).click();
  await expect(page.getByRole('tab', { name: 'Rejected (1)' })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Pending (0)' })).toBeVisible();
});

test('a vendor cannot open the admin review page', async ({ page }) => {
  await loginViaApi(page, USERS.vendor.email);
  await page.goto('/admin/supplier-compliance');
  await expect(page.getByRole('heading', { name: 'Supplier Compliance Certificates' })).toHaveCount(0);
});

/** The page may not have hydrated yet, so retry the click until the detail dialog opens. */
async function openFirstRequest(page: Page) {
  await expect(async () => {
    await page.getByRole('table').getByRole('button', { name: /^Review/ }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible({ timeout: 2000 });
  }).toPass();
}
