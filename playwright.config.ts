import { defineConfig, devices } from '@playwright/test';

const PORT = 3100;
export const E2E_DATABASE_URL = process.env.DATABASE_URL ?? 'postgres://postgres@localhost:5544/coolpro_e2e';

// The app runs from a production build against a real Postgres; no email, R2 or Gemini keys are set,
// so every flow must work with those services absent.
const serverEnv = {
  DATABASE_URL: E2E_DATABASE_URL,
  SESSION_SECRET: 'e2e-session-secret-for-playwright-only-0123456789',
  WHATGAS_AUTO_SYNC: 'off',
  NEXT_PUBLIC_SITE_URL: `http://localhost:${PORT}`,
  NEXT_TELEMETRY_DISABLED: '1',
};

export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.spec.ts',
  globalSetup: './e2e/global-setup.ts',
  // The specs share one seeded database and some of them change it, so run them one at a time.
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : [['list']],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `npm run build && npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}/api/health`,
    timeout: 600_000,
    reuseExistingServer: !process.env.CI,
    env: serverEnv,
    stdout: 'ignore',
    stderr: 'pipe',
  },
});
