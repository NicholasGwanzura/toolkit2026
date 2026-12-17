/**
 * Regenerates the curated documentation screenshots in docs/screens/ (42 screens) and writes INDEX.md.
 *
 * Steps, all against a local throwaway database and a production build:
 *   1. createdb coolpro_docshots; DATABASE_URL=... node scripts/migrate.mjs; DATABASE_URL=... npm run test:e2e:seed
 *   2. build and start the app on SCREENS_BASE_URL (default http://localhost:3300) with the same DATABASE_URL
 *   3. SCREENS_DATABASE_URL=postgres://postgres@localhost:5544/coolpro_docshots npx tsx capture_screens.ts
 *
 * The script tops the e2e seed up with extra fake data (see topUp in capture_screens.seed.ts), issues a National
 * Certificate and ID card through the admin API, then drives Chromium at 1440x900 (390x844 for mobile shots).
 * SCREENS_ONLY=public,technician,... limits the run while developing. Login passwords come from e2e/users.ts.
 */
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium, type Browser, type BrowserContext, type Locator, type Page } from '@playwright/test';
import { E2E_ACCOUNTS, topUp } from './capture_screens.seed';
import { PASSWORD } from './e2e/users';

const OUT = process.env.SCREENS_OUT || 'docs/screens';
const BASE = process.env.SCREENS_BASE_URL || 'http://localhost:3300';
const DB_URL = process.env.SCREENS_DATABASE_URL || 'postgres://postgres@localhost:5544/coolpro_docshots';
const ONLY = (process.env.SCREENS_ONLY || '').split(',').filter(Boolean);
const wants = (section: string) => ONLY.length === 0 || ONLY.includes(section);
const DESKTOP = { width: 1440, height: 900 };
const MOBILE = { width: 390, height: 844 };
const HIDE = 'nextjs-portal, [data-nextjs-toast], [data-nextjs-dev-tools-button], [role="status"][aria-live], [data-sonner-toaster], .toast, [class*="toast" i] { display: none !important; }';

type Who = keyof typeof E2E_ACCOUNTS;
type Data = Awaited<ReturnType<typeof topUp>>;
const index: { num: string; file: string; route: string; role: string; caption: string }[] = [];
const failures: { screen: string; reason: string }[] = [];

// ---------------------------------------------------------------- helpers

/** Replaces any real-looking email, phone number or street address before a screenshot is taken. */
async function scrub(page: Page) {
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
  })()`);
}

async function settle(page: Page) {
  await page.waitForLoadState('networkidle', { timeout: 8_000 }).catch(() => {});
  await page.evaluate('document.fonts.ready').catch(() => {});
  await page.waitForFunction(() => !document.querySelector('.animate-spin, .animate-pulse'), undefined, { timeout: 8_000 }).catch(() => {});
  await page.waitForTimeout(500);
}

interface ShotOpts {
  /** Capture this element only (with a little padding) instead of the viewport. */
  of?: Locator;
  /** Let the window grow to the page height, up to this many pixels, so one idea is not cut off. Default 900. */
  max?: number;
  /** Scroll this element to the top of the window instead of resetting to the top of the page. */
  scrollTo?: Locator;
  /** Do not shrink the window for short pages (dialogs, drawers). */
  keep?: boolean;
}

/** Takes one numbered screenshot. The window shrinks to short pages so there is no empty band at the bottom. */
async function snap(page: Page, n: number | string, slug: string, route: string, role: string, caption: string, o: ShotOpts = {}) {
  await settle(page);
  const body = await page.locator('body').innerText();
  if (/Application error|Unhandled Runtime Error|Something went wrong|This page could not be found|Please log in to view/i.test(body)) {
    throw new Error('page shows an error or signed-out screen');
  }
  await scrub(page);
  const size = page.viewportSize()!;
  const cap = o.max ?? size.height;
  if (!o.keep && !o.of) {
    const h = await page.evaluate(() => Math.max(document.documentElement.scrollHeight, document.body.scrollHeight));
    const wanted = Math.min(cap, Math.max(520, h));
    if (wanted !== size.height) { await page.setViewportSize({ width: size.width, height: wanted }); await page.waitForTimeout(400); }
  }
  if (o.scrollTo) { await o.scrollTo.evaluate((el) => el.scrollIntoView({ block: 'start' })); await page.evaluate('window.scrollBy(0, -76)'); }
  else await page.evaluate(`(() => { window.scrollTo(0, 0); for (const el of document.querySelectorAll('main, div, section')) if (el.scrollTop > 0 && !el.closest('[role="dialog"]')) el.scrollTop = 0; })()`);
  await page.waitForTimeout(200);
  const num = String(n).padStart(/^\d+$/.test(String(n)) ? 2 : 3, '0');
  const file = `${num}_${slug}.png`;
  const common = { path: `${OUT}/${file}`, animations: 'disabled' as const, style: HIDE };
  if (o.of) await o.of.screenshot(common);
  else await page.screenshot(common);
  await page.setViewportSize(size);
  index.push({ num, file, route, role, caption });
  console.log(`  ok ${file}`);
}

async function step(screen: string, fn: () => Promise<void>) {
  try {
    await fn();
  } catch (err) {
    const reason = (err instanceof Error ? err.message : String(err)).split('\n')[0];
    failures.push({ screen, reason });
    console.log(`  FAIL ${screen}: ${reason}`);
  }
}

async function go(page: Page, path: string) {
  await page.goto('about:blank');
  await page.goto(path, { timeout: 60_000 });
  await settle(page);
  const wanted = path.split('?')[0];
  const got = new URL(page.url()).pathname;
  if (got !== wanted) throw new Error(`redirected from ${wanted} to ${got}`);
}

const click = async (page: Page, name: string | RegExp, scope?: Locator) => {
  await (scope ?? page).getByRole('button', { name }).first().click({ timeout: 10_000 });
  await page.waitForTimeout(500);
};

let filled = 0;
/** Fills every visible, empty control inside `scope` with obviously fake data. */
async function fill(page: Page, scope: Locator = page.locator('main, body').first()) {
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
      if (meta.type === 'file') {
        const has = await el.evaluate((node) => ((node as HTMLInputElement).files?.length ?? 0) > 0);
        if (!has) await el.setInputFiles({ name: 'placeholder.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.1\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n') });
        continue;
      }
      if (meta.id === 'website' || ['range', 'hidden', 'search', 'submit', 'radio'].includes(meta.type)) continue;
      if (meta.type === 'checkbox') { if (meta.required) await el.check(); continue; }
      if (meta.tag === 'SELECT') {
        if (!meta.value) {
          const value = await el.evaluate((node) => [...(node as HTMLSelectElement).options].find((o) => o.value && !o.disabled)?.value ?? '');
          if (value) await el.selectOption(value);
        }
        continue;
      }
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
      else if (meta.type === 'datetime-local') value = new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 11) + (/end/.test(t) ? '16:00' : '09:00');
      else if (meta.type === 'month') value = new Date().toISOString().slice(0, 7);
      else if (meta.tag === 'TEXTAREA') value = 'Routine work, no issues found.';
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
}

/** Goes through the numbered steps of a stepped dialog, filling each, and stops on step `stopAt` (1-based). */
async function walkSteps(page: Page, labels: string[], stopAt: number, o: { next?: string | RegExp; prep?: (i: number, dialog: Locator) => Promise<void>; skipFill?: (i: number) => boolean } = {}) {
  const dialog = page.getByRole('dialog').last();
  await dialog.waitFor();
  for (let i = 0; i < stopAt; i++) {
    await dialog.locator('li[aria-current="step"]').filter({ hasText: labels[i] }).waitFor({ timeout: 8_000 })
      .catch(() => { throw new Error(`stuck before step ${i + 1} (${labels[i]}); a required field is probably not filled`); });
    await o.prep?.(i, dialog);
    if (!o.skipFill?.(i)) await fill(page, dialog);
    if (i === stopAt - 1) break;
    await dialog.getByRole('button', { name: o.next ?? /^(continue|next)/i }).last().click();
    await page.waitForTimeout(700);
  }
  return dialog;
}

async function context(browser: Browser, viewport: { width: number; height: number }, who?: Who): Promise<BrowserContext> {
  const ctx = await browser.newContext({ baseURL: BASE, viewport, deviceScaleFactor: 1, colorScheme: 'light', reducedMotion: 'reduce', acceptDownloads: true });
  ctx.setDefaultTimeout(20_000);
  if (who) {
    const res = await ctx.request.post('/api/auth/login', { data: { email: E2E_ACCOUNTS[who].email, password: PASSWORD }, timeout: 60_000 });
    if (!res.ok()) throw new Error(`login for ${who} failed: ${res.status()}`);
  }
  return ctx;
}

async function session(browser: Browser, who: Who | undefined, fn: (page: Page, ctx: BrowserContext) => Promise<void>, viewport = DESKTOP) {
  const ctx = await context(browser, viewport, who);
  const page = await ctx.newPage();
  try { await fn(page, ctx); } finally { await ctx.close(); }
}

// ---------------------------------------------------------------- public

async function publicScreens(browser: Browser) {
  await session(browser, undefined, async (page) => {
    const R = 'public';
    await step('01 home', async () => { await go(page, '/'); await snap(page, 1, 'public_home_top', '/', R, 'The public home page with the registry search and sign in links.', { max: 900, keep: true }); });
    await step('02 sign in', async () => { await go(page, '/login'); await snap(page, 2, 'public_signin_empty', '/login', R, 'The sign in page before anything is typed.'); });
    await step('03 join', async () => { await go(page, '/join'); await snap(page, 3, 'public_join_chooser', '/join', R, 'The sign up path chooser where a visitor picks technician, student or another role.', { max: 1250 }); });
    await step('04 technician signup', async () => {
      await go(page, '/join/technician');
      await fill(page);
      await page.getByLabel(/^Full Name/).fill('Nyasha Sample');
      await page.getByLabel(/^Email/).fill('nyasha.sample@example.test');
      await page.getByLabel(/^National ID/).fill('00-1234567X00');
      for (const gas of ['R-290', 'R-32']) await page.getByRole('button', { name: gas, exact: true }).click();
      for (const box of await page.getByRole('checkbox').all()) if (await box.evaluate((e) => (e as HTMLInputElement).required)) await box.check();
      await snap(page, 4, 'public_signup_technician_filled', '/join/technician', R, 'The technician sign up form filled in with sample details.', { max: 1500 });
    });
    await step('05 verify technician', async () => {
      await go(page, '/verify-technician?q=ZIM/TECH/2026/001');
      await page.getByText('Tendai Moyo').first().waitFor();
      await snap(page, 5, 'public_verify_technician_found', '/verify-technician', R, 'A registered technician found by registration number, showing a valid status.', { max: 1250 });
    });
    await step('06 verify coc', async () => {
      await go(page, '/verify-coc?q=COC-DOC0001&token=docshots-coc-token');
      await snap(page, 6, 'public_verify_coc_valid', '/verify-coc', R, 'A certificate of conformity that checks out as valid after scanning its link.', { max: 1100 });
    });
    await step('07 directory', async () => {
      await go(page, '/verify-technician');
      const filters = page.locator('main select');
      const pick = async (label: string, wanted?: string) => {
        const select = page.getByLabel(label, { exact: true });
        if (wanted) await select.selectOption({ label: wanted }); else await select.selectOption({ index: 1 });
        await settle(page);
      };
      await pick('Area', 'Harare');
      await pick('Sub-Sector');
      if (/\b0 technicians? found|no technicians/i.test(await page.locator('main').innerText())) await page.getByLabel('Sub-Sector', { exact: true }).selectOption({ index: 0 });
      void filters;
      await snap(page, 7, 'public_directory_filtered', '/verify-technician', R, 'The public technician directory with the sub sector and area filters applied.', { of: page.locator('main') });
    });
  });
}

// ---------------------------------------------------------------- technician

async function technicianScreens(browser: Browser, data: Data) {
  const R = 'technician';
  await session(browser, 'technician', async (page) => {
    await step('09 dashboard', async () => { await go(page, '/dashboard'); await snap(page, 9, 'technician_dashboard_overview', '/dashboard', R, 'The technician dashboard with jobs, gas use and compliance status.', { max: 1300 }); });

    await step('10-13 sizing tool', async () => {
      await go(page, '/sizing-tool');
      await snap(page, 10, 'technician_sizing_step1_job', '/sizing-tool', R, 'Sizing tool step 1 where the technician picks the job type and room size.', { max: 1100 });
      await click(page, /^Next: Site And Product/i);
      const province = page.getByLabel('Province', { exact: true });
      const count = await province.evaluate((el) => (el as HTMLSelectElement).options.length);
      let best = 1, bestTowns = 0;
      for (let i = 1; i < count; i++) {
        await province.selectOption({ index: i });
        const n = await page.getByLabel('Town', { exact: true }).evaluate((el) => (el as HTMLSelectElement).options.length);
        if (n > bestTowns) { best = i; bestTowns = n; }
      }
      await province.selectOption({ index: best });
      await page.waitForTimeout(300);
      // A native list cannot be photographed while it is dropped down, so show the town list expanded.
      await page.getByLabel('Town', { exact: true }).evaluate((el) => { (el as HTMLSelectElement).size = Math.min(6, (el as HTMLSelectElement).options.length); });
      await page.waitForTimeout(300);
      await snap(page, 11, 'technician_sizing_step2_climate_picker', '/sizing-tool', R, 'Sizing tool step 2 with the province and town climate picker open to choose the site.', { max: 900, scrollTo: page.getByRole('heading', { name: 'Site Location' }) });
      await page.reload(); await settle(page);
      await click(page, /^Next: Site And Product/i);
      await page.getByLabel('Province', { exact: true }).selectOption({ index: best });
      await click(page, /^See The Result/i);
      await snap(page, 12, 'technician_sizing_result_summary', '/sizing-tool', R, 'Sizing tool result with the recommended capacity and the load breakdown.', { max: 1400 });
      await go(page, '/sizing-tool');
      await page.locator('nav[aria-label="Calculators"]').getByRole('button', { name: /P-?T/i }).click();
      await page.waitForTimeout(800);
      await snap(page, 13, 'technician_sizing_pt_chart', '/sizing-tool', R, 'The pressure and temperature chart for a chosen refrigerant.', { max: 1400 });
    });

    await step('14 gas register', async () => { await go(page, '/field-toolkit?tab=register'); await snap(page, 14, 'technician_toolkit_gas_register', '/field-toolkit', R, 'The field toolkit gas register listing recent refrigerant log entries.', { max: 1000 }); });
    await step('15 gas log entry', async () => {
      await go(page, '/field-toolkit?tab=register');
      await click(page, 'New log entry');
      const dialog = page.getByRole('dialog');
      await dialog.waitFor();
      await fill(page, dialog);
      await snap(page, 15, 'technician_gas_log_entry_filled', '/field-toolkit', R, 'A gas log entry drawer filled in before saving.', { keep: true });
    });
    await step('16 job planner', async () => {
      await go(page, '/field-operations?tab=planner');
      await click(page, /plan a job/i);
      const dialog = page.getByRole('dialog');
      await dialog.waitFor();
      await fill(page, dialog);
      await dialog.getByLabel(/^Client Name/).fill('Demo Dairy');
      await dialog.getByLabel(/^District/).fill('Harare');
      await snap(page, 16, 'technician_job_planner_new_job', '/field-operations', R, 'The job planner with the new job flow open on its first step.', { keep: true });
    });
    await step('18 request coc', async () => {
      await go(page, '/jobs/request-coc');
      await click(page, 'Request Certificate');
      await walkSteps(page, ['Choose Installation', 'Gas And Evidence', 'Review And Certify'], 3, {
        prep: async (i, dialog) => {
          if (i === 0) await dialog.locator('button[aria-pressed]').first().click();
          if (i === 2) await dialog.locator('#coc-certify').check();
        },
      });
      await snap(page, 18, 'technician_coc_request_step3_review', '/jobs/request-coc', R, 'The last of three steps to request a certificate of conformity, where the technician reviews and certifies.', { keep: true });
    });
    await step('19 safety', async () => {
      await go(page, '/safety-center');
      await click(page, 'Report Incident');
      const dialog = page.getByRole('dialog');
      await dialog.waitFor();
      await fill(page, dialog);
      await snap(page, 19, 'technician_safety_incident_report', '/safety-center', R, 'The safety centre incident report form filled in with sample details.', { keep: true });
    });
    await step('21a certifications', async () => {
      await go(page, '/certifications');
      await snap(page, '21a', 'technician_certifications_page', '/certifications', R, 'The certifications page with course certificates and training history. The National Certificate and ID card are not on this page, see the next two files.', { max: 1000 });
    });
    await step('22 refrigerant detail', async () => {
      await go(page, `/refrigerants/${data.refrigerantId}`);
      await snap(page, 22, 'technician_refrigerant_detail', `/refrigerants/${data.refrigerantId}`, R, 'The refrigerant database detail page for the propane refrigerant with safety and environmental data.', { max: 1200 });
    });
    await step('08 resources', async () => {
      await go(page, '/resources');
      await snap(page, 8, 'technician_resources_page', '/resources', R, 'The Resources page as seen by a signed in member. The old public library address now sends visitors here and it is for members only.', { max: 1200 });
    });
    await step('20 learning hub', async () => {
      await go(page, '/learn');
      await snap(page, 20, 'technician_learning_hub', '/learn', R, 'The learning hub listing courses and upcoming training sessions.', { max: 1100 });
    });
  });

  await session(browser, 'technician', async (page, ctx) => {
    await step('17 offline banner', async () => {
      await go(page, '/field-toolkit?tab=register');
      await ctx.setOffline(true);
      try {
        await page.getByText(/you are offline/i).first().waitFor();
        await snap(page, 17, 'technician_toolkit_offline_banner_mobile', '/field-toolkit', R, 'Mobile view of the field toolkit with the offline banner showing that entries are saved on the device.', { keep: true });
      } finally { await ctx.setOffline(false); }
    });
  }, MOBILE);
}

// ---------------------------------------------------------------- other roles

async function studentSupplierTrainer(browser: Browser, data: Data) {
  await session(browser, 'student', async (page) => {
    await step('23 student dashboard', async () => { await go(page, '/dashboard'); await snap(page, 23, 'student_dashboard_overview', '/dashboard', 'student', 'The student dashboard with enrolled courses and learning progress.', { max: 1100 }); });
  });

  await session(browser, 'supplier', async (page) => {
    const R = 'supplier';
    await step('24 supplier dashboard', async () => { await go(page, '/dashboard'); await snap(page, 24, 'supplier_dashboard_overview', '/dashboard', R, 'The supplier dashboard with sales, reorders and compliance status.', { max: 1200 }); });
    await step('25 verify buyer', async () => {
      await go(page, '/suppliers/verify-buyer');
      await page.locator('#buyer-reg').fill('ZIM/TECH/2026/001');
      await click(page, 'Look Up');
      await page.getByText('Tendai Moyo').first().waitFor();
      await snap(page, 25, 'supplier_verify_buyer_result_found', '/suppliers/verify-buyer', R, 'Buyer lookup showing a registered technician who may be sold refrigerant.', { max: 1000 });
    });
    await step('26 reorder', async () => {
      await go(page, '/suppliers/reorder');
      await click(page, 'New Reorder');
      await walkSteps(page, ['Choose Gas', 'Quantity And Purpose', 'Review'], 3, { prep: async (i, dialog) => { if (i === 0) await dialog.locator('button[aria-pressed]').first().click(); } });
      await snap(page, 26, 'supplier_gas_reorder_step3_review', '/suppliers/reorder', R, 'The last of three steps to reorder gas, where the supplier reviews before sending for approval.', { keep: true });
    });
    await step('27 compliance form', async () => {
      await go(page, '/supplier-compliance');
      await fill(page);
      await snap(page, 27, 'supplier_compliance_certificates_form', '/supplier-compliance', R, 'The supplier compliance certificates form filled in before it is submitted.', { max: 1200 });
    });
  });

  await session(browser, 'trainer', async (page) => {
    const R = 'trainer';
    await step('28 plan training', async () => {
      await go(page, '/learn');
      await click(page, 'Plan Training');
      await walkSteps(page, ['Details', 'Schedule And Venue', 'Review'], 3, {
        prep: async (i, dialog) => {
          if (i === 0) { await dialog.locator('#plan-title').fill('Cold Room Servicing Refresher'); await dialog.locator('#plan-summary').fill('Learners will be able to service a cold room safely, check for leaks and record the work.'); }
          if (i === 1) await dialog.locator('#plan-venue').fill('Example Training Centre');
        },
      });
      await snap(page, 28, 'trainer_plan_training_step3_review', '/learn', R, 'The last of three steps to plan a training session before it is sent for HEVACRAZ approval.', { keep: true });
    });
    await step('29 course editor', async () => {
      await go(page, `/learn/manage/${data.draftCourseId}`);
      await snap(page, 29, 'trainer_course_editor', `/learn/manage/${data.draftCourseId}`, R, 'The course editor with modules and exam questions for a draft course.', { max: 1200 });
    });
  });
}

async function nouScreens(browser: Browser) {
  await session(browser, 'nou', async (page) => {
    const R = 'nou';
    await step('30 nou dashboard', async () => { await go(page, '/nou-dashboard'); await snap(page, 30, 'nou_dashboard_overview', '/nou-dashboard', R, 'The National Ozone Unit dashboard with compliance figures for the programme.', { max: 1300 }); });
    await step('31 nou applications', async () => { await go(page, '/nou/applications'); await snap(page, 31, 'nou_registration_approvals_list', '/nou/applications', R, 'Registrations that HEVACRAZ has recommended and that now wait for the NOU decision.', { max: 1000 }); });
    await step('32 nou review modal', async () => {
      await go(page, '/nou/applications');
      await page.locator('main ul li button, main table tbody tr').first().click();
      const dialog = page.getByRole('dialog').last();
      await dialog.waitFor();
      await dialog.getByRole('button', { name: /^Review$/ }).click();
      await dialog.getByRole('button', { name: 'Next', exact: true }).click();
      for (const label of await dialog.locator('label').all()) await label.click();
      await dialog.getByRole('button', { name: 'Next', exact: true }).click();
      await dialog.getByRole('radio').first().click();
      await dialog.locator('#review-reason').fill('Documents checked and match the application.');
      await snap(page, 32, 'nou_review_modal_final_decision', '/nou/applications', R, 'The final step of the review where the NOU officer records an approve or reject decision.', { keep: true });
    });
    await step('33 nou reorders', async () => { await go(page, '/suppliers/approvals'); await snap(page, 33, 'nou_reorder_approvals_list', '/suppliers/approvals', R, 'Gas reorder requests waiting for the NOU stage of approval.', { max: 1000 }); });
  });
}

async function adminScreens(browser: Browser, data: Data) {
  await session(browser, 'admin', async (page) => {
    const R = 'admin';
    await step('34 admin dashboard', async () => { await go(page, '/dashboard'); await snap(page, 34, 'admin_dashboard_overview', '/dashboard', R, 'The administrator dashboard with registry totals and items that need attention.', { max: 1300 }); });
    await step('35 applications drawer', async () => {
      await go(page, '/admin/applications');
      await page.getByRole('tab', { name: /Technicians/ }).click();
      await page.waitForTimeout(600);
      await page.locator('main ul li button').first().click();
      const dialog = page.getByRole('dialog').last();
      await dialog.waitFor();
      await dialog.getByRole('button', { name: /^Review$/ }).click();
      await page.waitForTimeout(500);
      await snap(page, 35, 'admin_applications_review_step1', '/admin/applications', R, 'Registration applications with the three step review open on its first step.', { keep: true });
    });
    await step('36 registry list', async () => {
      await go(page, '/technician-registry');
      await page.locator('table tbody tr').first().waitFor();
      await snap(page, 36, 'admin_technician_registry_list', '/technician-registry', R, 'The technician registry in list view with status and expiry dates.', { max: 1000 });
    });
    await step('37 technician profile', async () => {
      await go(page, `/technician-registry/${data.technicianRegistryId}`);
      const panel = page.getByTestId('panel-certificate');
      await panel.waitFor();
      await snap(page, 37, 'admin_technician_profile_national_certificate', `/technician-registry/${data.technicianRegistryId}`, R, 'A technician profile scrolled to the National Certificate and ID card panel.', { max: 900, scrollTo: page.getByText('Each document has its own number and QR code').locator('xpath=..') });
    });
    await step('38 supplier compliance', async () => { await go(page, '/admin/supplier-compliance'); await page.locator('main').getByRole('button', { name: /^Review\b/ }).first().click(); await page.getByRole('dialog').waitFor(); await snap(page, 38, 'admin_supplier_compliance_review', '/admin/supplier-compliance', R, 'A supplier compliance certificate request open for administrator review.', { keep: true }); });
    await step('39 trainings', async () => { await go(page, '/admin/trainings'); await snap(page, 39, 'admin_training_approvals', '/admin/trainings', R, 'Training sessions submitted by trainers that wait for approval.', { max: 1000 }); });
    await step('40 reporting', async () => { await go(page, '/admin/reporting'); await snap(page, 40, 'admin_reporting_panel', '/admin/reporting', R, 'The reporting panel with registry and refrigerant figures and the export button.', { max: 660 }); });
    await step('41 audit trail', async () => { await go(page, '/admin/audit-trail'); await snap(page, 41, 'admin_audit_trail', '/admin/audit-trail', R, 'The audit trail listing who changed what and when.', { max: 1000 }); });
    await step('42 invites', async () => { await go(page, '/admin/invites'); await snap(page, 42, 'admin_invites', '/admin/invites', R, 'Invites that administrators have sent, with their role and expiry.', { max: 1000 }); });
  });
}

// ---------------------------------------------------------------- run

function writeIndex() {
  index.sort((a, b) => a.file.localeCompare(b.file, undefined, { numeric: true }));
  const rows = index.map((e) => `| ${e.num} | ${e.file} | \`${e.route}\` | ${e.role} | ${e.caption} |`);
  writeFileSync(`${OUT}/INDEX.md`, [
    '# Documentation screens', '',
    `${index.length} screenshots from a production build with fake data, made by capture_screens.ts.`, '',
    '| No | File | Route | Role | Caption |', '|---|---|---|---|---|', ...rows, '',
  ].join('\n'));
}

/**
 * Issues a National Certificate and an ID card for the seeded technician through the admin API (once), then renders
 * both PDFs to PNG with macOS Quick Look. The app only draws the QR codes inside these PDFs, so the PDF is the screen.
 */
async function nationalDocuments(browser: Browser, data: Data) {
  const ctx = await context(browser, DESKTOP, 'admin');
  const dir = mkdtempSync(join(tmpdir(), 'docshots-'));
  try {
    const url = `/api/technicians/${data.technicianRegistryId}/national-certificate`;
    const state = await (await ctx.request.get(url)).json();
    if (!JSON.stringify(state).includes('HEVACRAZ-NC-')) {
      for (const kind of ['certificate', 'id_card']) {
        const res = await ctx.request.post(url, { data: { kind } });
        if (!res.ok()) throw new Error(`could not issue ${kind}: ${res.status()}`);
      }
    }
    for (const [num, kind, slug, caption] of [
      ['21b', 'certificate', 'technician_national_certificate_qr', 'The National Certificate of Competency PDF with its QR code for public verification. Shown on the technician profile as a download, and drawn from the stored record.'],
      ['21c', 'id_card', 'technician_national_id_card', 'The technician ID card PDF, front side, with the serial that is verified through the public page.'],
    ] as const) {
      const pdf = await ctx.request.get(`${url}/pdf?kind=${kind}`);
      if (!pdf.ok()) throw new Error(`could not download the ${kind} PDF: ${pdf.status()}`);
      writeFileSync(`${dir}/${kind}.pdf`, await pdf.body());
      execFileSync('qlmanage', ['-t', '-s', '1400', '-o', dir, `${dir}/${kind}.pdf`], { stdio: 'ignore' });
      copyFileSync(`${dir}/${kind}.pdf.png`, `${OUT}/${num}_${slug}.png`);
      index.push({ num, file: `${num}_${slug}.png`, route: `/api/technicians/{id}/national-certificate/pdf?kind=${kind}`, role: 'technician', caption });
      console.log(`  ok ${num}_${slug}.png`);
    }
  } catch (err) {
    failures.push({ screen: '21 national documents', reason: (err instanceof Error ? err.message : String(err)).split('\n')[0] });
  } finally { await ctx.close(); rmSync(dir, { recursive: true, force: true }); }
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  if (ONLY.length === 0) for (const f of readdirSync(OUT)) rmSync(`${OUT}/${f}`, { recursive: true, force: true });
  const data = await topUp(DB_URL);
  const browser = await chromium.launch();
  try {
    await nationalDocuments(browser, data);
    if (wants('public')) await publicScreens(browser);
    if (wants('technician')) await technicianScreens(browser, data);
    if (wants('other')) await studentSupplierTrainer(browser, data);
    if (wants('nou')) await nouScreens(browser);
    if (wants('admin')) await adminScreens(browser, data);
  } finally {
    writeIndex();
    await browser.close();
  }
  console.log(`\n${index.length} screenshots in ${OUT}/, ${failures.length} step(s) failed.`);
  for (const f of failures) console.log(`  - ${f.screen}: ${f.reason}`);
}

main().catch((err) => { console.error(err); process.exit(1); });
