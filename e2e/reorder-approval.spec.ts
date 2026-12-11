import { test, expect } from '@playwright/test';
import { loginViaApi } from './helpers';
import { REORDER, USERS } from './users';

test('HEVACRAZ and NOU approve a reorder in separate stages', async ({ page, context }) => {
  // Stage 1: the org admin (HEVACRAZ) approves and sees no NOU action.
  await loginViaApi(page, USERS.orgAdmin.email);
  await page.goto('/suppliers/approvals');
  await expect(page.getByRole('heading', { name: 'Gas Reorder Approvals' })).toBeVisible();
  await page.getByRole('button', { name: 'Approve and send to NOU' }).click();
  await page.getByRole('button', { name: 'Approve and send', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('sent it to NOU');

  const nouSection = page.locator('div.rounded-lg').filter({ has: page.getByRole('heading', { name: 'Pending NOU review' }) }).last();
  await expect(nouSection.getByText(REORDER.vendorName)).toBeVisible();
  await expect(nouSection.getByRole('button')).toHaveCount(0);

  // Stage 2: the NOU officer gives the final approval.
  await context.clearCookies();
  await loginViaApi(page, USERS.nouOfficer.email);
  await page.goto('/suppliers/approvals');
  await expect(page.getByRole('button', { name: 'Approve and send to NOU' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Approve', exact: true }).click();
  await page.getByRole('button', { name: 'Give final approval' }).click();
  await expect(page.getByRole('status')).toContainText('final approval');
  await expect(page.getByText('Approved', { exact: true })).toBeVisible();
});
