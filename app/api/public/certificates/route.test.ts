import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  national: [] as Array<Record<string, unknown>>,
  holder: { status: 'active', expiryDate: '2099-01-01' } as Record<string, unknown> | undefined,
  failed: 0,
}));

vi.mock('@/lib/server/rate-limit', () => ({
  publicLookupLimit: async () => null,
  failedLookupBlocked: async () => null,
  recordFailedLookup: async () => { state.failed += 1; },
}));
vi.mock('@/db/client', () => ({
  db: {
    select: (fields?: unknown) => {
      const c: Record<string, unknown> = {};
      for (const m of ['from', 'where']) c[m] = () => c;
      c.limit = async () => (fields ? (state.holder ? [state.holder] : []) : state.national);
      return c;
    },
  },
}));

import { GET } from './route';

const row = {
  id: 'c1', kind: 'certificate', technicianId: 't1', certificateNumber: 'HEVACRAZ-NC-2026-000001', verificationToken: 'secret-token',
  holderName: 'Tendai Moyo', registrationNumber: 'ZIM/TECH/2026/001', scope: 'RAC', licenceClasses: ['Class A'],
  issuedAt: new Date('2026-12-01T08:00:00Z'), expiresAt: new Date('2099-01-01T21:59:59Z'),
  revokedAt: null, revokedReason: null, supersededAt: null,
};
const get = async (q: string, token: string) => {
  const res = await GET(new Request(`http://x/api/public/certificates?q=${q}&token=${token}`));
  return { status: res.status, body: await res.json() as Array<Record<string, unknown>> };
};

beforeEach(() => { state.national = [{ ...row }]; state.holder = { status: 'active', expiryDate: '2099-01-01' }; state.failed = 0; });

describe('public certificate lookup for national certificates', () => {
  it('returns a valid certificate for the right number and token', async () => {
    const { body } = await get('HEVACRAZ-NC-2026-000001', 'secret-token');
    expect(body[0]).toMatchObject({ status: 'valid', kind: 'certificate', technicianName: 'Tendai Moyo', registrationNumber: 'ZIM/TECH/2026/001' });
  });

  it('returns nothing, and counts a failed lookup, for a wrong token', async () => {
    const { body } = await get('HEVACRAZ-NC-2026-000001', 'guess');
    expect(body).toEqual([]);
    expect(state.failed).toBe(1);
  });

  it('checks a certificate by its exact number alone, without exposing the token or a share link', async () => {
    const res = await GET(new Request('http://x/api/public/certificates?q=hevacraz-nc-2026-000001'));
    const body = await res.json() as Array<Record<string, unknown>>;
    expect(res.status).toBe(200);
    expect(body[0]).toMatchObject({ status: 'valid', technicianName: 'Tendai Moyo', certificateNumber: 'HEVACRAZ-NC-2026-000001' });
    expect(body[0]).not.toHaveProperty('verificationToken');
    expect(body[0]).not.toHaveProperty('verificationUrl');
    expect(JSON.stringify(body)).not.toContain('secret-token');
  });

  it('still returns the token and link when the right token is supplied', async () => {
    expect((await get('HEVACRAZ-NC-2026-000001', 'secret-token')).body[0]).toMatchObject({ verificationToken: 'secret-token' });
  });

  it('rejects a missing number', async () => {
    expect((await GET(new Request('http://x/api/public/certificates'))).status).toBe(400);
  });

  it('returns nothing for an unknown number', async () => {
    state.national = [];
    expect((await get('HEVACRAZ-NC-2026-000777', 'secret-token')).body).toEqual([]);
  });

  it('reports revoked, replaced and expired states', async () => {
    state.national = [{ ...row, revokedAt: new Date('2026-12-05T00:00:00Z'), revokedReason: 'Error' }];
    expect((await get('HEVACRAZ-NC-2026-000001', 'secret-token')).body[0]).toMatchObject({ status: 'revoked', revokedReason: 'Error' });
    state.national = [{ ...row, supersededAt: new Date() }];
    expect((await get('HEVACRAZ-NC-2026-000001', 'secret-token')).body[0].status).toBe('superseded');
    state.national = [{ ...row, expiresAt: new Date('2020-01-01T00:00:00Z') }];
    expect((await get('HEVACRAZ-NC-2026-000001', 'secret-token')).body[0].status).toBe('expired');
  });

  it('carries the holder standing so a suspended holder can be shown as not valid', async () => {
    state.holder = { status: 'suspended', expiryDate: '2099-01-01' };
    expect((await get('HEVACRAZ-NC-2026-000001', 'secret-token')).body[0].holder).toEqual({ status: 'suspended', expiryDate: '2099-01-01' });
  });
});
