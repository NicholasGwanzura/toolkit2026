import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  technician: undefined as Record<string, unknown> | undefined,
  current: null as Record<string, unknown> | null,
  sent: [] as Array<Record<string, unknown>>,
}));

vi.mock('@/lib/server/auth', () => ({ requireRole: async () => ({ id: 'u', role: 'trainer', name: 'T', email: 't@x' }) }));
vi.mock('@/db/client', () => ({
  db: { select: () => { const c: Record<string, unknown> = {}; for (const m of ['from', 'where']) c[m] = () => c; c.limit = async () => (state.technician ? [state.technician] : []); return c; } },
}));
vi.mock('@/lib/server/national-certificates', () => ({ getCurrentAndHistory: async () => ({ current: state.current, history: [] }) }));
vi.mock('@/lib/server/national-certificate-pdf', () => ({ renderCertificatePdf: async () => Buffer.from('PDF') }));
vi.mock('@/lib/server/email', () => ({ sendCertificateEmail: async (input: Record<string, unknown>) => { state.sent.push(input); return { sent: true }; } }));

import { POST } from './route';

const ID = '11111111-1111-4111-8111-111111111111';
const call = (body: unknown) => POST(new Request('http://x', { method: 'POST', body: JSON.stringify(body) }), { params: Promise.resolve({ id: ID }) });
const stored = { certificateNumber: 'HEVACRAZ-NC-2026-000001', verificationToken: 'tok', expiresAt: new Date('2027-06-01T21:59:59Z'), revokedAt: null, supersededAt: null };

beforeEach(() => {
  state.sent.length = 0;
  state.technician = { id: ID, name: 'Tendai Moyo', email: 'tendai@example.test', status: 'active', expiryDate: '2099-01-01' };
  state.current = { ...stored };
});

describe('send-certificate', () => {
  it('rejects a certificate number that is not this technician’s current one', async () => {
    const res = await call({ certificateNumber: 'HEVACRAZ-NC-2026-000999', pdfBase64: 'FORGED' });
    expect(res.status).toBe(409);
    expect(state.sent).toHaveLength(0);
  });

  it('rejects an invented number when the technician has no certificate', async () => {
    state.current = null;
    const res = await call({ certificateNumber: 'ANYTHING', pdfBase64: 'FORGED' });
    expect(res.status).toBe(409);
    expect(state.sent).toHaveLength(0);
  });

  it('refuses a revoked current certificate', async () => {
    state.current = { ...stored, revokedAt: new Date() };
    expect((await call({})).status).toBe(409);
    expect(state.sent).toHaveLength(0);
  });

  it('refuses a suspended technician', async () => {
    state.technician = { ...state.technician, status: 'suspended' };
    expect((await call({})).status).toBe(409);
  });

  it('sends the server-drawn PDF and ignores any client-supplied one', async () => {
    const res = await call({ certificateNumber: stored.certificateNumber, pdfBase64: 'FORGED' });
    expect(res.status).toBe(200);
    expect(state.sent).toHaveLength(1);
    const [mail] = state.sent;
    expect(mail.pdfBase64).toBe(Buffer.from('PDF').toString('base64'));
    expect(mail.certificateNumber).toBe(stored.certificateNumber);
    expect(String(mail.verifyUrl)).toContain('/verify-technician?mode=certificate&q=HEVACRAZ-NC-2026-000001&token=tok');
    expect(mail.validUntil).toBe('1 June 2027');
  });
});
