import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkStartupEnv, missingEnv, REQUIRED_ENV } from './env-check';

afterEach(() => vi.restoreAllMocks());

describe('startup env check', () => {
  it('lists blank required vars', () => {
    const missing = missingEnv(REQUIRED_ENV, { DATABASE_URL: 'x', SESSION_SECRET: '  ' } as unknown as NodeJS.ProcessEnv).map(([n]) => n);
    expect(missing).toContain('SESSION_SECRET');
    expect(missing).not.toContain('DATABASE_URL');
  });

  it('logs an error in production without throwing', () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    checkStartupEnv({ NODE_ENV: 'production' } as NodeJS.ProcessEnv);
    expect(err).toHaveBeenCalledOnce();
    expect(String(err.mock.calls[0][0])).toContain('DATABASE_URL');
  });

  it('only warns once in development', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    checkStartupEnv({ NODE_ENV: 'development' } as NodeJS.ProcessEnv);
    expect(warn).toHaveBeenCalledOnce();
    expect(err).not.toHaveBeenCalled();
  });
});
