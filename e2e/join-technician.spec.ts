import { test, expect } from '@playwright/test';
import { fieldByLabel } from './helpers';

test('the public technician sign-up form submits', async ({ page }) => {
  const email = `applicant-${Date.now()}@e2e.test`;
  await page.goto('/join/technician');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('technician registry');

  await fieldByLabel(page, 'Full name').fill('Farai Applicant');
  await fieldByLabel(page, 'National ID').fill('63-123456A63');
  await fieldByLabel(page, 'Email').fill(email);
  await fieldByLabel(page, 'Mobile').fill('+263771234567');
  await fieldByLabel(page, 'Password').fill('Applicant-Passw0rd!');
  await fieldByLabel(page, 'Confirm password').fill('Applicant-Passw0rd!');
  await fieldByLabel(page, 'RAC Sub-sector').selectOption({ index: 1 });
  await fieldByLabel(page, 'Province').selectOption({ index: 1 });
  await fieldByLabel(page, 'District').selectOption({ index: 1 });
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: /Submit registration/ }).click();

  await expect(page.getByRole('heading', { name: 'Check your email to finish' })).toBeVisible();
});
