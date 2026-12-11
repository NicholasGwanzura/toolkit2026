/**
 * Screenshots every screen of the app into docs/screens/ and writes docs/screens/INDEX.md.
 *
 *   cp .env.screens.example .env.screens     # fill in fake names, emails and a password
 *   npx tsx --env-file=.env.screens capture_screens.ts
 *
 * Needs a local, disposable Postgres at SCREENS_DATABASE_URL (it is wiped and reseeded on every run).
 * Starts `next dev` on SCREENS_BASE_URL unless a server is already listening there; if you start it
 * yourself, point it at the same database.
 */
import { execFileSync, spawn, type ChildProcess } from 'node:child_process';
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { chromium, type Browser, type BrowserContext, type Locator, type Page, type Request } from '@playwright/test';
import { accounts, env, seed, type AccountKey } from './capture_screens.seed';

const OUT = 'docs/screens';
const BASE = env('SCREENS_BASE_URL');
const PASSWORD = env('SCREENS_PASSWORD');
const WHO = accounts();
const DESKTOP = { width: 1440, height: 900 };

type Seeded = Awaited<ReturnType<typeof seed>>;
const index: { file: string; screen: string; role: string; path: string; viewport: string }[] = [];
const failures: { screen: string; reason: string }[] = [];
let counter = 0;

// ---------------------------------------------------------------- helpers

/** Replaces any real-looking email, phone number or street address before a screenshot is taken. */
async function scrub(page: Page) {
  // Passed as a string so the TypeScript loader cannot inject helpers that do not exist in the browser.
  await page.evaluate(`(() => {
    const email = /[A-Za-z0-9._%+-]+@(?!example\\.|e2e\\.)[A-Za-z0-9-]+(\\.[A-Za-z]{2,})+/g;
    const phone = /(\\+263|\\(263\\))(?![ ]?70[ ]?000)[ ]?\\d[\\d \\/]{5,16}\\d/g;
    const street = /661 Lorraine Drive, Bluff Hill|12th Floor, Kaguvi Building, Central Avenue|Private Bag 7753 Causeway/g;
    const clean = (t) => t.replace(email, 'contact@example.test').replace(phone, '+263 70 000 0000').replace(street, '1 Example Road');
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const next = clean(n.nodeValue || '');
      if (next !== n.nodeValue) n.nodeValue = next;
    }
    for (const el of document.querySelectorAll('input, textarea')) {
      if (el.type !== 'file' && el.value) { const next = clean(el.value); if (next !== el.value) el.value = next; }
      if (el.placeholder) el.placeholder = clean(el.placeholder);
    }
  })()`);
}

/** API calls still in flight, per browser context. */
const pending = new WeakMap<BrowserContext, Set<Request>>();

async function settle(page: Page) {
  await page.waitForLoadState('networkidle', { timeout: 8_000 }).catch(() => {});
  // The first save on each API route is slow while the dev server compiles it, so wait for the reply.
  await page.waitForTimeout(300);
  for (let i = 0; i < 200 && pending.get(page.context())?.size; i++) await page.waitForTimeout(300);
  // Wait for spinners and skeletons to clear.
  await page.waitForFunction(() => !document.querySelector('.animate-spin, .animate-pulse'), undefined, { timeout: 8_000 }).catch(() => {});
  await page.waitForTimeout(400);
}

async function shot(page: Page, slug: string, screen: string, role: string, opts: { fullPage?: boolean } = {}) {
  await settle(page);
  const fullPage = opts.fullPage ?? true;
  if (fullPage) {
    // Scroll once so lazy images and reveal-on-scroll sections are drawn.
    await page.evaluate(`(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 500) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 40)); }
      window.scrollTo(0, 0);
    })()`);
    await page.waitForTimeout(500);
  }
  const body = await page.locator('body').innerText();
  if (/Application error|Unhandled Runtime Error|Something went wrong|This page could not be found/i.test(body) && !slug.includes('not_found')) {
    throw new Error('page shows an error screen');
  }
  await scrub(page);
  const file = `${String(++counter).padStart(2, '0')}_${slug}.png`;
  await page.screenshot({
    path: `${OUT}/${file}`, fullPage, animations: 'disabled',
    style: 'nextjs-portal { display: none !important; }',
  });
  const url = new URL(page.url());
  const path = url.pathname + url.search.replace(/token=[^&]+/, 'token=…');
  const size = page.viewportSize()!;
  index.push({ file, screen, role, path, viewport: `${size.width}×${size.height}` });
  console.log(`  ✓ ${file}`);
}

/** One capture step. A failure is recorded and the run carries on. */
async function step(screen: string, fn: () => Promise<void>) {
  try {
    await fn();
  } catch (err) {
    const reason = (err instanceof Error ? err.message : String(err)).split('\n')[0];
    failures.push({ screen, reason });
    console.log(`  ✗ ${screen}: ${reason}`);
  }
}

/** Navigates, retrying when the dev server reloads the previous page over the top of this one. */
async function open(page: Page, path: string) {
  for (let attempt = 1; ; attempt++) {
    try {
      await page.goto('about:blank');
      await page.goto(path, { timeout: 120_000 });
      return;
    } catch (err) {
      if (attempt === 3 || !/interrupted|ERR_ABORTED/.test(String(err))) throw err;
      await page.waitForTimeout(1_000);
    }
  }
}

async function go(page: Page, path: string) {
  await open(page, path);
  await settle(page);
  const wanted = path.split('?')[0];
  const got = new URL(page.url()).pathname;
  if (got !== wanted) throw new Error(`redirected from ${wanted} to ${got}`);
}

/** Visits a page and screenshots it. `expectPath` allows for pages that redirect on purpose. */
async function visit(page: Page, path: string, slug: string, screen: string, role: string, expectPath?: string) {
  await step(`${screen} (${path})`, async () => {
    if (expectPath) {
      await open(page, path);
      await page.waitForURL((u) => u.pathname === expectPath);
    } else {
      await go(page, path);
    }
    await shot(page, slug, screen, role);
  });
}

const click = async (page: Page, name: string | RegExp) => {
  await page.getByRole('button', { name }).first().click({ timeout: 10_000 });
  await page.waitForTimeout(500);
};

let filled = 0;
/** Fills every visible, empty control inside `scope` with obviously fake data. */
async function fill(page: Page, scope: Locator = page.locator('main, body').first()) {
  // Two passes: some fields (district, employer) appear or unlock after an earlier choice.
  for (let pass = 0; pass < 2; pass++) {
    const controls = scope.locator('input, select, textarea');
    for (let i = 0; i < (await controls.count()); i++) {
      const el = controls.nth(i);
      if (!(await el.isVisible()) || !(await el.isEnabled())) continue;
      const meta = (await el.evaluate((node) => {
        const n = node as HTMLInputElement;
        const label = n.labels?.[0]?.innerText || n.closest('div')?.querySelector('label')?.innerText || n.getAttribute('aria-label') || '';
        return { tag: n.tagName, type: n.type, required: n.required, value: n.value, id: n.id, text: `${label} ${n.placeholder} ${n.name}`.toLowerCase() };
      }));
      if (meta.id === 'website' || ['file', 'range', 'hidden', 'search', 'submit', 'radio'].includes(meta.type)) continue;
      if (meta.type === 'checkbox') {
        if (meta.required) await el.check();
        continue;
      }
      if (meta.tag === 'SELECT') {
        if (!meta.value) {
          const value = await el.evaluate((node) => [...(node as HTMLSelectElement).options].find((o) => o.value && !o.disabled)?.value ?? '');
          if (value) await el.selectOption(value);
        }
        continue;
      }
      // Refrigerant autocomplete: type, then pick the suggestion.
      if ((await el.getAttribute('role')) === 'combobox') {
        if (!meta.value) {
          await el.fill('R-290');
          await page.locator('button[role="option"]').first().click({ timeout: 8_000 });
        }
        continue;
      }
      if (/search/.test(meta.text)) continue;
      if (meta.value && !(meta.type === 'number' && meta.value === '0')) continue;
      const t = meta.text;
      let value = 'Sample entry';
      if (meta.type === 'email') value = `sample${Date.now()}${++filled}@example.test`;
      else if (meta.type === 'tel') value = '+263 70 000 0999';
      else if (meta.type === 'password') value = PASSWORD;
      else if (meta.type === 'number') value = /year/.test(t) && /enrol/.test(t) ? '2026' : '5';
      else if (meta.type === 'date') value = new Date(Date.now() + (/next|due/.test(t) ? 90 : -1) * 86_400_000).toISOString().slice(0, 10);
      else if (meta.type === 'month') value = new Date().toISOString().slice(0, 7);
      else if (meta.tag === 'TEXTAREA') value = 'Sample details entered for a documentation screenshot.';
      else if (/national id/.test(t)) value = '00-9999999X00';
      else if (/registration number/.test(t)) value = 'ZIM/TECH/2026/900';
      else if (/company|trading|employer|organisation|provider/.test(t)) value = 'Example Cooling';
      else if (/first/.test(t)) value = 'Jordan';
      else if (/last/.test(t)) value = 'Sample';
      else if (/name|client|contact/.test(t)) value = 'Jordan Sample';
      else if (/location|address|site|city|region/.test(t)) value = '1 Test Road, Harare';
      else if (/invoice/.test(t)) value = 'INV-TEST-900';
      await el.fill(value);
    }
  }
  // Survey questions answered with a row of 1 to 5 buttons.
  for (const button of await scope.getByRole('button', { name: '3', exact: true }).all()) {
    const isRating = await button.evaluate((b) => [...(b.parentElement?.children ?? [])].map((c) => c.textContent?.trim()).join() === '1,2,3,4,5');
    if (isRating) await button.click();
  }
}

const submit = async (page: Page, name?: string | RegExp) => {
  const button = name ? page.getByRole('button', { name }).last() : page.locator('form button[type="submit"]').first();
  await button.click({ timeout: 10_000 });
  await settle(page);
  await page.waitForTimeout(800);
};

/** Waits for text that proves the expected state was reached, so a failed submit is not filed as success. */
const expectText = (page: Page, text: RegExp) => page.getByText(text).first().waitFor({ timeout: 15_000 });

async function context(browser: Browser, viewport: { width: number; height: number }, who?: AccountKey): Promise<BrowserContext> {
  const ctx = await browser.newContext({
    baseURL: BASE, viewport, reducedMotion: 'reduce', acceptDownloads: true,
  });
  ctx.setDefaultTimeout(20_000);
  const inFlight = new Set<Request>();
  pending.set(ctx, inFlight);
  ctx.on('request', (r) => { if (new URL(r.url()).pathname.startsWith('/api/')) inFlight.add(r); });
  ctx.on('requestfinished', (r) => inFlight.delete(r));
  ctx.on('requestfailed', (r) => inFlight.delete(r));
  // Turbopack can keep telling the page to "restart" a chunk, which reloads it in a loop. Drop those messages.
  await ctx.routeWebSocket(/_next\/(webpack-)?hmr/, (ws) => {
    ws.connectToServer().onMessage((m) => {
      if (typeof m === 'string' && m.includes('"type":"turbopack-message"')) return;
      ws.send(m);
    });
  });
  if (who) {
    const res = await ctx.request.post('/api/auth/login', { data: { email: WHO[who].email, password: PASSWORD }, timeout: 120_000 });
    if (!res.ok()) throw new Error(`login for ${who} failed: ${res.status()} ${await res.text()}`);
  }
  return ctx;
}

// ---------------------------------------------------------------- public

async function publicScreens(browser: Browser, data: Seeded) {
  const ctx = await context(browser, DESKTOP);
  const page = await ctx.newPage();
  const R = 'Public';

  await visit(page, '/', 'home', 'Home', R);
  for (const [path, slug, name] of [
    ['/about', 'about', 'About'], ['/faq', 'faq', 'FAQ'], ['/training', 'training', 'Training'], ['/membership', 'membership', 'Membership'],
    ['/for-businesses', 'for_businesses', 'For businesses'], ['/for-suppliers', 'for_suppliers', 'For suppliers'],
    ['/privacy', 'privacy', 'Privacy policy'], ['/terms', 'terms', 'Terms of use'], ['/join', 'join_choose_role', 'Choose a sign-up path'],
  ]) await visit(page, path, slug, name, R);

  // Sign-up forms: empty, filled, error (passwords differ), success.
  for (const [path, slug, name] of [
    ['/join/technician', 'signup_technician', 'Technician sign-up'],
    ['/join/student', 'signup_student', 'Student sign-up'],
    ['/join/trainer', 'signup_trainer', 'Trainer sign-up'],
    ['/join/lecturer', 'signup_lecturer', 'Lecturer sign-up'],
    ['/join/contractor', 'signup_contractor', 'Contractor sign-up'],
    ['/supplier-register', 'signup_supplier', 'Supplier sign-up'],
  ]) {
    await step(`${name} (${path})`, async () => {
      await go(page, path);
      await shot(page, `${slug}_empty`, `${name}: empty`, R);
      await fill(page);
      for (const box of await page.getByRole('checkbox').all()) if (await box.evaluate((e) => (e as HTMLInputElement).required)) await box.check();
      await shot(page, `${slug}_filled`, `${name}: filled`, R);
      const passwords = page.locator('input[type="password"]');
      if (await passwords.count() >= 2) {
        await passwords.nth(1).fill(`${PASSWORD}-different`);
        await submit(page);
        await expectText(page, /do not match/i);
        await shot(page, `${slug}_error`, `${name}: error, passwords do not match`, R);
        await passwords.nth(1).fill(PASSWORD);
      }
      await submit(page);
      await expectText(page, /check your email|submitted|received|thank you/i);
      await shot(page, `${slug}_success`, `${name}: success`, R);
    });
  }

  await step('Sign in', async () => {
    await go(page, '/login');
    await shot(page, 'login_empty', 'Sign in: technician tab, empty', R);
    await page.getByRole('tab', { name: /supplier/i }).click();
    await shot(page, 'login_supplier_tab', 'Sign in: supplier tab', R);
    await page.getByRole('tab', { name: /technician/i }).click();
    await page.locator('#email').fill('nobody@example.test');
    await page.locator('#password').fill('wrong-password');
    await shot(page, 'login_filled', 'Sign in: filled', R);
    await submit(page);
    await expectText(page, /invalid email or password/i);
    await shot(page, 'login_error', 'Sign in: wrong password', R);
  });

  await step('Forgot password', async () => {
    await go(page, '/forgot-password');
    await shot(page, 'forgot_password_empty', 'Forgot password: empty', R);
    await page.locator('#reset-email').fill('someone@example.test');
    await shot(page, 'forgot_password_filled', 'Forgot password: filled', R);
    await submit(page);
    await shot(page, 'forgot_password_success', 'Forgot password: link requested', R);
  });

  await step('Reset password', async () => {
    await go(page, '/reset-password');
    await shot(page, 'reset_password_no_token', 'Reset password: link missing its token', R);
    await go(page, `/reset-password?token=${data.tokens.reset}`);
    await shot(page, 'reset_password_empty', 'Reset password: empty', R);
    await page.locator('#new-password').fill(PASSWORD);
    await page.locator('#confirm-password').fill(`${PASSWORD}-different`);
    await submit(page);
    await shot(page, 'reset_password_error', 'Reset password: passwords do not match', R);
    await page.locator('#confirm-password').fill(PASSWORD);
    await submit(page);
    await shot(page, 'reset_password_success', 'Reset password: success', R);
  });

  await step('Activate account', async () => {
    await go(page, '/activate-account');
    await shot(page, 'activate_account_empty', 'Activate account: empty', R);
    await page.locator('#activate-reg').fill('ZIM/TECH/2026/003');
    await page.locator('#activate-email').fill('brian@example.test');
    await shot(page, 'activate_account_filled', 'Activate account: filled', R);
    await submit(page);
    await shot(page, 'activate_account_success', 'Activate account: request sent', R);
  });

  await step('Accept invite', async () => {
    await go(page, '/accept-invite');
    await shot(page, 'accept_invite_error', 'Accept invite: link missing its token', R);
    await go(page, `/accept-invite?token=${data.tokens.invite}`);
    await expectText(page, /invitee@example\.test/);
    await shot(page, 'accept_invite_empty', 'Accept invite: empty', R);
    await page.locator('input[type="text"]').fill('Ivy Invitee');
    const pw = page.locator('input[type="password"]');
    await pw.nth(0).fill(PASSWORD);
    await pw.nth(1).fill(`${PASSWORD}-different`);
    await submit(page, 'Create account');
    await shot(page, 'accept_invite_mismatch', 'Accept invite: passwords do not match', R);
    await pw.nth(1).fill(PASSWORD);
    await shot(page, 'accept_invite_filled', 'Accept invite: filled', R);
    await submit(page, 'Create account');
    await page.waitForURL(/\/dashboard/);
    await settle(page);
    if (await page.getByText('Please log in to view the dashboard').isVisible()) throw new Error('signed-out dashboard after accepting the invite');
    await shot(page, 'accept_invite_success', 'Accept invite: signed in to a new dashboard', 'Lecturer');
    await ctx.clearCookies();
  });

  await step('Confirm email', async () => {
    await go(page, '/verify-email');
    await shot(page, 'verify_email_error', 'Confirm email: unusable link', R);
    await go(page, `/verify-email?token=${data.tokens.verify}`);
    await shot(page, 'verify_email_success', 'Confirm email: success', R);
  });

  await step('Verify a technician', async () => {
    await go(page, '/verify-technician');
    await shot(page, 'verify_technician_empty', 'Verify a technician: empty', R);
    const box = page.getByPlaceholder(/enter registration number/i);
    await box.fill('ZIM/TECH/2026/001');
    await click(page, 'Search');
    await expectText(page, new RegExp(WHO.technician.name));
    await shot(page, 'verify_technician_found', 'Verify a technician: found', R);
    await box.fill('ZIM/TECH/0000/000');
    await click(page, 'Search');
    await shot(page, 'verify_technician_not_found', 'Verify a technician: not found', R);
  });

  await step('Verify a certificate of conformity', async () => {
    await go(page, '/verify-coc');
    await shot(page, 'verify_coc_empty', 'Verify a COC: empty', R);
    await go(page, '/verify-coc?q=COC-TEST0001&token=screens-coc-token');
    await shot(page, 'verify_coc_valid', 'Verify a COC: valid certificate', R);
    await go(page, '/verify-coc?q=COC-NOPE&token=wrong');
    await shot(page, 'verify_coc_invalid', 'Verify a COC: not valid', R);
  });

  await step('Contact', async () => {
    await go(page, '/contact');
    await shot(page, 'contact_empty', 'Contact: empty', R);
    const form = page.locator('form').filter({ has: page.locator('textarea') });
    await fill(page, form);
    await shot(page, 'contact_filled', 'Contact: filled', R);
    await submit(page, 'Send message');
    // With no email provider configured locally this may show an error instead of success.
    const ok = await page.getByText('Message received').isVisible();
    await shot(page, ok ? 'contact_success' : 'contact_error', ok ? 'Contact: message received' : 'Contact: could not send (no email provider locally)', R);
  });

  await step('Page not found', async () => {
    await page.goto('/no-such-page');
    await shot(page, 'not_found', 'Page not found', R);
  });

  await ctx.close();
}

// ---------------------------------------------------------------- technician

async function technicianScreens(browser: Browser, data: Seeded) {
  const ctx = await context(browser, DESKTOP, 'technician');
  const page = await ctx.newPage();
  const R = 'Technician';

  await visit(page, '/dashboard', 'tech_dashboard', 'Technician dashboard', R);
  await visit(page, '/rewards', 'tech_incentive_points', 'Incentive points', R);

  // Sizing tool: the three wizard steps (step 3 is the result), then each other calculator.
  await step('Sizing tool', async () => {
    await go(page, '/sizing-tool');
    await shot(page, 'sizing_step1_dimensions', 'Sizing tool step 1: job type and dimensions', R);
    await click(page, /^(next|continue)/i);
    await shot(page, 'sizing_step2_conditions', 'Sizing tool step 2: conditions', R);
    await click(page, /^(next|continue)/i);
    await shot(page, 'sizing_step3_result', 'Sizing tool step 3: result summary', R);
  });
  await step('Sizing tool calculators', async () => {
    await go(page, '/sizing-tool');
    const tabs = page.locator('div.overflow-x-auto').first().getByRole('button');
    const count = await tabs.count();
    for (let i = 1; i < count; i++) {
      const label = (await tabs.nth(i).innerText()).trim();
      await tabs.nth(i).click();
      await shot(page, `sizing_calc_${label.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')}`, `Sizing tool: ${label}`, R);
    }
  });

  // Field toolkit tabs, then the forms inside them.
  for (const [tab, name] of [['scan', 'Scan nameplate'], ['checklist', 'Checklist'], ['installations', 'Installations'], ['register', 'Gas register'], ['photos', 'Photo notes']]) {
    await step(`Field toolkit: ${name}`, async () => {
      await go(page, `/field-toolkit?tab=${tab}`);
      await shot(page, `toolkit_${tab}`, `Field toolkit: ${name}`, R);
    });
  }
  await step('Checklist filled', async () => {
    await go(page, '/field-toolkit?tab=checklist');
    const boxes = await page.getByRole('checkbox').all();
    for (const box of boxes.slice(0, 6)) await box.check();
    await shot(page, 'toolkit_checklist_filled', 'Field toolkit: checklist partly ticked', R);
  });
  await dialogFlow(page, R, '/field-toolkit?tab=register', 'New log entry', 'Save log entry', 'gas_log', 'Gas log entry');
  await dialogFlow(page, R, '/field-toolkit?tab=installations', 'Record installation', 'Save installation', 'installation', 'Record installation');

  await visit(page, '/field-operations', 'tech_equipment_register', 'Field operations: equipment register', R);
  await dialogFlow(page, R, '/field-operations', 'Add equipment', 'Add equipment', 'equipment', 'Add equipment');
  await step('Job planner', async () => {
    await go(page, '/field-operations');
    await click(page, /^Planner/);
    await shot(page, 'tech_job_planner', 'Field operations: job planner', R);
    await click(page, /new job/i);
    await shot(page, 'new_job_empty', 'New job: empty', R);
    await fill(page);
    await shot(page, 'new_job_filled', 'New job: filled', R);
  });
  await visit(page, '/jobs', 'tech_jobs_logs', 'Jobs and logs', R, '/field-operations');

  await step('Request certificate of conformity', async () => {
    await go(page, '/jobs/request-coc');
    await shot(page, 'request_coc_empty', 'Request COC: empty', R);
    await page.locator('#installation').selectOption({ index: 1 });
    await fill(page);
    await page.locator('#compliance').check();
    await shot(page, 'request_coc_filled', 'Request COC: filled', R);
    await submit(page, 'Submit for Verification');
    await shot(page, 'request_coc_success', 'Request COC: submitted', R);
  });

  await step('Safety centre', async () => {
    await go(page, '/safety-center');
    await shot(page, 'safety_center', 'Safety centre: incidents', R);
    await click(page, 'New Incident');
    await shot(page, 'incident_empty', 'Incident report: empty', R);
    await fill(page);
    await shot(page, 'incident_filled', 'Incident report: filled', R);
    await submit(page, 'Submit Incident Report');
    await shot(page, 'incident_success', 'Incident report: submitted', R);
    await click(page, /^Hazards/);
    await shot(page, 'safety_hazards', 'Safety centre: hazards', R);
  });

  await visit(page, '/health-safety', 'health_safety_library', 'Safety and hazards library', R);
  await visit(page, '/safety', 'safety_redirect', 'Safety (opens the safety centre)', R, '/safety-center');
  await visit(page, '/learn', 'tech_learning_hub', 'Learning hub', R);
  await visit(page, `/learn/${data.courseId}`, 'tech_course_passed', 'Course page (exam already passed)', R);
  await visit(page, '/certifications', 'tech_certifications', 'Certifications', R);
  await visit(page, '/certificate-verification', 'tech_certificate_verification', 'Certificate verification', R);
  await visit(page, '/resources', 'tech_resources', 'Resources', R);
  await visit(page, '/events', 'tech_events', 'Events calendar', R);
  await visit(page, '/whatgas', 'tech_whatgas', 'WhatGas risk engine', R);
  await visit(page, '/refrigerants', 'tech_refrigerant_catalogue', 'Refrigerant catalogue', R);
  await visit(page, `/refrigerants/${data.refrigerantId}`, 'tech_refrigerant_detail', 'Refrigerant detail', R);
  await step('Emergency mode', async () => {
    await go(page, '/emergency-mode');
    await shot(page, 'emergency_mode_off', 'Emergency mode: off', R);
    await click(page, 'Activate emergency mode');
    await shot(page, 'emergency_mode_active', 'Emergency mode: active', R);
  });

  await step('Offline mode', async () => {
    await go(page, '/field-toolkit?tab=register');
    try {
      await ctx.setOffline(true);
      await page.getByText(/you are currently offline/i).waitFor();
      await shot(page, 'offline_gas_register', 'Offline: banner on the gas register', R, { fullPage: false });
      // Refrigerant search needs a connection, so fill the form first and lose signal before saving.
      await ctx.setOffline(false);
      await click(page, 'New log entry');
      await fill(page, page.getByRole('dialog'));
      await ctx.setOffline(true);
      await page.getByText(/you are currently offline/i).waitFor();
      await shot(page, 'offline_log_filled', 'Offline: gas log entry ready to save', R, { fullPage: false });
      await click(page, 'Save log entry');
      await page.waitForTimeout(1500);
      await shot(page, 'offline_log_saved', 'Offline: entry saved on the device', R, { fullPage: false });
    } finally {
      await ctx.setOffline(false);
    }
    await page.waitForTimeout(3000);
    await shot(page, 'offline_back_online', 'Back online after saving offline', R);
  });

  await ctx.close();
}

/** Open a dialog, capture it empty, submit it empty (error), fill it, submit (success). */
async function dialogFlow(page: Page, role: string, path: string, open: string, save: string, slug: string, name: string) {
  await step(name, async () => {
    await go(page, path);
    await click(page, open);
    const dialog = page.getByRole('dialog');
    await dialog.waitFor();
    await shot(page, `${slug}_empty`, `${name}: empty`, role, { fullPage: false });
    await dialog.getByRole('button', { name: save }).click();
    await page.waitForTimeout(800);
    await shot(page, `${slug}_error`, `${name}: submitted empty`, role, { fullPage: false });
    await fill(page, dialog);
    await shot(page, `${slug}_filled`, `${name}: filled`, role, { fullPage: false });
    await dialog.getByRole('button', { name: save }).click();
    await dialog.waitFor({ state: 'hidden', timeout: 10_000 });
    await shot(page, `${slug}_success`, `${name}: saved`, role, { fullPage: false });
  });
}

async function newTechnicianScreens(browser: Browser) {
  const ctx = await context(browser, DESKTOP, 'newTechnician');
  const page = await ctx.newPage();
  const R = 'Technician';
  for (const [path, slug, name] of [
    ['/dashboard', 'empty_dashboard', 'Dashboard'], ['/rewards', 'empty_incentive_points', 'Incentive points'],
    ['/field-operations', 'empty_field_operations', 'Field operations'], ['/field-toolkit?tab=register', 'empty_gas_register', 'Gas register'],
    ['/field-toolkit?tab=installations', 'empty_installations', 'Installations'], ['/jobs/request-coc', 'empty_coc_requests', 'COC requests'],
    ['/learn', 'empty_learning_hub', 'Learning hub'], ['/certifications', 'empty_certifications', 'Certifications'],
  ]) await visit(page, path, slug, `${name}: empty state (new technician)`, R);
  await ctx.close();
}

async function studentScreens(browser: Browser, data: Seeded) {
  const ctx = await context(browser, DESKTOP, 'student');
  const page = await ctx.newPage();
  const R = 'Student';
  await visit(page, '/dashboard', 'student_dashboard', 'Student dashboard', R);
  await visit(page, '/learn', 'student_learning_hub', 'Learning hub', R);
  await step('Course and exam', async () => {
    await go(page, `/learn/${data.courseId}`);
    await shot(page, 'course_module1', 'Course: module 1', R);
    await click(page, /mark complete/i);
    await shot(page, 'course_module2', 'Course: module 2', R);
    await click(page, /mark complete/i);
    await settle(page);
    const start = page.getByRole('button', { name: /(start|take|begin).*exam/i });
    if (await start.count()) await start.first().click();
    await page.getByRole('radio').first().waitFor();
    await shot(page, 'exam_empty', 'Course exam: unanswered', R, { fullPage: false });
    await page.getByRole('radio', { name: 'A3', exact: true }).check();
    // Narrow screens show one question at a time; on desktop both are already visible.
    const next = page.getByRole('button', { name: /^next/i });
    if (await next.isVisible()) await next.click();
    await page.getByRole('radio', { name: 'Recover the charge' }).check();
    await shot(page, 'exam_filled', 'Course exam: answered', R, { fullPage: false });
    await click(page, 'Submit answers');
    await shot(page, 'exam_confirm', 'Course exam: confirm submission', R, { fullPage: false });
    await page.getByRole('button', { name: 'Submit', exact: true }).click();
    await expectText(page, /passed|100/i);
    await shot(page, 'exam_result', 'Course exam: result', R, { fullPage: false });
  });
  await ctx.close();
}

// ---------------------------------------------------------------- supplier

async function supplierScreens(browser: Browser) {
  const ctx = await context(browser, DESKTOP, 'supplier');
  const page = await ctx.newPage();
  const R = 'Supplier / retailer';
  await visit(page, '/dashboard', 'supplier_dashboard', 'Supplier dashboard', R);
  await visit(page, '/rewards', 'supplier_incentive_points', 'Incentive points', R);

  await step('Sales ledger', async () => {
    await go(page, '/suppliers');
    await shot(page, 'supplier_ledger', 'Sales ledger', R);
    const technician = page.locator('main select').first();
    await technician.locator('option').nth(1).waitFor({ state: 'attached' });
    await technician.selectOption({ index: 1 });
    await fill(page);
    await shot(page, 'supplier_sale_filled', 'Sale log: filled', R);
    await submit(page, 'Save Sale Log');
    await expectText(page, /sale logged for/i);
    await shot(page, 'supplier_sale_success', 'Sale log: saved', R);
  });

  await step('Reorder', async () => {
    await go(page, '/suppliers/reorder');
    await shot(page, 'reorder_empty', 'Gas reorder: empty', R);
    await submit(page, 'Submit reorder request');
    await shot(page, 'reorder_error', 'Gas reorder: submitted empty', R);
    await fill(page);
    await shot(page, 'reorder_filled', 'Gas reorder: filled', R);
    await submit(page, 'Submit reorder request');
    await shot(page, 'reorder_success', 'Gas reorder: submitted', R);
  });

  await step('Verify buyer', async () => {
    await go(page, '/suppliers/verify-buyer');
    await shot(page, 'verify_buyer_empty', 'Verify buyer: empty', R);
    const box = page.locator('main input[type="text"]').first();
    await box.fill('ZIM/TECH/2026/001');
    await click(page, 'Lookup');
    await shot(page, 'verify_buyer_found', 'Verify buyer: found', R);
    await box.fill('ZIM/TECH/0000/000');
    await click(page, 'Lookup');
    await shot(page, 'verify_buyer_not_found', 'Verify buyer: not found', R);
    await click(page, 'By QR token');
    await shot(page, 'verify_buyer_qr', 'Verify buyer: by QR token', R);
    await click(page, 'By name search');
    await shot(page, 'verify_buyer_by_name', 'Verify buyer: by name', R);
  });

  await step('Supplier compliance', async () => {
    await go(page, '/supplier-compliance');
    await shot(page, 'supplier_compliance_empty', 'Compliance certificates: empty form', R);
    await fill(page);
    await shot(page, 'supplier_compliance_filled', 'Compliance certificates: filled', R);
    await submit(page, 'Submit Certificate Request');
    await shot(page, 'supplier_compliance_result', 'Compliance certificates: after submitting', R);
  });

  await visit(page, '/supplier-onboarding', 'supplier_onboarding', 'Supplier onboarding form', R);
  await visit(page, '/events', 'supplier_events', 'Events calendar', R);
  await ctx.close();
}

// ---------------------------------------------------------------- other roles

async function trainerScreens(browser: Browser, data: Seeded) {
  const ctx = await context(browser, DESKTOP, 'trainer');
  const page = await ctx.newPage();
  const R = 'Trainer';
  await visit(page, '/dashboard', 'trainer_dashboard', 'Trainer dashboard', R);
  await visit(page, '/learn/manage', 'trainer_courses', 'Manage courses', R);
  await visit(page, `/learn/manage/${data.draftCourseId}`, 'trainer_course_editor', 'Course editor', R);
  await step('New course', async () => {
    await go(page, '/learn/manage');
    await click(page, 'New course');
    await shot(page, 'trainer_new_course', 'New course', R);
  });
  await ctx.close();
}

async function lecturerContractorScreens(browser: Browser) {
  const lecturer = await context(browser, DESKTOP, 'lecturer');
  await visit(await lecturer.newPage(), '/dashboard', 'lecturer_dashboard', 'Lecturer dashboard', 'Lecturer');
  await lecturer.close();

  const ctx = await context(browser, DESKTOP, 'contractor');
  const page = await ctx.newPage();
  await visit(page, '/dashboard', 'contractor_dashboard', 'Contractor dashboard', 'Contractor');
  await step('Contractor onboarding', async () => {
    await go(page, '/contractor-onboarding');
    await shot(page, 'contractor_onboarding_empty', 'Contractor onboarding: empty', 'Contractor');
    await fill(page);
    await page.getByRole('checkbox').first().check();
    await shot(page, 'contractor_onboarding_filled', 'Contractor onboarding: filled', 'Contractor');
    await submit(page, 'Submit profile');
    await shot(page, 'contractor_onboarding_result', 'Contractor onboarding: after submitting', 'Contractor');
  });
  await ctx.close();
}

async function nouScreens(browser: Browser) {
  const ctx = await context(browser, DESKTOP, 'nou');
  const page = await ctx.newPage();
  const R = 'NOU officer';
  await visit(page, '/nou-dashboard', 'nou_dashboard', 'NOU officer home: compliance dashboard', R);
  await visit(page, '/suppliers/approvals', 'nou_reorder_approvals', 'Reorder approvals (NOU stage)', R);
  await ctx.close();
}

// ---------------------------------------------------------------- admin

async function adminScreens(browser: Browser, data: Seeded) {
  const ctx = await context(browser, DESKTOP, 'admin');
  const page = await ctx.newPage();
  const R = 'Admin';

  for (const [path, slug, name] of [
    ['/dashboard', 'admin_dashboard', 'Admin dashboard'],
    ['/admin', 'admin_compliance_report', 'Compliance report'],
    ['/admin/reporting', 'admin_reporting', 'Reporting panel'],
    ['/admin/refrigerant-analytics', 'admin_refrigerant_analytics', 'Refrigerant analytics'],
    ['/nou-dashboard', 'admin_nou_dashboard', 'NOU compliance dashboard'],
    ['/admin/applications', 'admin_applications', 'Registration applications'],
    ['/admin/applicants', 'admin_applicants_by_province', 'Applicant review, with applications by province'],
    [`/admin/applicants/${data.applicationId}`, 'admin_applicant_overview', 'Applicant detail'],
    ['/technician-registry', 'admin_tech_registry', 'Technician registry'],
    ['/technician-registry/manage', 'admin_registry_by_province', 'Program administration, with technicians by province'],
    [`/technician-registry/${data.technicianId}`, 'admin_technician_profile', 'Technician profile'],
    ['/admin/users', 'admin_users', 'System users'],
    ['/admin/students', 'admin_students', 'Student directory'],
    ['/admin/contractors', 'admin_contractors', 'Contractor directory'],
    ['/admin/coc-requests', 'admin_coc_requests', 'COC requests'],
    ['/admin/memberships', 'admin_memberships', 'Memberships'],
    ['/admin/accidents', 'admin_accidents', 'Accidents'],
    ['/admin/audit-trail', 'admin_audit_trail', 'Audit trail'],
    ['/admin/email-log', 'admin_email_log', 'Email activity'],
    ['/admin/refrigerants', 'admin_refrigerant_sync', 'Refrigerant sync'],
    ['/learn/approvals', 'admin_course_approvals', 'Course approvals'],
    ['/suppliers/approvals', 'admin_reorder_approvals', 'Reorder approvals'],
    ['/suppliers', 'admin_supplier_ledger', 'Supplier ledger'],
    ['/rewards', 'admin_reward_requests', 'Reward redemption requests'],
  ]) await visit(page, path, slug, name, R);
  await visit(page, '/admin/technicians', 'admin_technicians_redirect', 'Admin technicians (opens the registry)', R, '/technician-registry');

  await step('Applicant detail tabs', async () => {
    await go(page, `/admin/applicants/${data.applicationId}`);
    for (const tab of ['Personal Information', 'Contact & Location', 'Survey Questions & Answers', 'Skills & RAC Sub-sectors', 'Uploaded Documents', 'Membership Information', 'Audit Trail']) {
      await page.locator('main').getByRole('button', { name: tab, exact: true }).click();
      await shot(page, `admin_applicant_${tab.split(' ')[0].toLowerCase()}`, `Applicant detail: ${tab}`, R);
    }
  });

  // Exports: capture the screen and keep the file the button produces.
  mkdirSync(`${OUT}/exports`, { recursive: true });
  for (const [path, button, slug, name] of [
    ['/admin/reporting', 'Export CSV', 'export_report_csv', 'Export report as CSV'],
    ['/admin', 'Export PDF', 'export_compliance_pdf', 'Export compliance report as PDF'],
    ['/technician-registry', 'Export PDF Report', 'export_registry_pdf', 'Export registry as PDF'],
    ['/technician-registry/manage', 'Export Registry', 'export_registry_csv', 'Export registry as CSV'],
  ]) {
    await step(name, async () => {
      await go(page, path);
      const [download] = await Promise.all([
        page.waitForEvent('download', { timeout: 30_000 }),
        page.getByRole('button', { name: button, exact: true }).click(),
      ]);
      await download.saveAs(`${OUT}/exports/${download.suggestedFilename()}`);
      await shot(page, slug, `${name} (file saved: exports/${download.suggestedFilename()})`, R);
    });
  }

  await step('Invites', async () => {
    await go(page, '/admin/invites');
    await shot(page, 'admin_invites', 'Invites', R);
    await page.getByPlaceholder('name@example.com').fill('newperson@example.test');
    await fill(page);
    await shot(page, 'admin_invite_filled', 'Invite: filled', R);
    await submit(page, 'Create invite');
    await shot(page, 'admin_invite_success', 'Invite: created', R);
  });

  for (const [path, button, slug, name] of [
    ['/admin/students/add', 'Add Student', 'admin_add_student', 'Add student'],
    ['/admin/contractors/add', 'Send secure invite', 'admin_invite_contractor', 'Invite contractor'],
    ['/admin/suppliers/add', 'Send secure invite', 'admin_invite_supplier', 'Invite supplier'],
    ['/technician-registry/add', 'Save Technician', 'admin_add_technician', 'Add technician'],
  ]) {
    await step(name, async () => {
      await go(page, path);
      await shot(page, `${slug}_empty`, `${name}: empty`, R);
      await fill(page);
      await shot(page, `${slug}_filled`, `${name}: filled`, R);
      await submit(page, button);
      if (slug === 'admin_add_student') await page.waitForURL((u) => !u.pathname.endsWith('/add'), { timeout: 60_000 });
      await shot(page, `${slug}_result`, `${name}: after submitting`, R);
    });
  }

  await step('Approve a reorder', async () => {
    await go(page, '/suppliers/approvals');
    await click(page, 'Approve and send to NOU');
    const confirm = page.getByRole('dialog').getByRole('button', { name: /approve|confirm/i });
    if (await confirm.count()) {
      await shot(page, 'admin_reorder_confirm', 'Reorder approval: confirm', R, { fullPage: false });
      await confirm.last().click();
    }
    await shot(page, 'admin_reorder_approved', 'Reorder approval: sent to NOU', R);
  });

  await ctx.close();
}

// ---------------------------------------------------------------- run

/** `next dev` reloads open pages while it compiles a route for the first time, so compile them all up front. */
async function warmUp(browser: Browser, data: Seeded) {
  console.log('Compiling routes (first run takes a few minutes)…');
  const visitAll = async (ctx: BrowserContext, paths: string[]) => {
    // A fresh tab each time: a reload in one cannot interrupt the next.
    for (const path of paths) {
      const page = await ctx.newPage();
      await page.goto(path, { timeout: 180_000 }).catch(() => {});
      await page.waitForTimeout(300);
      await page.close();
    }
    await ctx.close();
  };
  await visitAll(await context(browser, DESKTOP), [
    '/', '/about', '/faq', '/training', '/membership', '/for-businesses', '/for-suppliers', '/privacy', '/terms', '/contact',
    '/join', '/join/technician', '/join/student', '/join/trainer', '/supplier-register', '/login', '/forgot-password',
    '/reset-password', '/activate-account', '/accept-invite', '/verify-email', '/verify-technician', '/verify-coc', '/no-such-page',
  ]);
  await visitAll(await context(browser, DESKTOP, 'admin'), [
    '/dashboard', '/rewards', '/sizing-tool', '/field-toolkit', '/field-operations', '/jobs/request-coc', '/safety-center', '/health-safety',
    '/learn', `/learn/${data.courseId}`, '/learn/manage', `/learn/manage/${data.draftCourseId}`, '/learn/approvals', '/certifications',
    '/certificate-verification', '/resources', '/events', '/whatgas', '/refrigerants', `/refrigerants/${data.refrigerantId}`, '/emergency-mode',
    '/suppliers', '/suppliers/reorder', '/suppliers/verify-buyer', '/suppliers/approvals', '/supplier-compliance', '/supplier-onboarding',
    '/contractor-onboarding', '/nou-dashboard', '/admin', '/admin/reporting', '/admin/refrigerant-analytics', '/admin/applications',
    '/admin/applicants', `/admin/applicants/${data.applicationId}`, '/technician-registry', '/technician-registry/manage',
    '/technician-registry/add', `/technician-registry/${data.technicianId}`, '/admin/users', '/admin/invites', '/admin/students',
    '/admin/students/add', '/admin/contractors', '/admin/contractors/add', '/admin/suppliers/add', '/admin/coc-requests',
    '/admin/memberships', '/admin/accidents', '/admin/audit-trail', '/admin/email-log', '/admin/refrigerants',
  ]);
}

async function serverUp() {
  return fetch(`${BASE}/api/health`).then((r) => r.ok).catch(() => false);
}

async function startServer(): Promise<ChildProcess | null> {
  if (await serverUp()) return null;
  console.log('Starting next dev…');
  const child = spawn('npx', ['next', 'dev', '-p', new URL(BASE).port || '3000'], {
    detached: true, stdio: 'ignore',
    env: {
      ...process.env, DATABASE_URL: env('SCREENS_DATABASE_URL'), SESSION_SECRET: 'screens-local-only-secret-0123456789abcdef',
      WHATGAS_AUTO_SYNC: 'off', NEXT_PUBLIC_SITE_URL: BASE, NEXT_TELEMETRY_DISABLED: '1',
      // Keep outside services out of the run even if the shell has keys set.
      RESEND_API_KEY: '', GEMINI_API_KEY: '', DEEPSEEK_API_KEY: '', R2_ACCOUNT_ID: '', UPSTASH_REDIS_REST_URL: '',
    },
  });
  for (let i = 0; i < 120; i++) {
    if (await serverUp()) return child;
    await new Promise((r) => setTimeout(r, 1000));
  }
  process.kill(-child.pid!);
  throw new Error('next dev did not start within two minutes');
}

function writeIndex() {
  const rows = index.map((e) => `| [${e.file}](${e.file}) | ${e.screen} | ${e.role} | \`${e.path}\` | ${e.viewport} |`);
  const missed = failures.map((f) => `- **${f.screen}**: ${f.reason}`);
  writeFileSync(`${OUT}/INDEX.md`, [
    '# Screens', '',
    `${index.length} screenshots, generated by \`capture_screens.ts\` from seeded fake data.`, '',
    '| File | Screen | Role | URL path | Viewport |', '|---|---|---|---|---|', ...rows, '',
    '## Not captured', '',
    ...(missed.length ? missed : ['Every step in the script succeeded.']), '',
    'These do not exist in the app or cannot be reproduced locally:', '',
    '- Map screen: the app has no geographic map. The by-province views are the closest.',
    '- Separate "retailer" role: retailers use the supplier (vendor) role.',
    '- Opening a page with no connection from a cold start: the service worker only runs in a production build.',
    '- Results that need outside services (AI sizing advice, nameplate AI reading, delivered email, file storage, live WhatGas sync).', '',
  ].join('\n'));
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  for (const f of readdirSync(OUT)) if (/^\d+_.*\.png$/.test(f)) rmSync(`${OUT}/${f}`);
  rmSync(`${OUT}/exports`, { recursive: true, force: true });

  execFileSync('node', ['scripts/migrate.mjs'], { env: { ...process.env, DATABASE_URL: env('SCREENS_DATABASE_URL') }, stdio: 'inherit' });
  const data = await seed();
  const server = await startServer();
  const browser = await chromium.launch();
  try {
    await warmUp(browser, data);
    await publicScreens(browser, data);
    await technicianScreens(browser, data);
    await newTechnicianScreens(browser);
    await studentScreens(browser, data);
    await supplierScreens(browser);
    await trainerScreens(browser, data);
    await lecturerContractorScreens(browser);
    await nouScreens(browser);
    await adminScreens(browser, data);
  } finally {
    writeIndex();
    await browser.close();
    if (server) process.kill(-server.pid!);
  }
  console.log(`\n${index.length} screenshots in ${OUT}/, ${failures.length} step(s) failed.`);
  for (const f of failures) console.log(`  - ${f.screen}: ${f.reason}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
