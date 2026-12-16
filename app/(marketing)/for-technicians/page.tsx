import type { Metadata } from 'next';
import { RolePage } from '@/components/marketing/RolePage';
import { TECHNICIANS } from '@/components/marketing/role-content';

export const metadata: Metadata = {
  title: 'For Technicians | HEVACRAZ',
  description:
    'Register as an HVAC-R technician in Zimbabwe: a verifiable registry listing, a Certificate of Conformity workflow, field tools and training, with approval by HEVACRAZ and the National Ozone Unit.',
};

export default function ForTechniciansPage() {
  return <RolePage {...TECHNICIANS} />;
}
