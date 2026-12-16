import TechnicianVerificationPortal from '@/components/verify/TechnicianVerificationPortal';

export default function CertificateVerificationPage() {
  return (
    <TechnicianVerificationPortal
      variant="embedded"
      heading="Check a Technician or Certificate"
      description="Look up a technician in the national registry by registration number or name, or check a training certificate by its number. This is the same check the public sees."
    />
  );
}
