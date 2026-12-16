import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({ row: undefined as Record<string, unknown> | undefined, approved: 0 }));

vi.mock('@/lib/server/auth', () => ({
  requireRole: async () => ({ id: 'a', role: 'org_admin', name: 'Admin', email: 'a@x' }),
}));
vi.mock('@/db/client', () => {
  const chain = (result: () => unknown[]) => {
    const q: Record<string, unknown> = {};
    q.from = () => q; q.where = () => q; q.set = () => q; q.returning = () => Promise.resolve(result());
    q.limit = () => Promise.resolve(result());
    return q;
  };
  return { db: {
    select: () => chain(() => (state.row ? [state.row] : [])),
    transaction: async () => { state.approved += 1; return { ...state.row, status: 'approved', technicianId: 't', location: 'Site' }; },
  } };
});
vi.mock('@/lib/server/notifications', () => ({ notifyUser: async () => undefined }));
vi.mock('@/lib/server/audit', () => ({ recordAuditEventSafe: async () => undefined }));

import { POST } from './route';

const call = () => POST(
  new Request('http://x', { method: 'POST', body: JSON.stringify({ reason: 'Checked the evidence and it is complete.' }) }),
  { params: Promise.resolve({ id: 'c1' }) },
);

beforeEach(() => {
  state.approved = 0;
  state.row = {
    id: 'c1', status: 'submitted', complianceCheck: true, sector: 'commercial', certificateNumber: 'COC-1', verificationToken: null,
    installationId: null, evidenceImages: [], checklistSnapshot: null, submittedAt: new Date(), createdAt: new Date(),
  };
});

describe('approve a CoC request', () => {
  it('refuses a domestic installation', async () => {
    state.row!.sector = 'domestic';
    const res = await call();
    expect(res.status).toBe(400);
    expect(((await res.json()) as { error: string }).error).toMatch(/commercial and industrial/);
    expect(state.approved).toBe(0);
  });

  it('refuses an installation with no sector', async () => {
    state.row!.sector = null;
    expect((await call()).status).toBe(400);
    expect(state.approved).toBe(0);
  });

  it('approves a commercial installation', async () => {
    expect((await call()).status).toBe(200);
    expect(state.approved).toBe(1);
  });
});
