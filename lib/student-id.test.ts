import { describe, expect, it } from 'vitest';
import { mayViewApplicationDocument, studentIdBlockReason } from './student-id';
import { APPLICANT_ROLES } from './application-roles';

describe('student ID approval block', () => {
  it('blocks an application with no ID name and no documents', () => {
    expect(studentIdBlockReason({ idDocumentName: null, documentCount: 0, passwordHash: 'x' })).toMatch(/student ID/);
  });
  it('passes with a recorded ID name or any stored document', () => {
    expect(studentIdBlockReason({ idDocumentName: 'id.pdf', documentCount: 0, passwordHash: 'x' })).toBeNull();
    expect(studentIdBlockReason({ idDocumentName: null, documentCount: 1, passwordHash: 'x' })).toBeNull();
  });
  it('exempts rows an administrator created (no password hash)', () => {
    expect(studentIdBlockReason({ idDocumentName: null, documentCount: 0, passwordHash: null })).toBeNull();
  });
});

describe('student documents are HEVACRAZ only', () => {
  it('lets only org_admin open student documents', () => {
    expect(mayViewApplicationDocument('org_admin', 'student_application')).toBe(true);
    expect(mayViewApplicationDocument('nou_officer', 'student_application')).toBe(false);
  });
  it('keeps NOU access to other application documents', () => {
    expect(mayViewApplicationDocument('nou_officer', 'supplier_application')).toBe(true);
  });
  it('says HEVACRAZ reviews students', () => {
    expect(APPLICANT_ROLES.student.reviewFocus).toContain('HEVACRAZ reviews');
  });
});
