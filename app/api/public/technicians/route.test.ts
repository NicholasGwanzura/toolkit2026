import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  rows: [] as Array<Record<string, unknown>>,
  sectors: [] as Array<{ technicianId: string; sector: string | null }>,
  failed: 0,
  wheres: 0,
}));

vi.mock('@/lib/server/rate-limit', () => ({
  publicLookupLimit: async () => null,
  failedLookupBlocked: async () => null,
  recordFailedLookup: async () => { state.failed += 1; },
}));
vi.mock('@/db/client', () => ({
  db: {
    select: () => {
      const c: Record<string, unknown> = {};
      for (const m of ['from', 'orderBy']) c[m] = () => c;
      c.where = () => { state.wheres += 1; return c; };
      c.limit = async () => state.rows;
      return c;
    },
    selectDistinct: () => {
      const c: Record<string, unknown> = {};
      c.from = () => c;
      c.where = async () => state.sectors;
      return c;
    },
  },
}));

import { GET } from './route';

const row = {
  id: 't1', name: 'Tendai Moyo', registrationNumber: 'ZIM/TECH/2023/001', province: 'Harare', status: 'active',
  expiryDate: '2099-01-01', certifications: [],
};
const get = async (query: string) => {
  const res = await GET(new Request(`http://x/api/public/technicians?${query}`));
  return { status: res.status, body: await res.json() as Array<Record<string, unknown>> & { error?: string } };
};

beforeEach(() => { state.rows = [{ ...row }]; state.sectors = []; state.failed = 0; state.wheres = 0; });

describe('public technician lookup sector filter', () => {
  it('rejects a sector that is not domestic, commercial or industrial', async () => {
    const { status } = await get('mode=name&q=Tendai&sector=residential');
    expect(status).toBe(400);
  });

  it('still needs at least three characters of a name when a sector is given', async () => {
    const { status } = await get('mode=name&q=Te&sector=commercial');
    expect(status).toBe(400);
  });

  it('returns the technician with their distinct recorded sectors, in a fixed order', async () => {
    state.sectors = [
      { technicianId: 't1', sector: 'industrial' },
      { technicianId: 't1', sector: 'commercial' },
      { technicianId: 't1', sector: null },
    ];
    const { status, body } = await get('mode=name&q=Tendai&sector=commercial');
    expect(status).toBe(200);
    expect(body[0].sectors).toEqual(['commercial', 'industrial']);
  });

  it('returns an empty sector list when none are recorded, and counts a miss', async () => {
    expect((await get('mode=name&q=Tendai')).body[0].sectors).toEqual([]);
    state.rows = [];
    expect((await get('mode=name&q=Nobody&sector=domestic')).body).toEqual([]);
    expect(state.failed).toBe(1);
  });

  it('includes sectors for a registration lookup too', async () => {
    state.sectors = [{ technicianId: 't1', sector: 'domestic' }];
    expect((await get('q=ZIM/TECH/2023/001')).body[0].sectors).toEqual(['domestic']);
  });
});

describe('public technician lookup sub-sector and service filters', () => {
  it('rejects unknown sub-sector and service values', async () => {
    expect((await get('mode=name&q=Tendai&subSector=plumbing')).status).toBe(400);
    expect((await get('mode=name&q=Tendai&service=both')).status).toBe(400);
  });

  it('accepts every listed value and applies the filters on top of the name', async () => {
    const plain = await get('mode=name&q=Tendai');
    const plainWheres = state.wheres;
    expect(plain.status).toBe(200);
    state.wheres = 0;
    const { status, body } = await get('mode=name&q=Tendai&subSector=air-conditioning&service=installation');
    expect(status).toBe(200);
    expect(body[0].name).toBe('Tendai Moyo');
    expect(state.wheres).toBe(plainWheres);
    for (const value of ['domestic-refrigeration', 'commercial-refrigeration', 'industrial-refrigeration', 'transport-refrigeration', 'heat-pumps', 'chillers']) {
      expect((await get(`mode=name&q=Tendai&subSector=${value}`)).status).toBe(200);
    }
    expect((await get('mode=name&q=Tendai&service=servicing')).status).toBe(200);
  });

  it('does not let filters bypass the minimum name length', async () => {
    expect((await get('mode=name&q=Te&subSector=chillers&service=servicing')).status).toBe(400);
  });
});
