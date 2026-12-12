import { beforeEach, describe, expect, it, vi } from 'vitest';

const id = '00000000-0000-4000-8000-000000000001';
const state = { row: { id, supplierEmail: 'me@example.test', invoiceNumber: 'INV-1', reportedToNou: false }, updates: [] as unknown[] };

vi.mock('@/db/client', () => ({
  db: {
    select: () => ({ from: () => ({ where: () => ({ limit: async () => [state.row] }) }) }),
    update: () => ({ set: (v: unknown) => ({ where: async () => { state.updates.push(v); } }) }),
  },
}));
vi.mock('@/lib/server/auth', () => ({ requireRole: async () => ({ id: 's1', name: 'Me', email: 'me@example.test', role: 'vendor' }) }));
vi.mock('@/lib/server/supplier-access', () => ({
  requireApprovedSupplier: async () => ({ id: 's1', name: 'Me', email: 'me@example.test', role: 'vendor' }),
}));
vi.mock('@/lib/server/audit', () => ({ recordAuditEventSafe: async () => {} }));

import { PATCH } from '@/app/api/supplier-ledger/[id]/route';

const call = (body: unknown) => PATCH(
  new Request(`http://localhost/api/supplier-ledger/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  { params: Promise.resolve({ id }) },
);

describe('mark a ledger entry as filed', () => {
  beforeEach(() => { state.updates = []; state.row.supplierEmail = 'me@example.test'; state.row.reportedToNou = false; });

  it('files the supplier’s own entry', async () => {
    expect((await call({ reportedToNou: true })).status).toBe(200);
    expect(state.updates).toEqual([{ reportedToNou: true }]);
  });
  it('cannot be used to un-file or edit anything else', async () => {
    expect((await call({ reportedToNou: false })).status).toBe(400);
    expect((await call({ quantityKg: 1 })).status).toBe(400);
    expect(state.updates).toEqual([]);
  });
  it('hides another supplier’s entry', async () => {
    state.row.supplierEmail = 'other@example.test';
    expect((await call({ reportedToNou: true })).status).toBe(404);
    expect(state.updates).toEqual([]);
  });
});
