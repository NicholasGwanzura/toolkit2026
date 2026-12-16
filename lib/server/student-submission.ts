import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { applicationDocuments, studentApplications } from '@/db/schema/index';
import { safeDocumentName } from '@/lib/application-documents';
import { MAX_UPLOAD_BYTES, validateUpload } from '@/lib/upload-limits';
import { matchesDeclaredType, SIGNATURE_BYTES_NEEDED } from '@/lib/server/file-signatures';
import { STUDENT_ID_DOC_TYPE, STUDENT_ID_FIELD, STUDENT_ID_MISSING } from '@/lib/student-id';

export interface StudentIdFile { name: string; mime: string; data: Buffer }
export type StudentSubmission<T> = { ok: true; body: T; file: StudentIdFile | null } | { ok: false; response: Response };

const fail = (error: string, status: number): { ok: false; response: Response } => ({ ok: false, response: NextResponse.json({ error }, { status }) });

/**
 * Reads a student registration sent as multipart: a JSON `payload` field plus the `student_id_document` file.
 * With `requireFile` the file must be present. Over-size or wrong-type files fail with 413 / 400 before anything is stored.
 */
export async function readStudentSubmission<T>(req: Request, opts: { requireFile: boolean }): Promise<StudentSubmission<T>> {
  const declared = Number(req.headers.get('content-length') ?? 0);
  if (declared > MAX_UPLOAD_BYTES + 1024 * 1024) return fail('The upload is too large. The file must be 5 MB or less — compress it and try again.', 413);

  const form = await req.formData().catch(() => null);
  if (!form) return fail(opts.requireFile ? STUDENT_ID_MISSING : 'The application details could not be read.', 400);
  const raw = form.get('payload');
  let body: T;
  try {
    body = JSON.parse(typeof raw === 'string' ? raw : '') as T;
  } catch {
    return fail('The application details could not be read.', 400);
  }

  const file = form.get(STUDENT_ID_FIELD);
  if (!(file instanceof File) || (file.size === 0 && !file.name)) {
    return opts.requireFile ? fail(STUDENT_ID_MISSING, 400) : { ok: true, body, file: null };
  }
  const check = validateUpload({ name: file.name, type: file.type, size: file.size });
  if (!check.ok) return fail(check.error, check.status);
  const data = Buffer.from(await file.arrayBuffer());
  if (!matchesDeclaredType(data.subarray(0, SIGNATURE_BYTES_NEEDED), file.type)) {
    return fail(`${file.name} does not look like a real PDF, JPG or PNG. Upload the original file.`, 400);
  }
  return { ok: true, body, file: { name: file.name, mime: file.type, data } };
}

/** Saves the checked ID file against the application. Removes the application again if saving fails. */
export async function storeStudentIdFile(applicationId: string, file: StudentIdFile): Promise<void> {
  try {
    await db.insert(applicationDocuments).values({
      entityType: 'student_application',
      entityId: applicationId,
      fileName: safeDocumentName(file.name),
      fileType: file.mime,
      sizeBytes: file.data.length,
      data: file.data,
      docType: STUDENT_ID_DOC_TYPE,
    });
  } catch (err) {
    await db.delete(studentApplications).where(eq(studentApplications.id, applicationId)).catch(() => undefined);
    throw err;
  }
}
