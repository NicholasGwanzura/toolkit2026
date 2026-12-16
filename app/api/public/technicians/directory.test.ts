import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PgDialect } from 'drizzle-orm/pg-core';

const state = vi.hoisted(() => ({
  rows: [] as Array<Record<string, unknown>>,
  total: 0,
  districts: [] as Array<{ district: string }>,
  failed: 0,
  wheres: [] as unknown[],
  offset: undefined as number | undefined,
  limit: undefined as number | undefined,
}));

vi.mock('@/lib/server/rate-limit', () => ({
  publicLookupLimit: async () => null,
  failedLookupBlocked: async () => null,
  recordFailedLookup: async () => { state.failed += 1; },
}));
vi.mock('@/db/client', () => ({
  db: {
    select: (fields?: unknown) => {
      const isCount = Boolean(fields);
      const c: Record<string, unknown> = {};
      c.from = () => c;
      c.orderBy = () => c;
      c.where = (w: unknown) => {
        state.wheres.push(w);
        return Object.assign(c, { then: (resolve: (v: unknown) => void) => resolve(isCount ? [{ total: state.total }] : state.rows) });
      };
      c.limit = (n: number) => { state.limit = n; return c; };
      c.offset = async (n: number) => { state.offset = n; return state.rows; };
      return c;
    },
    selectDistinct: (fields: Record<string, unknown>) => {
      const c: Record<string, unknown> = {};
      c.from = () => c;
      c.where = (w: unknown) => {
        state.wheres.push(w);
        const result = 'district' in fields ? state.districts : [];
        return { orderBy: async () => result, then: (resolve: (v: unknown) => void) => resolve(result) };
      };
      return c;
    },
  },
}));

vi.mock('@/lib/server/r2', () => ({ createImageViewUrl: async (key: string) => `https://r2.example/${key}?sig=1` }));

import { GET } from './route';
import { publicPhotoUrl } from '@/lib/server/public-technician';
import { GET as GET_AREAS } from './areas/route';

const row = {
  id: 't1', name: 'Tendai Moyo', registrationNumber: 'ZIM/TECH/2023/001', province: 'Harare', district: 'Harare Central',
  status: 'active', expiryDate: '2099-01-01', certifications: [], specialization: 'Chillers', technicianSkills: 'servicing',
  contactNumber: '0771', email: 'a@b.c',
};
const get = async (query: string) => {
  const res = await GET(new Request(`http://x/api/public/technicians?mode=directory&${query}`));
  return { status: res.status, body: await res.json() as Record<string, unknown> };
};
const whereSql = (i = 0) => new PgDialect().sqlToQuery(state.wheres[i] as never);

beforeEach(() => {
  state.rows = [{ ...row }]; state.total = 1; state.districts = []; state.failed = 0; state.wheres = []; state.offset = undefined; state.limit = undefined;
});

describe('technician directory mode', () => {
  it('returns items, total, page and a fixed page size with only public fields plus district', async () => {
    state.total = 30;
    const { status, body } = await get('');
    expect(status).toBe(200);
    expect(body).toMatchObject({ total: 30, page: 1, pageSize: 12 });
    const [item] = body.items as Array<Record<string, unknown>>;
    expect(item).toMatchObject({ name: 'Tendai Moyo', district: 'Harare Central', province: 'Harare' });
    expect(item).not.toHaveProperty('email');
    expect(item).not.toHaveProperty('contactNumber');
    expect(state.limit).toBe(12);
    expect(state.offset).toBe(0);
  });

  it('offsets by page and ignores a client page size', async () => {
    await get('page=3&pageSize=500');
    expect(state.limit).toBe(12);
    expect(state.offset).toBe(24);
  });

  it('only ever lists active, in-date technicians', async () => {
    await get('');
    const q = whereSql();
    expect(q.params).toContain('active');
    expect(q.sql).toContain('"expiry_date" >=');
  });

  it('applies province and district case-insensitively', async () => {
    await get('province=harare&district=Harare%20Central');
    const q = whereSql();
    expect(q.params).toEqual(expect.arrayContaining(['harare', 'harare central']));
  });

  it.each([
    ['sector=residential'],
    ['subSector=nonsense'],
    ['service=repairs'],
    ['province=Atlantis'],
    [`district=${'x'.repeat(81)}`],
    ['page=0'],
    ['page=-1'],
    ['page=abc'],
    ['page=1.5'],
  ])('rejects invalid %s', async (query) => {
    const { status } = await get(query);
    expect(status).toBe(400);
  });

  it('does not record a failed lookup when nothing matches', async () => {
    state.rows = []; state.total = 0;
    const { status, body } = await get('sector=industrial');
    expect(status).toBe(200);
    expect(body).toMatchObject({ items: [], total: 0 });
    expect(state.failed).toBe(0);
  });
});

describe('technician areas endpoint', () => {
  const areas = (query: string) => GET_AREAS(new Request(`http://x/api/public/technicians/areas?${query}`));

  it('needs a valid province', async () => {
    expect((await areas('')).status).toBe(400);
    expect((await areas('province=Atlantis')).status).toBe(400);
  });

  it('returns distinct districts of active, in-date technicians', async () => {
    state.districts = [{ district: 'Harare Central' }, { district: ' Harare East ' }, { district: '' }];
    const res = await areas('province=Harare');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ districts: ['Harare Central', 'Harare East'] });
    expect(whereSql().params).toContain('active');
  });
});

describe('directory photo mapping', () => {
  it('is null when the technician has no photo key', async () => {
    const { body } = await get('');
    expect((body.items as Array<Record<string, unknown>>)[0].photoUrl).toBeNull();
    expect(await publicPhotoUrl(null)).toBeNull();
  });

  it('returns only a presigned URL, never the key field', async () => {
    state.rows = [{ ...row, photoKey: 'photos/t1.jpg' }];
    const { body } = await get('');
    const [item] = body.items as Array<Record<string, unknown>>;
    expect(item.photoUrl).toBe('https://r2.example/photos/t1.jpg?sig=1');
    expect(item).not.toHaveProperty('photoKey');
  });
});
