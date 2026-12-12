import { describe, expect, it } from 'vitest';
import { nameMatchesQuery, normaliseName, normaliseRegistrationNumber } from './registration-number';

describe('normaliseRegistrationNumber', () => {
  it('trims, collapses spaces and upper-cases', () => {
    expect(normaliseRegistrationNumber('  zim/tech/2023/001  ')).toBe('ZIM/TECH/2023/001');
    expect(normaliseRegistrationNumber('zim  tech 001')).toBe('ZIM TECH 001');
  });
  it('unifies unicode dashes and slashes and the spacing around them', () => {
    expect(normaliseRegistrationNumber('ZIM – TECH ⁄ 001')).toBe('ZIM-TECH/001');
    expect(normaliseRegistrationNumber('ZIM—TECH／001')).toBe('ZIM-TECH/001');
    expect(normaliseRegistrationNumber('ZIM / TECH / 2023 / 001')).toBe('ZIM/TECH/2023/001');
  });
  it('copes with empty input', () => {
    expect(normaliseRegistrationNumber(undefined)).toBe('');
    expect(normaliseRegistrationNumber('   ')).toBe('');
  });
});

describe('name matching', () => {
  it('matches the start of the name or of any word', () => {
    expect(nameMatchesQuery('John Smith', 'smith')).toBe(true);
    expect(nameMatchesQuery('John Smith', 'JOH')).toBe(true);
    expect(nameMatchesQuery('John Smith', 'john smi')).toBe(true);
    expect(nameMatchesQuery('John Smith', '  john   smith ')).toBe(true);
  });
  it('does not match the middle of a word', () => {
    expect(nameMatchesQuery('John Smith', 'mith')).toBe(false);
    expect(nameMatchesQuery('John Smith', 'ohn')).toBe(false);
    expect(nameMatchesQuery('John Smith', '')).toBe(false);
  });
  it('normalises whitespace and case', () => {
    expect(normaliseName('  Tendai   MOYO ')).toBe('tendai moyo');
  });
});
