import Link from 'next/link';
import { ArrowRight, BadgeCheck, Building2, CircleDashed, ShieldAlert, ShieldCheck, Truck, UserCheck } from 'lucide-react';
import { Notice, Panel, PanelLoading, StatTile, FOCUS_RING } from '@/components/dashboard/DashboardCard';
import { ApplicationStatusPill, STATUS_LABELS } from '@/components/supplier/applicationStatus';
import { DetailList } from '@/components/ui/DetailList';
import { BTN_PRIMARY, formatDate } from '@/components/supplier/styles';
import type { SupplierApplicationRecord } from '@/lib/api';
import type { ApprovedSupplier } from '@/types/index';

const QUICK_LINKS = [
  { href: '/supplier-compliance', label: "File This Month's Compliance Certificate", icon: ShieldCheck },
  { href: '/suppliers/reorder', label: 'Reorder Refrigerant', icon: Truck },
  { href: '/suppliers/verify-buyer', label: 'Verify a Buyer Before a Sale', icon: UserCheck },
];

export default function VendorOverview({
  application,
  approved,
  loading,
  error,
  email,
}: {
  application: SupplierApplicationRecord | undefined;
  approved: ApprovedSupplier | undefined;
  loading: boolean;
  error: boolean;
  email: string;
}) {
  if (loading) return <PanelLoading label="Loading your supplier record" className="h-40" />;
  if (error) return <Notice tone="danger" role="alert">Could not load your supplier record. Reload the page to try again.</Notice>;

  if (!application) {
    return (
      <Panel title="Your Registration" subtitle={`No supplier record is linked to ${email}`}>
        <div className="flex flex-col items-start gap-3 p-5 sm:p-6">
          <CircleDashed className="h-6 w-6 text-[#A8A29E]" aria-hidden="true" />
          <p className="max-w-2xl text-sm text-[#44403C]">
            Your supplier registration is not complete. Submit your company details for review. Reorders, buyer checks and the ledger open once your registration is approved.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/supplier-onboarding" className={BTN_PRIMARY}>Complete Registration <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
            <Link href="/contact" className={`inline-flex min-h-11 items-center text-sm font-semibold text-[#B45309] hover:underline ${FOCUS_RING}`}>Contact HEVACRAZ</Link>
          </div>
        </div>
      </Panel>
    );
  }

  const quotaNotSet = approved?.importQuotaKg == null;
  const quotaAttention = approved?.quotaStatus === 'near-limit' || approved?.quotaStatus === 'exceeded';

  return (
    <div className="space-y-6">
      {application.status !== 'approved' && (
        <Notice tone={application.status === 'rejected' ? 'danger' : 'warning'} icon={ShieldAlert} role="status">
          {application.status === 'rejected'
            ? 'Your supplier application was rejected. Contact HEVACRAZ to resolve it.'
            : 'Your supplier application is still being reviewed. Some features open once it is approved.'}
        </Notice>
      )}

      <section aria-label="Your supplier status" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Account Status"
          value={STATUS_LABELS[application.status]}
          note={`Submitted ${formatDate(application.submittedAt, false)}`}
          icon={BadgeCheck}
          attention={application.status !== 'approved'}
        />
        <StatTile
          label="Annual Import Quota"
          value={quotaNotSet ? 'Not set' : `${approved?.usagePercent ?? 0}%`}
          note={quotaNotSet ? 'An administrator sets this' : `${(approved?.totalSalesKg ?? 0).toLocaleString(undefined, { maximumFractionDigits: 1 })} of ${approved?.importQuotaKg?.toLocaleString()} kg sold this year`}
          icon={ShieldAlert}
          attention={quotaAttention}
        />
        <StatTile label="Refrigerants Supplied" value={application.refrigerantsSupplied.length} note={application.refrigerantsSupplied.join(', ') || 'None listed'} icon={Truck} />
        <StatTile label="Registration Number" value={application.registrationNumber || 'None'} note="Quote this when you contact HEVACRAZ" icon={Building2} />
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <Panel title="Your Company" subtitle={`Details on file for ${email}`}>
          <div className="space-y-4 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-base font-semibold text-[#1C1917]">{application.tradingName || application.companyName}</p>
              <ApplicationStatusPill status={application.status} />
            </div>
            <DetailList
              items={[
                { label: 'Province', value: application.province },
                { label: 'Supplier type', value: <span className="capitalize">{application.supplierType.replace('-', ' ')}</span> },
                { label: 'Contact', value: application.contactName },
                { label: 'Refrigerants', value: application.refrigerantsSupplied.join(', ') || 'None listed' },
              ]}
            />
          </div>
        </Panel>

        <Panel title="Quick Links">
          <ul className="space-y-2 p-4 sm:p-5">
            {QUICK_LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className={`flex min-h-11 items-center gap-3 rounded-lg border border-[#E5E0DB] px-3 py-2.5 text-sm font-medium text-[#1C1917] transition-colors hover:border-[#1C1917] ${FOCUS_RING}`}>
                  <link.icon className="h-4 w-4 text-[#7A6A54]" aria-hidden="true" />
                  {link.label}
                  <ArrowRight className="ml-auto h-4 w-4 text-[#78716C]" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
