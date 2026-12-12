import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkRateLimit, failedLookupBlocked, getClientIp, publicLookupLimit, recordFailedLookup } from './rate-limit';

const req = (headers: Record<string, string>) => new Request('https://example.test/', { headers });

describe('getClientIp', () => {
  it('prefers a valid X-Real-IP', () => {
    expect(getClientIp(req({ 'x-real-ip': '41.60.1.2', 'x-forwarded-for': '9.9.9.9' }))).toBe('41.60.1.2');
  });

  it('falls back to the last X-Forwarded-For entry, which the proxy added', () => {
    expect(getClientIp(req({ 'x-forwarded-for': '6.6.6.6, 41.60.1.2' }))).toBe('41.60.1.2');
    expect(getClientIp(req({ 'x-forwarded-for': '41.60.1.2' }))).toBe('41.60.1.2');
  });

  it('ignores addresses a visitor made up earlier in the list', () => {
    expect(getClientIp(req({ 'x-forwarded-for': '1.1.1.1, 2.2.2.2, 41.60.1.2' }))).toBe('41.60.1.2');
  });

  it('reports unknown when nothing usable is sent', () => {
    expect(getClientIp(req({}))).toBe('unknown');
    expect(getClientIp(req({ 'x-real-ip': 'not-an-ip' }))).toBe('unknown');
    expect(getClientIp(req({ 'x-forwarded-for': 'garbage' }))).toBe('unknown');
  });

  it('understands IPv6', () => {
    expect(getClientIp(req({ 'x-real-ip': '2001:db8::1' }))).toBe('2001:db8::1');
  });
});

describe('checkRateLimit', () => {
  it('allows up to the limit, then blocks, per key', async () => {
    const key = `test:${Math.random()}`;
    expect([await checkRateLimit(key, 3, 60_000), await checkRateLimit(key, 3, 60_000), await checkRateLimit(key, 3, 60_000)]).toEqual([true, true, true]);
    expect(await checkRateLimit(key, 3, 60_000)).toBe(false);
    expect(await checkRateLimit(`${key}:other`, 3, 60_000)).toBe(true);
  });
});

describe('client IP platform headers', () => {
  it('uses cf-connecting-ip and x-vercel-forwarded-for', () => {
    expect(getClientIp(req({ 'cf-connecting-ip': '41.60.1.3' }))).toBe('41.60.1.3');
    expect(getClientIp(req({ 'x-vercel-forwarded-for': '41.60.1.4', 'x-forwarded-for': '9.9.9.9' }))).toBe('41.60.1.4');
  });
});

describe('unknown client IP', () => {
  afterEach(() => vi.restoreAllMocks());

  it('is limited far more leniently than a known address and warns once', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const key = `login:${getClientIp(req({}))}`;
    for (let i = 0; i < 31; i++) expect(await checkRateLimit(key, 30, 60_000)).toBe(true);
    expect(warn.mock.calls.length).toBeLessThanOrEqual(1);
  });
});

describe('public lookup limits', () => {
  it('apply the normal limit to an unknown address, not the lenient one', async () => {
    const name = `t${Math.random()}`;
    const anon = new Request('https://example.test/');
    const results: Array<Response | null> = [];
    for (let i = 0; i < 4; i++) results.push(await publicLookupLimit(anon, name, 3));
    expect(results.slice(0, 3)).toEqual([null, null, null]);
    expect(results[3]?.status).toBe(429);
  });

  it('cuts off a visitor after repeated failed lookups, separately from the general limit', async () => {
    const name = `t${Math.random()}`;
    const visitor = new Request('https://example.test/', { headers: { 'x-real-ip': '41.60.9.9' } });
    expect(await failedLookupBlocked(visitor, name, 3)).toBeNull();
    for (let i = 0; i < 3; i++) await recordFailedLookup(visitor, name, 3);
    expect((await failedLookupBlocked(visitor, name, 3))?.status).toBe(429);
    const other = new Request('https://example.test/', { headers: { 'x-real-ip': '41.60.9.10' } });
    expect(await failedLookupBlocked(other, name, 3)).toBeNull();
  });
});
