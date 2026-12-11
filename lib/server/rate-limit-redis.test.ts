import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { checkRateLimit, isRateLimited, resetRateLimit } from './rate-limit';

/** A tiny in-test Upstash: executes INCR/PEXPIRE/GET/DEL pipelines against a Map. */
function fakeUpstash() {
  const store = new Map<string, number>();
  const calls: unknown[][][] = [];
  const fn = vi.fn(async (_url: string, init: RequestInit) => {
    const commands = JSON.parse(init.body as string) as Array<Array<string | number>>;
    calls.push(commands);
    const out = commands.map(([cmd, key]) => {
      const k = String(key);
      if (cmd === 'INCR') { store.set(k, (store.get(k) ?? 0) + 1); return { result: store.get(k) }; }
      if (cmd === 'GET') return { result: store.has(k) ? String(store.get(k)) : null };
      if (cmd === 'DEL') return { result: store.delete(k) ? 1 : 0 };
      return { result: 1 };
    });
    return new Response(JSON.stringify(out), { status: 200 });
  });
  return { fn, calls, store };
}

describe('Redis-backed rate limiting', () => {
  beforeEach(() => {
    vi.stubEnv('UPSTASH_REDIS_REST_URL', 'https://redis.example.test');
    vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', 'tok');
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('counts through Redis with INCR + PEXPIRE NX and blocks over the limit', async () => {
    const redis = fakeUpstash();
    vi.stubGlobal('fetch', redis.fn);
    const key = `r:${Math.random()}`;
    expect([await checkRateLimit(key, 2, 1000), await checkRateLimit(key, 2, 1000), await checkRateLimit(key, 2, 1000)]).toEqual([true, true, false]);
    expect(redis.calls[0]).toEqual([['INCR', `rl:${key}`], ['PEXPIRE', `rl:${key}`, 1000, 'NX']]);
    expect(await isRateLimited(key, 2)).toBe(true);
    await resetRateLimit(key);
    expect(await isRateLimited(key, 2)).toBe(false);
    const init = redis.fn.mock.calls[0][1] as RequestInit;
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer tok');
  });

  it('fails open to the in-memory store when Redis errors, logging once', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('boom'); }));
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const key = `f:${Math.random()}`;
    expect([await checkRateLimit(key, 1, 1000), await checkRateLimit(key, 1, 1000)]).toEqual([true, false]);
    expect(error.mock.calls.length).toBeLessThanOrEqual(1);
  });

  it('fails open on a non-2xx Redis response', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('nope', { status: 500 })));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(await checkRateLimit(`h:${Math.random()}`, 1, 1000)).toBe(true);
  });
});

describe('without Redis configured', () => {
  it('uses the in-memory store and never calls fetch', async () => {
    vi.stubEnv('UPSTASH_REDIS_REST_URL', '');
    vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', '');
    const f = vi.fn();
    vi.stubGlobal('fetch', f);
    const key = `m:${Math.random()}`;
    expect([await checkRateLimit(key, 1, 1000), await checkRateLimit(key, 1, 1000)]).toEqual([true, false]);
    expect(f).not.toHaveBeenCalled();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });
});
