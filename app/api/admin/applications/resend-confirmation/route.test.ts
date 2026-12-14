import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  role: 'org_admin' as string,
  application: undefined as Record<string, unknown> | undefined,
  resendOk: true,
  allowed: true,
  resent: [] as string[],
  audits: [] as Array<Record<string, unknown>>,
}));

vi.mock('@/lib/server/auth', () => ({
  requireRole: async (_req: Request, roles: string[]) => {
    if (!roles.includes(state.role)) throw new Response('Forbidden', { status: 403 });
    return { id: 'u', role: state.role, name: 'Admin', email: 'a@x' };
  },
}));
vi.mock('@/lib/server/rate-limit', () => ({ checkRateLimit: async () => state.allowed }));
vi.mock('@/lib/server/audit', () => ({ recordAuditEventSafe: async (a: Record<string, unknown>) => { state.audits.push(a); } }));
vi.mock('@/lib/server/application-flow', () => ({
  describeApplication: async () => state.application,
  resendApplicantVerification: async (_t: string, id: string) => { if (state.resendOk) state.resent.push(id); return state.resendOk; },
}));

import { POST } from './route';

const ID = '11111111-1111-4111-8111-111111111111';
const call = (body: unknown) => POST(new Request('http://x', { method: 'POST', body: JSON.stringify(body) }));

beforeEach(() => {
  state.role = 'org_admin';
  state.application = { email: 'mildred@example.test', status: 'submitted' };
  state.resendOk = true;
  state.allowed = true;
  state.resent.length = 0;
  state.audits.length = 0;
});

describe('resend confirmation email', () => {
  it('is admin only', async () => {
    state.role = 'trainer';
    const res = await call({ entityType: 'student_application', entityId: ID });
    expect(res.status).toBe(403);
    expect(state.resent).toHaveLength(0);
  });

  it('rejects an unknown application type or a malformed id', async () => {
    expect((await call({ entityType: 'user', entityId: ID })).status).toBe(400);
    expect((await call({ entityType: 'student_application', entityId: 'nope' })).status).toBe(400);
  });

  it('sends a fresh link and records who did it', async () => {
    const res = await call({ entityType: 'student_application', entityId: ID });
    expect(res.status).toBe(200);
    expect(state.resent).toEqual([ID]);
    expect(state.audits[0]).toMatchObject({ entityType: 'student_application', entityId: ID, action: 'confirmation_resent', performedBy: 'Admin' });
  });

  it('refuses when the email is already confirmed or the application is closed', async () => {
    state.resendOk = false;
    const res = await call({ entityType: 'student_application', entityId: ID });
    expect(res.status).toBe(409);
    expect(state.audits).toHaveLength(0);
  });

  it('returns 404 for a missing application and 429 when rate limited', async () => {
    state.application = undefined;
    expect((await call({ entityType: 'student_application', entityId: ID })).status).toBe(404);
    state.allowed = false;
    expect((await call({ entityType: 'student_application', entityId: ID })).status).toBe(429);
  });
});
