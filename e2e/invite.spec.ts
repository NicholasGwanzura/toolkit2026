import { test, expect } from '@playwright/test';
import { loginViaApi, loginViaForm } from './helpers';
import { USERS } from './users';

test('an admin invites a user, who sets a password and signs in', async ({ page, context }) => {
  const email = `invitee-${Date.now()}@e2e.test`;
  const password = 'Invited-Passw0rd!';

  await loginViaApi(page, USERS.orgAdmin.email);
  await page.goto('/admin/invites');
  await page.getByPlaceholder('name@example.com').filter({ visible: true }).fill(email);
  await page.getByLabel('Role', { exact: true }).selectOption('lecturer');
  await page.getByRole('button', { name: 'Create Invite' }).click();

  // With no email provider configured, the page shows the link to share by hand.
  await expect(page.getByText(/Email could not be sent/)).toBeVisible();
  const shown = (await page.locator('code').filter({ hasText: 'accept-invite?token=' }).textContent()) ?? '';
  const token = new URL(shown.trim()).searchParams.get('token');
  expect(token).toBeTruthy();

  // The invitee opens the link in a fresh browser session.
  await context.clearCookies();
  await page.goto(`/accept-invite?token=${token}`);
  await expect(page.getByText(email)).toBeVisible();
  await page.locator('input[type="text"]').fill('Invited Lecturer');
  const passwords = page.locator('input[type="password"]');
  await passwords.nth(0).fill(password);
  await passwords.nth(1).fill(password);
  await page.getByRole('button', { name: 'Create Account' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);

  // And can sign in again from scratch.
  await context.clearCookies();
  await loginViaForm(page, email, password);
  await expect(page).toHaveURL(/\/dashboard$/);
});
