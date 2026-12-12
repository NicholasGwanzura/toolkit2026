import { test, expect } from '@playwright/test';
import { loginViaApi } from './helpers';
import { TECHNICIANS, USERS } from './users';

interface Issued { id: string; certificateNumber: string; verificationToken: string; kind: string; status: string }

async function technicianId(request: import('@playwright/test').APIRequestContext, registrationNumber: string) {
  const res = await request.get(`/api/public/technicians?q=${encodeURIComponent(registrationNumber)}`);
  const [row] = await res.json() as Array<{ id: string }>;
  return row.id;
}

const qrLink = (c: Issued) => `/verify-technician?mode=certificate&q=${c.certificateNumber}&token=${c.verificationToken}`;

test.describe('national certificate and ID card', () => {
  test('admin issues a certificate in the app, its QR link verifies as VALID, a reissue replaces it, revoking shows REVOKED', async ({ page, browser }) => {
    const target = TECHNICIANS[1];
    await loginViaApi(page, USERS.orgAdmin.email);
    const id = await technicianId(page.request, target.registrationNumber);

    // Issue from the profile page.
    await page.goto(`/technician-registry/${id}`);
    const panel = page.getByTestId('panel-certificate');
    await expect(panel.getByText('None issued yet.')).toBeVisible();
    await panel.getByRole('button', { name: 'Issue', exact: true }).click();
    await expect(panel.getByText(/^HEVACRAZ-NC-\d{4}-\d{6}$/)).toBeVisible();

    const state = await (await page.request.get(`/api/technicians/${id}/national-certificate`)).json() as { certificate: { current: Issued } };
    const first = state.certificate.current;
    expect(first.certificateNumber).toMatch(/^HEVACRAZ-NC-\d{4}-\d{6}$/);
    expect(first.verificationToken).toMatch(/^[A-Za-z0-9_-]{43}$/);

    // The PDF comes from the stored record.
    const pdf = await page.request.get(`/api/technicians/${id}/national-certificate/pdf?kind=certificate`);
    expect(pdf.status()).toBe(200);
    expect(pdf.headers()['content-type']).toContain('application/pdf');
    expect(pdf.headers()['content-disposition']).toContain(first.certificateNumber);
    expect((await pdf.body()).subarray(0, 4).toString()).toBe('%PDF');

    // The QR link verifies without signing in.
    const anon = await (await browser.newContext()).newPage();
    await anon.goto(qrLink(first));
    await expect(anon.getByText('VALID', { exact: true })).toBeVisible();
    await expect(anon.getByText(target.name).first()).toBeVisible();
    await expect(anon.getByLabel('Verification Token')).toHaveCount(0);

    // A wrong token never verifies.
    await anon.goto(`/verify-technician?mode=certificate&q=${first.certificateNumber}&token=wrong-token`);
    await expect(anon.getByText('NOT FOUND', { exact: true })).toBeVisible();

    // Reissue: the old number now says it was replaced.
    await page.reload();
    await panel.getByRole('button', { name: 'Reissue', exact: true }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Reissue', exact: true }).click();
    await expect.poll(async () => {
      const s = await (await page.request.get(`/api/technicians/${id}/national-certificate`)).json() as { certificate: { current: Issued; history: Issued[] } };
      return s.certificate.current.certificateNumber;
    }).not.toBe(first.certificateNumber);
    const after = await (await page.request.get(`/api/technicians/${id}/national-certificate`)).json() as { certificate: { current: Issued; history: Issued[] } };
    const second = after.certificate.current;
    expect(after.certificate.history.map((h) => h.certificateNumber)).toContain(first.certificateNumber);
    await anon.goto(qrLink(first));
    await expect(anon.getByText('REPLACED', { exact: true })).toBeVisible();
    await expect(anon.getByText('Replaced by a newer certificate.')).toBeVisible();
    await anon.goto(qrLink(second));
    await expect(anon.getByText('VALID', { exact: true })).toBeVisible();

    // Revoke the current one (admin only, reason required, idempotent).
    expect((await page.request.post(`/api/national-certificates/${second.id}/revoke`, { data: { reason: '' } })).status()).toBe(400);
    await page.reload();
    await panel.getByRole('button', { name: 'Revoke', exact: true }).click();
    await page.getByLabel(/Reason/).fill('Issued in error');
    await page.getByRole('button', { name: 'Revoke Certificate', exact: true }).click();
    await expect(panel.getByText('Revoked', { exact: true }).first()).toBeVisible();
    const again = await (await page.request.post(`/api/national-certificates/${second.id}/revoke`, { data: { reason: 'Other' } })).json() as { revokedReason: string };
    expect(again.revokedReason).toBe('Issued in error');

    await anon.goto(qrLink(second));
    await expect(anon.getByText('REVOKED', { exact: true })).toBeVisible();
    await expect(anon.getByText('Issued in error').first()).toBeVisible();
    // A revoked certificate can no longer be downloaded or emailed.
    expect((await page.request.get(`/api/technicians/${id}/national-certificate/pdf?kind=certificate`)).status()).toBe(409);
    await anon.context().close();
  });

  test('an ID card is issued with a serial, downloads as a two-page PDF, and a suspended holder is blocked and not valid', async ({ page, browser }) => {
    const target = TECHNICIANS[2];
    await loginViaApi(page, USERS.orgAdmin.email);
    const id = await technicianId(page.request, target.registrationNumber);

    const issued = await page.request.post(`/api/technicians/${id}/national-certificate`, { data: { kind: 'id_card' } });
    expect(issued.status()).toBe(201);
    const card = await issued.json() as Issued;
    expect(card.certificateNumber).toMatch(/^HEVACRAZ-ID-\d{4}-\d{6}$/);

    const pdf = await page.request.get(`/api/technicians/${id}/national-certificate/pdf?kind=id_card`);
    expect(pdf.status()).toBe(200);
    expect((await pdf.body()).toString('latin1').match(/\/Type\s*\/Page[^s]/g)?.length).toBe(2);

    const anon = await (await browser.newContext()).newPage();
    await anon.goto(qrLink(card));
    await expect(anon.getByText('VALID', { exact: true })).toBeVisible();

    // Suspend the holder: the card stops verifying, cannot be downloaded, and nothing new can be issued.
    expect((await page.request.patch(`/api/technicians/${id}`, { data: { status: 'suspended' } })).ok()).toBeTruthy();
    try {
      await anon.goto(qrLink(card));
      await expect(anon.getByText('SUSPENDED', { exact: true })).toBeVisible();
      const blocked = await page.request.get(`/api/technicians/${id}/national-certificate/pdf?kind=id_card`);
      expect(blocked.status()).toBe(409);
      expect((await blocked.json() as { error: string }).error).toMatch(/suspended/i);
      expect((await page.request.post(`/api/technicians/${id}/national-certificate`, { data: { kind: 'certificate' } })).status()).toBe(409);
    } finally {
      await page.request.patch(`/api/technicians/${id}`, { data: { status: 'active' } });
      await anon.context().close();
    }
  });

  test('only the right people can issue, revoke or send, and send-certificate refuses an invented certificate', async ({ page, request }) => {
    const id = await technicianId(request, TECHNICIANS[3].registrationNumber);
    expect((await request.post(`/api/technicians/${id}/national-certificate`, { data: { kind: 'certificate' } })).status()).toBe(401);

    await loginViaApi(page, USERS.vendor.email);
    expect((await page.request.post(`/api/technicians/${id}/national-certificate`, { data: { kind: 'certificate' } })).status()).toBe(403);

    await loginViaApi(page, USERS.trainer.email);
    const issued = await page.request.post(`/api/technicians/${id}/national-certificate`, { data: { kind: 'certificate' } });
    expect(issued.status()).toBe(201);
    const cert = await issued.json() as Issued;
    // A trainer may issue but not revoke.
    expect((await page.request.post(`/api/national-certificates/${cert.id}/revoke`, { data: { reason: 'x' } })).status()).toBe(403);
    // Whatever the client sends, only this technician's current certificate can be emailed.
    const forged = await page.request.post(`/api/technicians/${id}/send-certificate`, { data: { certificateNumber: 'HEVACRAZ-NC-2026-999999', pdfBase64: 'JVBERi0=' } });
    expect(forged.status()).toBe(409);
  });
});
