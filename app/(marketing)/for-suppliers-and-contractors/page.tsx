import type { Metadata } from 'next';
import { CombinedRolePage } from '@/components/marketing/CombinedRolePage';
import { CONTRACTORS, SUPPLIERS } from '@/components/marketing/role-content';

export const metadata: Metadata = {
  title: 'Suppliers and Contractors | HEVACRAZ',
  description:
    'Register your refrigerant supply or HVAC-R contracting business in Zimbabwe: verify buyers and technicians, keep compliance records and request Certificates of Conformity.',
};

export default function ForSuppliersAndContractorsPage() {
  return (
    <CombinedRolePage
      eyebrow="Suppliers and Contractors"
      heading="Trade and Work Compliantly with Verified People"
      lead="Suppliers verify buyers before each sale; contractors plan jobs, keep records and hire registered technicians."
      roles={[
        { id: 'suppliers', name: 'Suppliers', page: SUPPLIERS },
        { id: 'contractors', name: 'Contractors', page: CONTRACTORS },
      ]}
      closing={{ title: 'Ready to Register Your Company?', body: 'Apply online. Approval is by HEVACRAZ and the National Ozone Unit.' }}
    />
  );
}
