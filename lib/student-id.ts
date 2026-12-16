// Student ID rules shared by the join form, the routes and the admin review screen.
// Pure and client-safe. Students are reviewed by HEVACRAZ only: the National Ozone Unit never sees them.

export const STUDENT_ID_DOC_TYPE = 'student_id';
export const STUDENT_ID_FIELD = 'student_id_document';
export const STUDENT_ID_LABEL = 'Student ID Card or Enrolment Letter';
export const STUDENT_ID_HELP = 'It must show your name and the college or polytechnic you study at.';
export const STUDENT_ID_MISSING = 'Upload your student ID card or enrolment letter. It must show the college or polytechnic you study at.';
export const STUDENT_ID_REVIEW_CHECK = "The ID document shows the student's college matches the application";

/** Stored document entity types only HEVACRAZ administrators (org_admin) may open. */
export const HEVACRAZ_ONLY_ENTITY_TYPES: readonly string[] = ['student_application'];

export function mayViewApplicationDocument(role: string, entityType: string): boolean {
  if (!HEVACRAZ_ONLY_ENTITY_TYPES.includes(entityType)) return role === 'org_admin' || role === 'nou_officer';
  return role === 'org_admin';
}

export interface StudentIdState {
  idDocumentName?: string | null;
  /** How many documents are stored against the application. */
  documentCount: number;
  /** Null for rows an administrator created directly (no applicant-chosen password). */
  passwordHash?: string | null;
}

/**
 * Why a student application cannot be approved yet, or null. Blocks only when there is neither a recorded
 * ID file name nor any stored document. Admin-created rows (no password hash) are exempt.
 */
export function studentIdBlockReason(state: StudentIdState): string | null {
  if (state.passwordHash === null) return null;
  if (state.idDocumentName || state.documentCount > 0) return null;
  return 'This student has not uploaded a student ID or enrolment letter. Ask them to send one before you approve.';
}
