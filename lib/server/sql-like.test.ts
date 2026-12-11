import { describe, expect, it } from 'vitest';
import { escapeLike } from './sql-like';

describe('escapeLike', () => {
  it('escapes wildcards and backslashes', () => {
    expect(escapeLike('%%')).toBe('\\%\\%');
    expect(escapeLike('a_b')).toBe('a\\_b');
    expect(escapeLike('a\\b')).toBe('a\\\\b');
  });
  it('leaves plain text alone', () => {
    expect(escapeLike('John Doe')).toBe('John Doe');
  });
});
