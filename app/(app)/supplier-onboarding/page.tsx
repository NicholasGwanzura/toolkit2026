'use client';

import { useAuth } from '@/lib/auth';
import SupplierRegistrationForm from '@/components/SupplierRegistrationForm';
import { DashboardHeader, Notice, PanelLoading } from '@/components/dashboard/DashboardCard';

export default function SupplierOnboardingPage() {
  const { user, isLoading } = useAuth();
  if (isLoading) return <main className="mx-auto max-w-3xl p-4 py-10 sm:p-8"><PanelLoading label="Loading supplier onboarding" className="h-40" /></main>;
  if (!user || user.role !== 'vendor') {
    return (
      <main className="mx-auto max-w-3xl p-4 py-10 sm:p-8">
        <Notice tone="warning" role="alert">A supplier invitation is required to access this page.</Notice>
      </main>
    );
  }
  return (
    <main className="mx-auto max-w-3xl space-y-6 p-4 py-10 sm:p-8">
      <DashboardHeader
        title="Complete Your Supplier Profile"
        subtitle="Provide the same company, refrigerant and compliance details required for supplier registration."
      />
      <SupplierRegistrationForm inviteOnly invitedEmail={user.email} />
    </main>
  );
}
