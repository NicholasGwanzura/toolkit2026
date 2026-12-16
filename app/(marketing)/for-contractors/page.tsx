import type { Metadata } from 'next';
import { RolePage } from '@/components/marketing/RolePage';
import { CONTRACTORS } from '@/components/marketing/role-content';

export const metadata: Metadata = {
  title: 'For Contractors | HEVACRAZ',
  description:
    'Register your HVAC-R contracting business in Zimbabwe: plan jobs, log refrigerant use, request Certificates of Conformity and verify the technicians you hire.',
};

export default function ForContractorsPage() {
  return <RolePage {...CONTRACTORS} />;
}
