import { test, expect } from '@playwright/test';
import { loginViaForm } from './helpers';
import { PASSWORD, USERS } from './users';

test.describe('sign in', () => {
  test('a technician lands on the dashboard', async ({ page }) => {
    await loginViaForm(page, USERS.technician.email);
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });

  test('an org admin lands on the dashboard and can open the admin area', async ({ page }) => {
    await loginViaForm(page, USERS.orgAdmin.email);
    await expect(page).toHaveURL(/\/dashboard$/);
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/admin$/);
  });

  test('an NOU officer is taken to the NOU dashboard', async ({ page }) => {
    await loginViaForm(page, USERS.nouOfficer.email);
    await expect(page).toHaveURL(/\/nou-dashboard$/);
    await expect(page.getByRole('heading', { name: 'NOU Dashboard' })).toBeVisible();
  });

  test('a trainer can sign in', async ({ page }) => {
    await loginViaForm(page, USERS.trainer.email);
    await expect(page).toHaveURL(/\/dashboard$/);
  });

  test('a wrong password shows an error and stays on the login page', async ({ page }) => {
    await loginViaForm(page, USERS.technician.email, `${PASSWORD}-wrong`);
    await expect(page.getByText('Invalid email or password')).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });
});

test.describe('route protection', () => {
  test('a protected page sends a signed-out visitor to the login page', async ({ page }) => {
    await page.goto('/admin/users');
    await expect(page).toHaveURL(/\/login\?next=%2Fadmin%2Fusers/);
  });

  test('a technician opening an admin page is redirected away', async ({ page }) => {
    await loginViaForm(page, USERS.technician.email);
    await expect(page).toHaveURL(/\/dashboard$/);
    await page.goto('/admin/invites');
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByRole('heading', { name: 'Invites' })).toHaveCount(0);
  });
});
