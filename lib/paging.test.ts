import { describe, expect, it } from 'vitest';
import { pageCount, pagedBody, parsePaging } from './paging';
import { parseTechnicianFilters, technicianQueryString } from './technician-query';
import { parseApplicationListQuery } from './application-list-query';

const q = (s: string) => new URLSearchParams(s);

describe('parsePaging', () => {
  it('is null when no paging was asked for', () => {
    expect(parsePaging(q('status=open'))).toBeNull();
  });
  it('reads page and pageSize and clamps them', () => {
    expect(parsePaging(q('page=3&pageSize=20'))).toEqual({ page: 3, pageSize: 20, offset: 40 });
    expect(parsePaging(q('page=0&pageSize=9999'))).toEqual({ page: 1, pageSize: 100, offset: 0 });
    expect(parsePaging(q('page=abc'))).toEqual({ page: 1, pageSize: 25, offset: 0 });
    expect(parsePaging(q('pageSize=10'))?.page).toBe(1);
  });
  it('builds the response body and counts pages', () => {
    const paging = parsePaging(q('page=2&pageSize=10'))!;
    expect(pagedBody(['a'], 21, paging)).toEqual({ items: ['a'], total: 21, page: 2, pageSize: 10 });
    expect(pageCount(21, 10)).toBe(3);
    expect(pageCount(0, 10)).toBe(1);
  });
});

describe('parseTechnicianFilters', () => {
  it('keeps recognised values and drops the rest', () => {
    const f = parseTechnicianFilters(q('search=%20jo%20&province=Harare&status=active&employment=bogus&certification=valid&membershipStatus=none'));
    expect(f).toMatchObject({ search: 'jo', province: 'Harare', status: 'active', certification: 'valid', membershipStatus: 'none' });
    expect(f.employment).toBeUndefined();
  });
  it('builds a query string without empty values', () => {
    expect(technicianQueryString({ search: ' x ', province: '', page: 2, status: undefined })).toBe('search=x&page=2');
  });
});

describe('parseApplicationListQuery', () => {
  it('maps the open filter to both open statuses', () => {
    expect(parseApplicationListQuery(q('status=open&page=1')).statuses).toEqual(['submitted', 'under-review']);
    expect(parseApplicationListQuery(q('status=approved')).statuses).toEqual(['approved']);
    expect(parseApplicationListQuery(q('status=all')).statuses).toBeUndefined();
    expect(parseApplicationListQuery(q('status=junk')).statuses).toBeUndefined();
  });
  it('trims search and reports paging only when asked', () => {
    const r = parseApplicationListQuery(q('q=%20ann%20'));
    expect(r.search).toBe('ann');
    expect(r.paging).toBeNull();
  });
});
