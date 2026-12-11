import { beforeEach, describe, expect, it, vi } from 'vitest';

const r2 = vi.hoisted(() => ({
  isR2Configured: vi.fn(),
  putObject: vi.fn(),
  createImageViewUrl: vi.fn(),
  deleteMaterial: vi.fn(),
}));
vi.mock('@/lib/server/r2', () => r2);

import { buildImageKey, parseImageDataUrl, removeStoredImage, resolveImageSrc, storeImage } from './field-image-storage';

const JPEG = [0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4];
const dataUrl = (mime = 'image/jpeg', bytes = JPEG) => `data:${mime};base64,${Buffer.from(bytes).toString('base64')}`;

beforeEach(() => vi.clearAllMocks());

describe('parseImageDataUrl', () => {
  it('decodes bytes and maps the extension', () => {
    const parsed = parseImageDataUrl(dataUrl('image/png'));
    expect(parsed?.extension).toBe('png');
    expect([...(parsed?.bytes ?? [])]).toEqual(JPEG);
  });
  it('rejects non-image data URLs', () => {
    expect(parseImageDataUrl('data:text/html;base64,AAAA')).toBeNull();
  });
});

describe('buildImageKey', () => {
  it('namespaces by prefix and user with a unique name', () => {
    const a = buildImageKey('field-images', 'user-1', 'jpg');
    expect(a).toMatch(/^field-images\/user-1\/[0-9a-f-]{36}\.jpg$/);
    expect(buildImageKey('field-images', 'user-1', 'jpg')).not.toBe(a);
  });
});

describe('storeImage', () => {
  it('keeps the data URL when R2 is not configured', async () => {
    r2.isR2Configured.mockReturnValue(false);
    const url = dataUrl();
    expect(await storeImage('field-images', 'u', url)).toEqual({ objectKey: null, imageDataUrl: url });
    expect(r2.putObject).not.toHaveBeenCalled();
  });
  it('uploads decoded bytes with the right content type and drops the base64', async () => {
    r2.isR2Configured.mockReturnValue(true);
    const result = await storeImage('field-images', 'u', dataUrl('image/webp'));
    expect(result.imageDataUrl).toBeNull();
    expect(result.objectKey).toMatch(/^field-images\/u\/.+\.webp$/);
    const [key, body, type] = r2.putObject.mock.calls[0];
    expect(key).toBe(result.objectKey);
    expect([...body]).toEqual(JPEG);
    expect(type).toBe('image/webp');
  });
  it('propagates upload failures so nothing is recorded', async () => {
    r2.isR2Configured.mockReturnValue(true);
    r2.putObject.mockRejectedValue(new Error('boom'));
    await expect(storeImage('field-images', 'u', dataUrl())).rejects.toThrow('boom');
  });
});

describe('resolveImageSrc', () => {
  it('signs R2 rows and passes legacy rows through', async () => {
    r2.createImageViewUrl.mockResolvedValue('https://signed');
    expect(await resolveImageSrc({ objectKey: 'k', imageDataUrl: null })).toBe('https://signed');
    expect(await resolveImageSrc({ objectKey: null, imageDataUrl: 'data:x' })).toBe('data:x');
  });
});

describe('removeStoredImage', () => {
  it('deletes only when there is a key', async () => {
    await removeStoredImage(null);
    expect(r2.deleteMaterial).not.toHaveBeenCalled();
    await removeStoredImage('k');
    expect(r2.deleteMaterial).toHaveBeenCalledWith('k');
  });
});
