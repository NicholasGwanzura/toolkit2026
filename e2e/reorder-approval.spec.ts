import { test, expect } from '@playwright/test';
import { loginViaApi } from './helpers';
import { REORDER, USERS } from './users';

test('HEVACRAZ and NOU approve a reorder in separate stages', async ({ page, context }) => {
  // Stage 1: the org admin (HEVACRAZ) approves and sees no NOU action.
  await loginViaApi(page, USERS.orgAdmin.email);
  await page.goto('/suppliers/approvals');
  await expect(page.getByRole('heading', { name: 'Reorder Approvals' })).toBeVisible();
  await page.getByRole('button', { name: /^Review .* request$/ }).first().click();
  await page.getByRole('button', { name: 'Approve and Send to NOU' }).click();
  await page.getByRole('button', { name: 'Approve and Send', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('sent it to NOU');

  const nouSection = page.getByRole('region', { name: 'Pending NOU Review' });
  await expect(nouSection.getByText(REORDER.vendorName)).toBeVisible();
  await expect(nouSection.getByRole('button', { name: /Approve|Reject/ })).toHaveCount(0);

  // Stage 2: the NOU officer gives the final approval.
  await context.clearCookies();
  await loginViaApi(page, USERS.nouOfficer.email);
  await page.goto('/suppliers/approvals');
  await expect(page.getByRole('button', { name: 'Approve and Send to NOU' })).toHaveCount(0);
  await page.getByRole('button', { name: /^Review .* request$/ }).first().click();
  await page.getByRole('button', { name: 'Approve', exact: true }).click();
  await page.getByRole('button', { name: 'Give Final Approval' }).click();
  await expect(page.getByRole('status')).toContainText('final approval');
  await expect(page.getByText('Approved', { exact: true })).toBeVisible();
});
