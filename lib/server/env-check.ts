/** Variables the app cannot do its job without in production, with what breaks when one is missing. */
export const REQUIRED_ENV: ReadonlyArray<readonly [name: string, why: string]> = [
  ['DATABASE_URL', 'every API route that reads or writes data fails'],
  ['SESSION_SECRET', 'session cookies cannot be signed; sign-in refuses to work'],
  ['RESEND_API_KEY', 'no email is sent (invites, approvals, activation, contact form)'],
  ['R2_ACCOUNT_ID', 'course material uploads and downloads fail'],
  ['R2_ACCESS_KEY_ID', 'course material uploads and downloads fail'],
  ['R2_SECRET_ACCESS_KEY', 'course material uploads and downloads fail'],
  ['R2_BUCKET_NAME', 'course material uploads and downloads fail'],
  ['NEXT_PUBLIC_SITE_URL', 'email links and canonical URLs fall back to the default domain'],
];

/** Optional: features degrade or switch off, the rest of the app is unaffected. */
export const OPTIONAL_ENV: ReadonlyArray<readonly [name: string, why: string]> = [
  ['CRON_SECRET', 'scheduled routes (expiry reminders, WhatGas sync trigger) return 500'],
  ['RESEND_WEBHOOK_SECRET', 'email delivery status webhook returns 503'],
  ['GEMINI_API_KEY', 'Gemini AI features are unavailable'],
  ['UPSTASH_REDIS_REST_URL', 'rate limits are per instance (in-memory) instead of shared across replicas'],
  ['UPSTASH_REDIS_REST_TOKEN', 'rate limits are per instance (in-memory) instead of shared across replicas'],
  ['DEEPSEEK_API_KEY', 'AI sizing advice is unavailable'],
];

const isMissing = (env: NodeJS.ProcessEnv, name: string) => !env[name]?.trim();

export function missingEnv(list: typeof REQUIRED_ENV, env: NodeJS.ProcessEnv = process.env) {
  return list.filter(([name]) => isMissing(env, name));
}

/** Logs, never throws: a misconfigured instance should still boot so the logs are readable. */
export function checkStartupEnv(env: NodeJS.ProcessEnv = process.env) {
  const production = env.NODE_ENV === 'production';
  if (production) {
    const missing = missingEnv(REQUIRED_ENV, env);
    if (missing.length > 0) {
      console.error(
        `[startup] MISSING REQUIRED ENVIRONMENT VARIABLES in production:\n${missing.map(([n, why]) => `  - ${n}: ${why}`).join('\n')}`,
      );
    }
    return;
  }
  const missing = missingEnv(OPTIONAL_ENV, env).map(([name]) => name);
  if (missing.length > 0) console.warn(`[startup] optional env not set (features disabled): ${missing.join(', ')}`);
}
