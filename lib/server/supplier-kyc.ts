import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { applicationDocuments, supplierApplications } from '@/db/schema/index';
import { safeDocumentName } from '@/lib/application-documents';
import { validateUpload } from '@/lib/upload-limits';
import { isKycDocType, kycFieldName, KYC_DOC_TYPES, missingKycMessage, type KycDocType } from '@/lib/supplier-kyc';
import { matchesDeclaredType, SIGNATURE_BYTES_NEEDED } from '@/lib/server/file-signatures';

/** All KYC files together: four files at 5 MB, plus room for the form fields. */
const MAX_BODY_BYTES = KYC_DOC_TYPES.length * 5 * 1024 * 1024 + 1024 * 1024;

export interface KycFile {
  type: KycDocType;
  name: string;
  mime: string;
  data: Buffer;
}

export type SubmissionParse<T> = { ok: true; body: T; files: KycFile[] } | { ok: false; response: Response };

const fail = (error: string, status: number): { ok: false; response: Response } => ({ ok: false, response: NextResponse.json({ error }, { status }) });

/**
 * Reads a supplier registration sent as multipart (a JSON `payload` field plus one `kyc_<type>` file
 * per document). Rejects over-size or wrong-type files with 413 / 400 before anything is stored.
 */
export async function readSupplierSubmission<T extends { supplierType?: string }>(req: Request): Promise<SubmissionParse<T>> {
  const declared = Number(req.headers.get('content-length') ?? 0);
  if (declared > MAX_BODY_BYTES) return fail('The upload is too large. Each file must be 5 MB or less — compress large scans and try again.', 413);

  const form = await req.formData().catch(() => null);
  if (!form) return fail('Send the application as a form with its company documents.', 400);
  const raw = form.get('payload');
  let body: T;
  try {
    body = JSON.parse(typeof raw === 'string' ? raw : '') as T;
  } catch {
    return fail('The application details could not be read.', 400);
  }

  const files: KycFile[] = [];
  for (const type of KYC_DOC_TYPES) {
    const file = form.get(kycFieldName(type));
    if (!(file instanceof File) || file.size === 0 && !file.name) continue;
    const check = validateUpload({ name: file.name, type: file.type, size: file.size });
    if (!check.ok) return fail(check.error, check.status);
    const data = Buffer.from(await file.arrayBuffer());
    if (!matchesDeclaredType(data.subarray(0, SIGNATURE_BYTES_NEEDED), file.type)) {
      return fail(`${file.name} does not look like a real PDF, JPG or PNG. Upload the original file.`, 400);
    }
    files.push({ type, name: file.name, mime: file.type, data });
  }

  const missing = missingKycMessage(body.supplierType ?? 'distributor', files.map((f) => f.type));
  if (missing) return fail(missing, 400);
  return { ok: true, body, files };
}

/** Saves the checked files against the new application. Removes the application again if saving fails. */
export async function storeKycFiles(applicationId: string, files: KycFile[]): Promise<void> {
  try {
    await db.insert(applicationDocuments).values(files.map((f) => ({
      entityType: 'supplier_application',
      entityId: applicationId,
      fileName: safeDocumentName(f.name),
      fileType: f.mime,
      sizeBytes: f.data.length,
      data: f.data,
      docType: f.type,
    })));
  } catch (err) {
    await db.delete(supplierApplications).where(eq(supplierApplications.id, applicationId)).catch(() => undefined);
    throw err;
  }
}

export { isKycDocType };
