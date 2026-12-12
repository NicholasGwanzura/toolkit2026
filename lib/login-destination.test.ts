import { describe, expect, it } from 'vitest';
import { loginDestination } from './login-destination';

describe('loginDestination', () => {
  it('sends suppliers to their area and everyone else to the dashboard', () => {
    expect(loginDestination(null, 'vendor')).toBe('/suppliers');
    expect(loginDestination(null, 'technician')).toBe('/dashboard');
  });

  it('honours a same-site next path', () => {
    expect(loginDestination('/learn', 'vendor')).toBe('/learn');
  });

  it.each(['https://evil.test', '//evil.test', '/\\evil.test', '/a\nb'])('ignores unsafe next %j', (next) => {
    expect(loginDestination(next, 'technician')).toBe('/dashboard');
  });
});
