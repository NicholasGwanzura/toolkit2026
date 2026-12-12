import { describe, expect, it } from 'vitest';
import { certificateExpiry, COC_STATUS_DISPLAY, passedAwaitingCertificate } from './certificates';

const exam = { id: 'e1', courseId: 'c1', courseTitle: 'R-290 handling', status: 'graded', passed: true, score: 80 };

describe('certificate status', () => {
  it('never calls an unapproved COC request approved or valid', () => {
    expect(COC_STATUS_DISPLAY.submitted.label).toBe('Awaiting review');
    expect(COC_STATUS_DISPLAY.rejected.label).toBe('Not approved');
  });

  it('expires two years after issue', () => {
    expect(certificateExpiry('2026-03-01T00:00:00.000Z').toISOString().slice(0, 10)).toBe('2028-03-01');
  });

  it('shows a passed exam as pending until its certificate is issued', () => {
    expect(passedAwaitingCertificate([exam], [])[0].next).toContain('trainer');
    expect(passedAwaitingCertificate([exam], [{ examSubmissionId: 'e1', courseTitle: exam.courseTitle, status: 'submitted-for-admin-approval' }])[0].next).toContain('administrator approval');
    expect(passedAwaitingCertificate([exam], [{ examSubmissionId: 'e1', courseTitle: exam.courseTitle, status: 'issued' }])).toEqual([]);
  });

  it('ignores failed and ungraded exams and lists a course once', () => {
    expect(passedAwaitingCertificate([{ ...exam, passed: false }, { ...exam, id: 'e2', status: 'submitted' }], [])).toEqual([]);
    expect(passedAwaitingCertificate([exam, { ...exam, id: 'e3' }], [])).toHaveLength(1);
  });
});
