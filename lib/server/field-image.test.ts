import { describe, expect, it } from 'vitest';
import { fieldImageMatchesDeclaredType, MAX_FIELD_IMAGES_PER_USER } from './field-image';

const url = (mime: string, bytes: number[]) =>
  `data:${mime};base64,${Buffer.from([...bytes, ...new Array(32).fill(0)]).toString('base64')}`;
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const JPEG = [0xff, 0xd8, 0xff, 0xe0];
const WEBP = [...Array.from('RIFF', (c) => c.charCodeAt(0)), 0, 0, 0, 0, ...Array.from('WEBP', (c) => c.charCodeAt(0))];

describe('field image validation', () => {
  it('accepts matching signatures', () => {
    expect(fieldImageMatchesDeclaredType(url('image/png', PNG))).toBe(true);
    expect(fieldImageMatchesDeclaredType(url('image/jpeg', JPEG))).toBe(true);
    expect(fieldImageMatchesDeclaredType(url('image/webp', WEBP))).toBe(true);
  });

  it('rejects content that does not match the declared type', () => {
    expect(fieldImageMatchesDeclaredType(url('image/png', JPEG))).toBe(false);
    expect(fieldImageMatchesDeclaredType(url('image/jpeg', Array.from('<script>', (c) => c.charCodeAt(0))))).toBe(false);
    expect(fieldImageMatchesDeclaredType(url('image/webp', PNG))).toBe(false);
  });

  it('rejects malformed or unsupported data URLs', () => {
    expect(fieldImageMatchesDeclaredType('data:image/gif;base64,R0lGODlh')).toBe(false);
    expect(fieldImageMatchesDeclaredType('not a data url')).toBe(false);
    expect(fieldImageMatchesDeclaredType('data:image/png;base64,iVBO')).toBe(false);
  });

  it('has a sensible per-user cap', () => {
    expect(MAX_FIELD_IMAGES_PER_USER).toBeGreaterThan(0);
  });
});
