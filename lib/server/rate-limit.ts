import { isIP } from 'node:net';

/**
 * Rate limiter. When UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN are set, counters live in
 * Upstash Redis (REST API over plain fetch) so limits hold across replicas and deploys, using a
 * fixed window (atomic INCR + PEXPIRE NX in one pipeline). Otherwise, and whenever Redis errors or
 * times out, it uses a per-process in-memory store (fail open: Redis trouble never blocks logins).
 */
export const UNKNOWN_CLIENT_IP = 'unknown';

const buckets = new Map<string, { count: number; resetAt: number }>();

// Opportunistic cleanup so the map doesn't grow unbounded under sustained traffic.
const CLEANUP_THRESHOLD = 5000;

function cleanupExpired(now: number) {
  if (buckets.size < CLEANUP_THRESHOLD) return;
  for (const [key, bucket] of buckets) {
    if (now > bucket.resetAt) buckets.delete(key);
  }
}

// When no client address can be determined, everyone shares the `unknown` bucket. Applying the
// normal per-visitor limit would let a handful of requests lock out the whole site, so that bucket
// gets a far more lenient limit; per-account/per-email limits remain the real protection.
const UNKNOWN_IP_LIMIT_MULTIPLIER = 50;
let warnedUnknownIp = false;

const REDIS_TIMEOUT_MS = 500;
const REDIS_LOG_INTERVAL_MS = 60_000;
let lastRedisErrorLog = 0;

function redisConfig(): { url: string; token: string } | null {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  return url && token ? { url: url.replace(/\/+$/, ''), token } : null;
}

function logRedisError(err: unknown) {
  const now = Date.now();
  if (now - lastRedisErrorLog < REDIS_LOG_INTERVAL_MS) return;
  lastRedisErrorLog = now;
  const message = err instanceof Error ? err.message : String(err);
  console.error(`[rate-limit] Redis unavailable, falling back to in-memory limits: ${message}`);
}

/** Runs a command pipeline against Upstash; throws on timeout, HTTP error or a command error. */
async function redisPipeline(cfg: { url: string; token: string }, commands: Array<Array<string | number>>): Promise<unknown[]> {
  const res = await fetch(`${cfg.url}/pipeline`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${cfg.token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(commands),
    signal: AbortSignal.timeout(REDIS_TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`Redis HTTP ${res.status}`);
  const results = (await res.json()) as Array<{ result?: unknown; error?: string }>;
  if (!Array.isArray(results) || results.length !== commands.length) throw new Error('Unexpected Redis response');
  return results.map((r) => {
    if (r.error) throw new Error(r.error);
    return r.result;
  });
}

const redisKey = (key: string) => `rl:${key}`;

function memoryCheck(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  cleanupExpired(now);

  const bucket = buckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }

  if (bucket.count >= limit) return false;
  bucket.count += 1;
  return true;
}

/** True when the attempt is allowed (and counted). */
export async function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number,
  options: { lenientUnknownIp?: boolean } = {},
): Promise<boolean> {
  if (options.lenientUnknownIp !== false && key.endsWith(`:${UNKNOWN_CLIENT_IP}`)) {
    if (!warnedUnknownIp) {
      warnedUnknownIp = true;
      console.warn('[rate-limit] Could not determine client IP from request headers; using a lenient shared limit. Check proxy headers (x-real-ip, cf-connecting-ip, x-vercel-forwarded-for, x-forwarded-for).');
    }
    limit *= UNKNOWN_IP_LIMIT_MULTIPLIER;
  }

  const cfg = redisConfig();
  if (cfg) {
    try {
      const [count] = await redisPipeline(cfg, [
        ['INCR', redisKey(key)],
        ['PEXPIRE', redisKey(key), windowMs, 'NX'],
      ]);
      return Number(count) <= limit;
    } catch (err) {
      logRedisError(err);
    }
  }
  return memoryCheck(key, limit, windowMs);
}

/** True when the key has already used up its allowance. Does not count as an attempt. */
export async function isRateLimited(key: string, limit: number): Promise<boolean> {
  const cfg = redisConfig();
  if (cfg) {
    try {
      const [count] = await redisPipeline(cfg, [['GET', redisKey(key)]]);
      return count != null && Number(count) >= limit;
    } catch (err) {
      logRedisError(err);
    }
  }
  const bucket = buckets.get(key);
  return !!bucket && Date.now() <= bucket.resetAt && bucket.count >= limit;
}

/** Forgets a key, for example after a successful login clears earlier failures. */
export async function resetRateLimit(key: string): Promise<void> {
  buckets.delete(key);
  const cfg = redisConfig();
  if (!cfg) return;
  try {
    await redisPipeline(cfg, [['DEL', redisKey(key)]]);
  } catch (err) {
    logRedisError(err);
  }
}

function tooManyRequests(windowMs: number): Response {
  return new Response(JSON.stringify({ error: 'Too many requests. Please slow down and try again shortly.' }), {
    status: 429,
    headers: { 'Content-Type': 'application/json', 'Retry-After': String(Math.ceil(windowMs / 1000)) },
  });
}

/**
 * Limits a public lookup by visitor address. Returns a 429 response to send back when the visitor is
 * over the limit, or null when the request may go ahead. Public lookups are small, cheap and the
 * target of enumeration, so an unknown address gets the normal limit too (never the lenient one).
 */
export async function publicLookupLimit(req: Request, name: string, limit = 60, windowMs = 60_000): Promise<Response | null> {
  if (await checkRateLimit(`public:${name}:${getClientIp(req)}`, limit, windowMs, { lenientUnknownIp: false })) return null;
  return tooManyRequests(windowMs);
}

const FAILED_LOOKUP_LIMIT = 10;
const FAILED_LOOKUP_WINDOW_MS = 10 * 60_000;

/**
 * Stricter, separate allowance for lookups that found nothing (unknown number, wrong token). Guessing
 * numbers or tokens means mostly failures, so this cuts a guesser off long before the general limit.
 * Call before the lookup; returns a 429 to send back, or null.
 */
export async function failedLookupBlocked(req: Request, name: string, limit = FAILED_LOOKUP_LIMIT, windowMs = FAILED_LOOKUP_WINDOW_MS): Promise<Response | null> {
  if (await isRateLimited(`public-failed:${name}:${getClientIp(req)}`, limit)) return tooManyRequests(windowMs);
  return null;
}

/** Counts one failed lookup (not found / bad token) against the visitor. */
export async function recordFailedLookup(req: Request, name: string, limit = FAILED_LOOKUP_LIMIT, windowMs = FAILED_LOOKUP_WINDOW_MS): Promise<void> {
  await checkRateLimit(`public-failed:${name}:${getClientIp(req)}`, limit, windowMs, { lenientUnknownIp: false });
}

/**
 * The visitor's address, for rate limiting. Platform headers set by the edge (Cloudflare, Vercel) or
 * the reverse proxy (X-Real-IP) are used first, then the LAST X-Forwarded-For entry, which is the one
 * the proxy appended; anything a visitor sends themselves sits earlier in that list. If no header
 * yields a valid address this returns 'unknown', which checkRateLimit treats leniently (except for public lookups).
 */
export function getClientIp(req: Request): string {
  for (const name of ['cf-connecting-ip', 'x-vercel-forwarded-for', 'x-real-ip']) {
    const value = req.headers.get(name)?.trim();
    if (value && isIP(value)) return value;
  }

  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    const last = forwarded.split(',').map((part) => part.trim()).filter(Boolean).at(-1);
    if (last && isIP(last)) return last;
  }
  return UNKNOWN_CLIENT_IP;
}
