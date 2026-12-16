import type { Metadata } from 'next';
import { CombinedRolePage } from '@/components/marketing/CombinedRolePage';
import { STUDENTS, TECHNICIANS } from '@/components/marketing/role-content';

export const metadata: Metadata = {
  title: 'RAC Technicians and Students | HEVACRAZ',
  description:
    'Register as an HVAC-R technician or Polytechnic student in Zimbabwe: a verifiable registry listing, Certificates of Conformity, field tools, free courses and refrigerant safety data.',
};

export default function ForTechniciansAndStudentsPage() {
  return (
    <CombinedRolePage
      eyebrow="RAC Technicians and Students"
      heading="Register on the National HVAC-R Registry"
      lead="Technicians get a verifiable listing and field tools; students get free courses and the record they carry into registration."
      roles={[
        { id: 'technicians', name: 'RAC Technicians', page: TECHNICIANS },
        { id: 'students', name: 'Students', page: STUDENTS },
      ]}
      closing={{ title: 'Ready to Register?', body: 'Apply online. Technicians are approved by HEVACRAZ and the National Ozone Unit; students by HEVACRAZ.' }}
    />
  );
}
