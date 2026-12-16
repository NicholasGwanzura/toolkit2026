import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  role: 'org_admin' as string,
  row: undefined as Record<string, unknown> | undefined,
  docs: 0,
  provisioned: 0,
}));

vi.mock('@/lib/server/auth', () => ({
  requireRole: async (_req: Request, roles: string[]) => {
    if (!roles.includes(state.role)) throw new Response('Forbidden', { status: 403 });
    return { id: 'u', role: state.role, name: 'Admin', email: 'a@x' };
  },
}));
vi.mock('@/db/client', () => {
  const chain = (result: () => unknown[]) => {
    const q: Record<string, unknown> = {};
    q.from = () => q; q.where = () => q; q.set = () => q; q.returning = () => Promise.resolve(result());
    q.limit = () => Promise.resolve(result());
    q.then = (resolve: (v: unknown) => void) => resolve(result());
    return q;
  };
  return { db: {
    select: (cols?: unknown) => chain(() => (cols ? [{ total: state.docs }] : state.row ? [state.row] : [])),
    update: () => chain(() => [{ id: 's1', status: 'approved' }]),
  } };
});
vi.mock('@/lib/server/provision-user', () => ({
  provisionUserFromApplication: async () => { state.provisioned += 1; },
  ProvisionConflictError: class extends Error {},
}));
vi.mock('@/lib/server/application-flow', () => ({
  reviewBlockedReason: async () => null,
  afterApplicationApproved: async () => undefined,
}));

import { POST } from './route';

const call = () => POST(new Request('http://x', { method: 'POST' }), { params: Promise.resolve({ id: 's1' }) });

beforeEach(() => {
  state.role = 'org_admin';
  state.docs = 0;
  state.provisioned = 0;
  state.row = { id: 's1', firstName: 'A', lastName: 'B', email: 'a@b.test', status: 'submitted', passwordHash: 'h', idDocumentName: null, surveyData: {} };
});

describe('approve a student application', () => {
  it('is HEVACRAZ only: a NOU officer gets 403', async () => {
    state.role = 'nou_officer';
    expect((await call()).status).toBe(403);
    expect(state.provisioned).toBe(0);
  });

  it('refuses when no student ID is on file', async () => {
    const res = await call();
    expect(res.status).toBe(409);
    expect(((await res.json()) as { error: string }).error).toMatch(/student ID/);
    expect(state.provisioned).toBe(0);
  });

  it('approves once an ID is on file', async () => {
    state.row!.idDocumentName = 'id.pdf';
    expect((await call()).status).toBe(200);
    expect(state.provisioned).toBe(1);
  });
});
