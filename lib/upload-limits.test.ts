import { describe, expect, it } from 'vitest';
import { ALLOWED_MIME, formatMb, MAX_UPLOAD_BYTES, validateUpload } from '@/lib/upload-limits';

describe('upload limits', () => {
  it('allows a PDF, JPG and PNG up to exactly 5 MB', () => {
    for (const type of ALLOWED_MIME) expect(validateUpload({ name: 'a', type, size: MAX_UPLOAD_BYTES })).toEqual({ ok: true });
  });

  it('rejects a file over 5 MB with the compress message and 413', () => {
    const result = validateUpload({ name: 'scan.pdf', type: 'application/pdf', size: 7 * 1024 * 1024 });
    expect(result).toMatchObject({ ok: false, status: 413 });
    expect(!result.ok && result.error).toBe('scan.pdf is 7.0 MB. Files must be 5 MB or less — compress it (e.g. save as a smaller PDF or lower scan resolution) and try again.');
  });

  it('rejects one byte over the limit', () => {
    expect(validateUpload({ name: 'a.png', type: 'image/png', size: MAX_UPLOAD_BYTES + 1 })).toMatchObject({ ok: false, status: 413 });
  });

  it('rejects other types and empty files with 400', () => {
    expect(validateUpload({ name: 'a.docx', type: 'application/msword', size: 10 })).toMatchObject({ ok: false, status: 400 });
    expect(validateUpload({ name: 'a.pdf', type: 'application/pdf', size: 0 })).toMatchObject({ ok: false, status: 400 });
  });

  it('formats megabytes to one decimal', () => {
    expect(formatMb(5.25 * 1024 * 1024)).toBe('5.3');
    expect(formatMb(1024 * 1024)).toBe('1.0');
  });
});
