import { beforeEach, describe, expect, it, vi } from 'vitest';

// A tiny stand-in for drizzle: every query chain resolves to the next queued result and records
// what was set/inserted, so the issue rules can be checked without a database.
const state = vi.hoisted(() => ({
  selects: [] as unknown[][],
  txSelects: [] as unknown[][],
  updates: [] as Array<{ set: Record<string, unknown>; returning: unknown[] }>,
  updateReturns: [] as unknown[][],
  inserted: [] as Array<Record<string, unknown>>,
  audits: [] as Array<Record<string, unknown>>,
}));

function chain(queue: () => unknown[] | undefined) {
  const c: Record<string, unknown> = {};
  for (const m of ['from', 'where', 'limit', 'orderBy']) c[m] = () => c;
  c.then = (resolve: (v: unknown) => unknown) => resolve(queue() ?? []);
  return c;
}

vi.mock('@/db/client', () => {
  const tx = {
    execute: async () => undefined,
    select: () => chain(() => state.txSelects.shift()),
    update: () => {
      const entry = { set: {} as Record<string, unknown>, returning: [] as unknown[] };
      state.updates.push(entry);
      const c: Record<string, unknown> = {};
      c.set = (v: Record<string, unknown>) => { entry.set = v; return c; };
      c.where = () => c;
      c.returning = () => { entry.returning = state.updateReturns.shift() ?? []; return Promise.resolve(entry.returning); };
      c.then = (resolve: (v: unknown) => unknown) => resolve(undefined);
      return c;
    },
    insert: () => ({
      values: (v: Record<string, unknown>) => ({
        returning: async () => { state.inserted.push(v); return [{ id: 'new-id', ...v, issuedAt: v.issuedAt }]; },
      }),
    }),
  };
  return {
    db: {
      select: () => chain(() => state.selects.shift()),
      update: tx.update,
      transaction: async (cb: (t: typeof tx) => unknown) => cb(tx),
    },
  };
});
vi.mock('@/lib/server/audit', () => ({ recordAuditEvent: async (e: Record<string, unknown>) => { state.audits.push(e); } }));

import { IssueBlockedError, issueNationalCertificate, revokeNationalCertificate } from './national-certificates';

const NOW = new Date('2026-12-12T10:00:00Z');
const technician = {
  id: 'tech-1', name: 'Tendai Moyo', registrationNumber: 'ZIM/TECH/2026/001', specialization: 'Commercial Refrigeration',
  status: 'active', expiryDate: '2027-06-01', certifications: [{ name: 'Class A', status: 'valid', expiryDate: '2028-01-01' }, { name: 'Old', status: 'expired' }],
};

beforeEach(() => {
  state.selects.length = 0; state.txSelects.length = 0; state.updates.length = 0;
  state.updateReturns.length = 0; state.inserted.length = 0; state.audits.length = 0;
});

describe('issueNationalCertificate', () => {
  it('is blocked for a suspended technician and writes nothing', async () => {
    state.selects.push([{ ...technician, status: 'suspended' }]);
    await expect(issueNationalCertificate({ technicianId: 'tech-1', kind: 'certificate', issuedBy: 'Admin', now: NOW })).rejects.toThrow(IssueBlockedError);
    expect(state.inserted).toHaveLength(0);
    expect(state.updates).toHaveLength(0);
  });

  it('is blocked once the registration has expired', async () => {
    state.selects.push([{ ...technician, expiryDate: '2026-12-01' }]);
    await expect(issueNationalCertificate({ technicianId: 'tech-1', kind: 'id_card', issuedBy: 'Admin', now: NOW })).rejects.toMatchObject({ status: 409 });
    expect(state.inserted).toHaveLength(0);
  });

  it('reports an unknown technician', async () => {
    state.selects.push([]);
    await expect(issueNationalCertificate({ technicianId: 'x', kind: 'certificate', issuedBy: 'Admin', now: NOW })).rejects.toMatchObject({ status: 404 });
  });

  it('issues the first certificate with a server number, a fresh token and the registration expiry', async () => {
    state.selects.push([technician]);
    state.txSelects.push([{ number: 'HEVACRAZ-NC-2026-000004' }]);
    state.updateReturns.push([]); // nothing to supersede
    const row = await issueNationalCertificate({ technicianId: 'tech-1', kind: 'certificate', issuedBy: 'Admin Anesu', issuedByRole: 'org_admin', now: NOW });
    expect(row.certificateNumber).toBe('HEVACRAZ-NC-2026-000005');
    const [values] = state.inserted;
    expect(values.verificationToken).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect((values.expiresAt as Date).toISOString()).toBe('2027-06-01T21:59:59.999Z');
    expect(values.issuedAt).toEqual(NOW);
    expect(values.licenceClasses).toEqual(['Class A']);
    expect(state.audits[0]).toMatchObject({ action: 'national_certificate_issued', performedBy: 'Admin Anesu' });
  });

  it('a reissue retires the current one first, then links it to the new one', async () => {
    state.selects.push([technician]);
    state.txSelects.push([{ number: 'HEVACRAZ-NC-2026-000001' }]);
    state.updateReturns.push([{ id: 'old-id' }]);
    const row = await issueNationalCertificate({ technicianId: 'tech-1', kind: 'certificate', issuedBy: 'Admin', now: NOW });
    expect(row.certificateNumber).toBe('HEVACRAZ-NC-2026-000002');
    expect(state.updates[0].set).toEqual({ supersededAt: NOW });
    expect(state.updates[1].set).toEqual({ supersededBy: 'new-id' });
    expect(state.audits[0]).toMatchObject({ action: 'national_certificate_reissued' });
  });
});

describe('revokeNationalCertificate', () => {
  it('is idempotent: a second revocation keeps the first reason', async () => {
    const revokedAt = new Date('2026-12-01T00:00:00Z');
    state.selects.push([{ id: 'c1', revokedAt, revokedReason: 'First reason', certificateNumber: 'N' }]);
    const result = await revokeNationalCertificate({ id: 'c1', reason: 'Other', revokedBy: 'Admin' });
    expect(result?.alreadyRevoked).toBe(true);
    expect(result?.row.revokedReason).toBe('First reason');
    expect(state.updates).toHaveLength(0);
    expect(state.audits).toHaveLength(0);
  });

  it('revokes and audits the first time', async () => {
    state.selects.push([{ id: 'c1', revokedAt: null, certificateNumber: 'HEVACRAZ-NC-2026-000001' }]);
    state.updateReturns.push([{ id: 'c1', certificateNumber: 'HEVACRAZ-NC-2026-000001', revokedAt: NOW, revokedReason: 'Issued in error' }]);
    const result = await revokeNationalCertificate({ id: 'c1', reason: 'Issued in error', revokedBy: 'Admin', revokedByRole: 'org_admin' });
    expect(result?.alreadyRevoked).toBe(false);
    expect(state.updates[0].set).toMatchObject({ revokedReason: 'Issued in error', revokedBy: 'Admin' });
    expect(state.audits[0]).toMatchObject({ action: 'national_certificate_revoked', entityId: 'c1' });
  });

  it('returns null for an unknown id', async () => {
    state.selects.push([]);
    expect(await revokeNationalCertificate({ id: 'nope', reason: 'x', revokedBy: 'A' })).toBeNull();
  });
});
