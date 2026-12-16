import type { Metadata } from 'next';
import { RolePage } from '@/components/marketing/RolePage';
import { SUPPLIERS } from '@/components/marketing/role-content';

export const metadata: Metadata = {
  title: 'For Suppliers | HEVACRAZ',
  description:
    'Register as an approved refrigerant supplier in Zimbabwe: verify buyers before sale, submit reorders against your quota and keep compliance records for the National Ozone Unit.',
};

export default function ForSuppliersPage() {
  return <RolePage {...SUPPLIERS} />;
}
