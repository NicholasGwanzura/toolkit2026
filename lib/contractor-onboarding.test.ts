import { describe, expect, it } from 'vitest';
import { contractorFormErrors } from '@/lib/contractor-onboarding';
import { certificateProgress } from '@/lib/certificate-progress';

const complete = {
  companyName: 'A', contactName: 'B', phone: '1', tradeSpecialization: 'Other',
  yearsInOperation: '1-3 years', teamSize: 'Just me', hasSafetyCertification: 'No',
};

describe('contractorFormErrors', () => {
  it('accepts a complete form', () => expect(contractorFormErrors(complete, ['Retrofit'])).toEqual({}));
  it('names each missing field in screen order, including services', () => {
    expect(Object.keys(contractorFormErrors({ ...complete, companyName: ' ', teamSize: '' }, []))).toEqual(['companyName', 'teamSize', 'servicesOffered']);
  });
});

describe('certificateProgress', () => {
  it('follows the request for that exam', () => {
    expect(certificateProgress({ id: 's1' }, [])).toBe('Certificate: waiting for your trainer');
    expect(certificateProgress({ id: 's1' }, [{ examSubmissionId: 's1', status: 'submitted-for-admin-approval' }])).toContain('HEVACRAZ');
    expect(certificateProgress({ id: 's1' }, [{ examSubmissionId: 's1', status: 'admin-approved' }])).toBe('Certificate issued');
    expect(certificateProgress({ id: 's1' }, [{ examSubmissionId: 's2', status: 'admin-approved' }])).toContain('trainer');
  });
});
