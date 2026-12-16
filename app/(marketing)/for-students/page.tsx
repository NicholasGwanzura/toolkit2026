import type { Metadata } from 'next';
import { RolePage } from '@/components/marketing/RolePage';
import { STUDENTS } from '@/components/marketing/role-content';

export const metadata: Metadata = {
  title: 'For Students | HEVACRAZ',
  description:
    'Register as a Polytechnic HVAC-R student in Zimbabwe: access Learning Hub courses, exams, refrigerant safety data and training events.',
};

export default function ForStudentsPage() {
  return <RolePage {...STUDENTS} />;
}
