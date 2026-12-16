// One rule for every supplier KYC and site-visit upload: PDF, JPG or PNG, 5 MB each.
// Client-safe and pure, so the form (instant error), the server (413 / 400) and the tests agree.

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const ALLOWED_MIME = ['application/pdf', 'image/jpeg', 'image/png'] as const;
export const UPLOAD_ACCEPT = '.pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png';
export const UPLOAD_HELP = 'Max 5 MB per file. Compress large scans before uploading — most PDFs fit well under 5 MB. PDF, JPG or PNG.';

export type UploadCheck = { ok: true } | { ok: false; error: string; status: 400 | 413 };

/** Megabytes with one decimal, e.g. 7340032 -> "7.0". */
export function formatMb(bytes: number): string {
  return (bytes / 1024 / 1024).toFixed(1);
}

/** Checks a file's name, type and size. `status` is the HTTP status the server should answer with. */
export function validateUpload(file: { name: string; type: string; size: number }): UploadCheck {
  if (file.size > MAX_UPLOAD_BYTES) {
    return {
      ok: false,
      status: 413,
      error: `${file.name} is ${formatMb(file.size)} MB. Files must be 5 MB or less — compress it (e.g. save as a smaller PDF or lower scan resolution) and try again.`,
    };
  }
  if (!(ALLOWED_MIME as readonly string[]).includes(file.type)) {
    return { ok: false, status: 400, error: `${file.name} is not a PDF, JPG or PNG file. Upload one of those formats.` };
  }
  if (file.size <= 0) return { ok: false, status: 400, error: `${file.name} is empty.` };
  return { ok: true };
}
