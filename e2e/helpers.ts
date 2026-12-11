import { expect, type Page } from '@playwright/test';
import { PASSWORD } from './users';

/** Signs in through the API so the browser context carries the session cookie. */
export async function loginViaApi(page: Page, email: string, password = PASSWORD) {
  const res = await page.request.post('/api/auth/login', { data: { email, password } });
  expect(res.ok(), `login for ${email} should succeed`).toBeTruthy();
}

/** Signs in through the login form, as a person would. */
export async function loginViaForm(page: Page, email: string, password = PASSWORD) {
  await page.goto('/login');
  await page.getByLabel(/work email/i).fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: /^sign in as a technician/i }).click();
}

/** Field wrapper used by the sign-up forms: a label followed by its control (labels are not linked by id). */
export function fieldByLabel(page: Page, label: string) {
  return page.locator(
    `xpath=//label[starts-with(normalize-space(.), "${label}")]/following-sibling::*[self::input or self::select or self::textarea][1]`,
  );
}
