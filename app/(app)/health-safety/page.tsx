import { redirect } from 'next/navigation';

// The hazard checklist and library live in the Safety and Incident Reports; this address is kept for old links.
export default function HealthSafetyPage() {
    redirect('/safety-center?tab=hazards');
}
