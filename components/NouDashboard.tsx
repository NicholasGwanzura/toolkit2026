'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { jsPDF } from 'jspdf';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  ChevronRight,
  BarChart3,
  BookOpen,
  Building2,
  CheckCircle2,
  FileDown,
  PackageSearch,
  RefreshCcw,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  Users,
  Warehouse,
} from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { useToast } from '@/components/ui/Toast';
import { DetailList } from '@/components/ui/DetailList';
import { BADGE_SIZE } from '@/components/ui/compact';
import { formatDay, formatDateTime } from '@/lib/format-date';
import { FOCUS_RING, TextLink } from '@/components/dashboard/DashboardCard';
import { FirstChargePanel } from '@/components/dashboard/FirstChargePanel';
import { useCourses, useReorders, useVerifications, useSupplierApplications, useSupplierLedger, useSupplierComplianceApplications, useTechnicians, useGasLogs, useRecoveryTotals, useAdminDashboardSummary, setSupplierImportQuota, useNouQueueCounts } from '@/lib/api';
import { quotaUsage, salesForSupplier, type QuotaStatus } from '@/lib/supplier-quota';
import { describeUnknownGwp } from '@/lib/gwp-catalogue';
import { reconcileTechnicians } from '@/lib/nou-reconciliation';
import type { NOUDiscrepancyAlert, NOUGreyMarketAlert } from '@/types/index';
import { controlClass } from '@/components/ui/field-styles';

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Lets an administrator set or change a supplier's annual import quota in kg. */
function QuotaEditor({ supplierId, current }: { supplierId: string; current: number | null }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(current === null ? '' : String(current));
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState('');

  async function save() {
    setSaving(true);
    setProblem('');
    try {
      await setSupplierImportQuota(supplierId, value.trim() === '' ? null : Number(value));
      setEditing(false);
    } catch (err) {
      setProblem(err instanceof Error ? err.message : 'Could not save the quota.');
    } finally {
      setSaving(false);
    }
  }

  if (!editing) {
    return (
      <button type="button" onClick={() => setEditing(true)} className="text-xs font-semibold text-[#B45309] hover:underline">
        {current === null ? 'Set Annual Quota' : 'Change Quota'}
      </button>
    );
  }
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2">
        <input
          type="number"
          min="1"
          step="any"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          aria-label="Annual import quota in kilograms"
          placeholder="kg per year"
          className={controlClass('input', { size: 'sm', className: 'w-28' })}
        />
        <button type="button" onClick={save} disabled={saving} className="rounded bg-[#1C1917] px-2 py-1 text-xs font-semibold text-white disabled:opacity-50">
          {saving ? 'Saving…' : 'Save'}
        </button>
        <button type="button" onClick={() => setEditing(false)} className="text-xs text-[#57534E] hover:underline">Cancel</button>
      </div>
      {problem && <p className="text-xs text-red-700">{problem}</p>}
    </div>
  );
}

const REORDER_STATUS_LABELS = {
  pending_hevacraz: 'pending HEVACRAZ review',
  pending_nou: 'pending NOU review',
  approved: 'approved',
  rejected: 'rejected',
} as const;
const VERIFICATION_RESULT_LABELS = {
  valid: 'registered',
  expired: 'registration expired',
  revoked: 'registration not active',
  not_found: 'not found',
  not_verified: 'registration not verified',
} as const;
const VERIFICATION_METHOD_LABELS = { reg_number: 'registration number', qr: 'QR code', name: 'name' } as const;
const QUOTA_STATUS_LABELS: Record<QuotaStatus, string> = {
  'no-quota': 'No quota',
  'within-quota': 'Within quota',
  'near-limit': 'Near limit',
  exceeded: 'Exceeded',
};
const CERTIFICATE_TYPE_LABELS = {
  'distribution-compliance': 'Distribution compliance',
  'nou-reporting': 'NOU reporting',
  'traceability-audit': 'Traceability audit',
} as const;
const COMPLIANCE_STATUS_LABELS = {
  draft: 'Draft',
  submitted: 'Submitted',
  'under-review': 'Under review',
  approved: 'Approved',
  rejected: 'Rejected',
} as const;

function FlagsUnavailable({ state }: { state: 'loading' | 'error' }) {
  return (
    <p role={state === 'error' ? 'alert' : 'status'} className="rounded-lg border border-dashed border-[#E5E0DB] bg-[#FAFAF9] p-6 text-sm text-[#44403C]">
      {state === 'error' ? 'Could not load the records needed for these checks. Reload the page to try again.' : 'Checking records…'}
    </p>
  );
}

function AccessDenied() {
  const router = useRouter();

  return (
    <div className="rounded-lg border border-[#E5E0DB] bg-white p-6">
      <div className="flex items-start gap-4">
        <div className="bg-red-50 p-3 text-red-700">
          <ShieldAlert className="h-6 w-6" aria-hidden="true" />
        </div>
        <div className="space-y-2">
          <h2 className="text-xl font-bold text-[#1C1917]">Access Restricted</h2>
          <p className="max-w-2xl text-sm leading-6 text-[#44403C]">
            The NOU Compliance Dashboard is available to NOU officers and administrators only.
            Please use the dashboard or return once you have the correct permission set.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <button
              onClick={() => router.push('/dashboard')}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#B45309] px-4 text-sm font-semibold text-white hover:bg-[#92400E]"
            >
              Go to Dashboard
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              onClick={() => router.back()}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[#E5E0DB] px-4 text-sm font-semibold text-[#1C1917] hover:border-[#1C1917]"
            >
              Go Back
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** A figure tile that is itself the button: tap it to show how the figure is worked out. */
function KpiTile({ label, value, note, attention = false, children }: { label: string; value: string | number; note?: string; attention?: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="w-full self-start border border-[#E5E0DB] bg-white">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(o => !o)}
        className={`relative block w-full px-4 py-3.5 pr-10 text-left transition-colors hover:bg-[#FAFAF9] ${FOCUS_RING}`}
      >
        <span className="block text-sm font-medium text-[#57534E]">{label}</span>
        <span className={`mt-1 block font-mono text-2xl font-semibold tabular-nums ${attention ? 'text-[#B45309]' : 'text-[#1C1917]'}`} aria-live="polite">{value}</span>
        {note && <span className="mt-0.5 block text-xs text-[#78716C]">{note}</span>}
        <ChevronRight className={`absolute right-3 top-4 h-4 w-4 text-[#78716C] transition-transform ${open ? 'rotate-90' : ''}`} aria-hidden="true" />
      </button>
      {open && <div className="break-words border-t border-[#E5E0DB] px-4 py-3 text-sm leading-6 text-[#57534E]">{children}</div>}
    </div>
  );
}

/** A collapsible group of panels. The summary carries the title and, where it means something, a count. */
function Section({ id, title, count, defaultOpen = false, children }: { id?: string; title: string; count?: number | string; defaultOpen?: boolean; children: ReactNode }) {
  return (
    <details id={id} open={defaultOpen || undefined} className="group scroll-mt-20 border border-[#E5E0DB] bg-white">
      <summary className={`flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 sm:px-6 [&::-webkit-details-marker]:hidden ${FOCUS_RING}`}>
        <h2 className="text-base font-semibold text-[#1C1917]">{title}</h2>
        <span className="flex items-center gap-3">
          {count !== undefined && <span className="font-mono text-[13px] text-[#57534E]">{count}</span>}
          <ChevronRight className="h-4 w-4 shrink-0 text-[#78716C] transition-transform group-open:rotate-90" aria-hidden="true" />
        </span>
      </summary>
      <div className="space-y-6 border-t border-[#E5E0DB] p-4 sm:p-6">{children}</div>
    </details>
  );
}

function plural(n: number, one: string, many = `${one}s`) {
  return n === 1 ? one : many;
}

/**
 * In-page links (e.g. the Supplier Compliance action card) point at sections that sit inside
 * closed <details>. Browsers do not open them on a hash jump, so open the target and every
 * collapsed ancestor, then scroll to it.
 */
function useOpenDetailsOnHash() {
  useEffect(() => {
    const reveal = (hash: string = window.location.hash) => {
      const id = decodeURIComponent(hash.replace(/^.*#/, ''));
      if (!id) return;
      const target = document.getElementById(id);
      if (!target) return;
      for (let el: HTMLElement | null = target; el; el = el.parentElement) {
        if (el instanceof HTMLDetailsElement) el.open = true;
      }
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    const onHashChange = () => reveal();
    // Next.js <Link> changes the hash with pushState, which fires no hashchange: catch the click too.
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.('a[href*="#"]');
      const href = link?.getAttribute('href');
      if (href && (href.startsWith('#') || href.startsWith(`${window.location.pathname}#`))) {
        setTimeout(() => reveal(href), 0);
      }
    };
    reveal();
    window.addEventListener('hashchange', onHashChange);
    document.addEventListener('click', onClick);
    return () => {
      window.removeEventListener('hashchange', onHashChange);
      document.removeEventListener('click', onClick);
    };
  }, []);
}

export default function NouDashboard() {
  useOpenDetailsOnHash();
  const router = useRouter();
  const { user: session, isLoading } = useAuth();
  const { success } = useToast();

  const accessAllowed = session?.role === 'org_admin' || session?.role === 'nou_officer';
  const isAdmin = session?.role === 'org_admin';

  const { data: courses = [] } = useCourses();
  const { data: reorders = [], isLoading: reordersLoading, error: reordersError } = useReorders();
  const { data: verifications = [] } = useVerifications();
  const { data: techniciansData = [], isLoading: techniciansLoading, error: techniciansError } = useTechnicians(undefined, accessAllowed);
  const { data: registrySummary, error: registryError } = useAdminDashboardSummary('month', 'all');
  const { data: recoveryTotals, error: recoveryError } = useRecoveryTotals();

  const { data: supplierApplications = [] } = useSupplierApplications();
  const { data: nouQueue } = useNouQueueCounts();
  const { data: supplierLedger = [], isLoading: ledgerLoading, error: ledgerError } = useSupplierLedger();
  const { data: supplierComplianceApplications = [] } = useSupplierComplianceApplications();
  const { data: gasLogs = [], isLoading: gasLogsLoading, error: gasLogsError } = useGasLogs(undefined, undefined, 500);

  const topTechnicians = useMemo(
    () =>
      [...techniciansData]
        .sort((a, b) => {
          const aValid = a.certifications.filter(c => c.status === 'valid').length;
          const bValid = b.certifications.filter(c => c.status === 'valid').length;
          return bValid - aValid;
        })
        .slice(0, 4),
    [techniciansData]
  );
  const supplierReviewQueue = useMemo(
    () =>
      supplierApplications.filter(
        application => application.status === 'submitted' || application.status === 'under-review' || application.status === 'pending-nou'
      ),
    [supplierApplications]
  );
  const supplierStatusCounts = useMemo(
    () => ({
      submitted: supplierApplications.filter(application => application.status === 'submitted').length,
      underReview: supplierApplications.filter(application => application.status === 'under-review').length,
      approved: supplierApplications.filter(application => application.status === 'approved').length,
      rejected: supplierApplications.filter(application => application.status === 'rejected').length,
    }),
    [supplierApplications]
  );
  const supplierStatusStyles: Record<QuotaStatus, string> = {
    'no-quota': 'bg-[#E5E0DB] text-[#44403C]',
    'within-quota': 'bg-[#EEF3EE] text-[#2F4A2F]',
    'near-limit': 'bg-[#FEF3C7] text-[#78350F]',
    exceeded: 'bg-red-50 text-red-800',
  };

  // Live NOU figures. Purchases and recoveries come from the type recorded on each reorder, not
  // from guessing at the purpose text. Field recovery comes from technicians' own logs.
  const liveStats = useMemo(() => {
    const approved = reorders.filter(r => r.status === 'approved');
    const purchaseReorders = approved.filter(r => r.reorderType !== 'recovery');
    const recoveryReorders = approved.filter(r => r.reorderType === 'recovery');
    const totalPurchasedKg = purchaseReorders.reduce((sum, r) => sum + r.quantityKg, 0);
    const supplierRecoveredKg = recoveryReorders.reduce((sum, r) => sum + r.quantityKg, 0);
    const fieldRecoveredKg = recoveryTotals?.fieldRecoveredKg ?? 0;
    return {
      totalTechnicians: registrySummary?.technicians.total ?? 0,
      totalPurchasedKg,
      supplierRecoveredKg,
      fieldRecoveredKg,
      totalRecoveredKg: Math.round((supplierRecoveredKg + fieldRecoveredKg) * 10) / 10,
      emissionsAvoidedTonnes: recoveryTotals?.emissionsAvoidedTonnes ?? 0,
      unknownGwp: recoveryTotals?.unknownGwp ?? [],
    };
  }, [reorders, registrySummary, recoveryTotals]);

  // Refrigerant breakdown from approved reorders
  const refrigerantBreakdown = useMemo(() => {
    // Purchases only, to match the Purchased Kg card. Recovery returns are counted as recovered gas.
    const approved = reorders.filter(r => r.status === 'approved' && r.reorderType !== 'recovery');
    const byGas: Record<string, number> = {};
    for (const r of approved) {
      byGas[r.gasType] = (byGas[r.gasType] ?? 0) + r.quantityKg;
    }
    const total = Object.values(byGas).reduce((s, v) => s + v, 0);
    return Object.entries(byGas)
      .sort((a, b) => b[1] - a[1])
      .map(([refrigerant, purchasedKg]) => ({
        refrigerant,
        purchasedKg,
        percentage: total > 0 ? (purchasedKg / total) * 100 : 0,
      }));
  }, [reorders]);

  // Monthly purchase vs usage trend (last 6 months)
  const monthlyTrends = useMemo(() => {
    const today = new Date();
    const buckets: Array<{ key: string; month: string; purchasedKg: number; usedKg: number }> = [];
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      buckets.push({ key, month: MONTH_LABELS[d.getMonth()], purchasedKg: 0, usedKg: 0 });
    }
    for (const r of reorders) {
      if (r.status !== 'approved' || r.reorderType === 'recovery') continue;
      // Counted in the month the final approval was given, not the month it was requested.
      const created = new Date(r.nouReviewedAt ?? r.createdAt);
      const key = `${created.getFullYear()}-${String(created.getMonth() + 1).padStart(2, '0')}`;
      const bucket = buckets.find(b => b.key === key);
      if (bucket) bucket.purchasedKg += r.quantityKg;
    }
    for (const entry of supplierLedger) {
      if (entry.direction !== 'sale') continue;
      const created = new Date(entry.transactionDate);
      const key = `${created.getFullYear()}-${String(created.getMonth() + 1).padStart(2, '0')}`;
      const bucket = buckets.find(b => b.key === key);
      if (bucket) bucket.usedKg += entry.quantityKg;
    }
    return buckets.map(({ month, purchasedKg, usedKg }) => ({ month, purchasedKg, usedKg }));
  }, [reorders, supplierLedger]);

  // Approved suppliers, measured against the annual quota an administrator set for each one.
  // A supplier with no quota is shown as such; no figure is made up for them.
  const approvedSuppliers = useMemo(() => {
    const now = Date.now();
    return supplierApplications
      .filter(app => app.status === 'approved')
      .map(app => {
        const usage = quotaUsage({
          sales: salesForSupplier(supplierLedger, app.email),
          quotaKg: app.importQuotaKg,
          now,
        });
        return {
          id: app.id,
          name: app.companyName,
          refrigerants: app.refrigerantsSupplied,
          salesKg: usage.salesKg,
          importQuotaKg: usage.quotaKg,
          usagePercent: usage.usagePercent,
          quotaStatus: usage.status,
          province: app.province,
        };
      });
  }, [supplierApplications, supplierLedger]);

  const kpiState: 'loading' | 'error' | 'ready' =
    reordersError || registryError || recoveryError ? 'error'
      : reordersLoading || !registrySummary || !recoveryTotals ? 'loading'
        : 'ready';
  const showKpi = (value: string) => (kpiState === 'ready' ? value : kpiState === 'loading' ? '…' : '—');
  // Flags compare two data sets: with either one missing, every technician would look wrong.
  const flagsState: 'loading' | 'error' | 'ready' =
    ledgerError || gasLogsError || techniciansError ? 'error'
      : ledgerLoading || gasLogsLoading || techniciansLoading ? 'loading'
        : 'ready';
  const reportReady = kpiState === 'ready' && flagsState === 'ready';
  const reportFailed = kpiState === 'error' || flagsState === 'error';
  const kpis = useMemo(
    () => [
      { label: 'Registered Technicians', value: showKpi(String(liveStats.totalTechnicians)), hint: 'Across the registry', icon: Warehouse },
      { label: 'Purchased Kg', value: showKpi(liveStats.totalPurchasedKg.toLocaleString()), hint: 'Approved purchase reorders', icon: BarChart3 },
      { label: 'Recovered Kg', value: showKpi(liveStats.totalRecoveredKg.toLocaleString()), hint: `${liveStats.fieldRecoveredKg.toLocaleString()} kg in the field, ${liveStats.supplierRecoveredKg.toLocaleString()} kg supplier returns`, icon: RefreshCcw },
      { label: 'Emissions Avoided', value: showKpi(`${liveStats.emissionsAvoidedTonnes}t`), hint: liveStats.unknownGwp.length > 0 ? `CO2-eq, all time. Leaves out ${describeUnknownGwp(liveStats.unknownGwp)}: GWP unknown` : 'CO2-eq from recovered gas, all time', icon: ShieldCheck },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [liveStats, kpiState]
  );
  // Derived metrics for new KPI cards
  const pendingCourseApprovals = useMemo(
    () => (courses ?? []).filter(c => c.status === 'pending_nou').length,
    [courses]
  );
  const pendingReorderApprovals = useMemo(
    () => (reorders ?? []).filter(r => r.status === 'pending_nou').length,
    [reorders]
  );
  const activeCertifications = useMemo(
    () => techniciansData.reduce(
      (sum, tech) => sum + tech.certifications.filter(c => c.status === 'valid').length,
      0
    ),
    [techniciansData]
  );
  const now = new Date();
  const thisMonthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const verificationsThisMonth = useMemo(
    () => (verifications ?? []).filter(v => v.createdAt.startsWith(thisMonthStr)).length,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [verifications, thisMonthStr]
  );

  // Refrigerant volumes approved YTD grouped by gas type
  const approvedReordersByGas = useMemo(() => {
    const ytdStart = `${now.getFullYear()}-01-01`;
    const map: Record<string, number> = {};
    for (const r of (reorders ?? [])) {
      // Recovery returns are not purchases, matching the headline figure.
      if (r.status === 'approved' && r.reorderType !== 'recovery' && r.createdAt >= ytdStart) {
        map[r.gasType] = (map[r.gasType] ?? 0) + r.quantityKg;
      }
    }
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reorders]);

  const flaggedVerifications = useMemo(
    () => verifications
      .filter(v => v.result === 'not_found' || v.result === 'revoked' || v.result === 'not_verified')
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [verifications]
  );

  // Recent activity feed last 10 events sorted by createdAt desc
  const recentActivity = useMemo(() => {
    type ActivityEvent = {
      id: string;
      label: string;
      detail: string;
      at: string;
      kind: 'registration' | 'course' | 'reorder' | 'verification';
    };
    const events: ActivityEvent[] = [];

    // New technician registrations most recent 5
    techniciansData.slice(0, 5).forEach(tech => {
      events.push({
        id: `reg-${tech.id}`,
        label: `${tech.name} registered`,
        detail: `${tech.province}\n${tech.specialization}`,
        at: tech.registrationDate,
        kind: 'registration',
      });
    });

    // Course submissions
    for (const course of (courses ?? [])) {
      if (course.status === 'pending_nou' || course.status === 'approved' || course.status === 'rejected') {
        events.push({
          id: `course-${course.id}`,
          label: `Course "${course.title}" ${course.status === 'pending_nou' ? 'awaiting admin approval' : course.status}`,
          detail: `By ${course.lecturerName}`,
          at: course.updatedAt,
          kind: 'course',
        });
      }
    }

    // Reorder decisions
    for (const r of (reorders ?? [])) {
      events.push({
        id: `reorder-${r.id}`,
        label: `Reorder ${r.gasType} ${r.quantityKg} kg: ${REORDER_STATUS_LABELS[r.status]}`,
        detail: `${r.vendorName}`,
        at: r.createdAt,
        kind: 'reorder',
      });
    }

    // Verification flags (not_found / revoked = suspicious)
    for (const v of (verifications ?? [])) {
      if (v.result === 'not_found' || v.result === 'revoked' || v.result === 'not_verified') {
        events.push({
          id: `verif-${v.id}`,
          label: `Verification flag: ${VERIFICATION_RESULT_LABELS[v.result]} (${VERIFICATION_METHOD_LABELS[v.method]})`,
          detail: `By ${v.vendorName}\nQuery: "${v.query}"`,
          at: v.createdAt,
          kind: 'verification',
        });
      }
    }

    return events
      .sort((a, b) => (a.at > b.at ? -1 : 1))
      .slice(0, 10);
  }, [courses, reorders, verifications, techniciansData]);

  const vendorReportingSummary = useMemo(() => {
    const technicianLinkedSales = supplierLedger.filter(
      entry => entry.direction === 'sale' && entry.technicianId
    );

    return {
      technicianLinkedSales,
      totalReportedKg: technicianLinkedSales
        .filter(entry => entry.reportedToNou)
        .reduce((sum, entry) => sum + entry.quantityKg, 0),
      pendingNou: technicianLinkedSales.filter(entry => !entry.reportedToNou).length,
      certificateQueue: supplierComplianceApplications.filter(
        entry => entry.status === 'submitted' || entry.status === 'under-review'
      ).length,
    };
  }, [supplierComplianceApplications, supplierLedger]);

  // Per-technician purchase vs field-usage reconciliation, drawn from real ledger + gas log data:
  // vendor-recorded sales (purchasedKg) against what the technician actually logged charging (loggedUsageKg).
  const reconciliation = useMemo(
    () => reconcileTechnicians(supplierLedger, gasLogs, techniciansData),
    [supplierLedger, gasLogs, techniciansData]
  );
  const technicianReconciliation = reconciliation.rows;

  // Discrepancy: technician has both recorded purchases and logged usage, but the two don't
  // reconcile within a reasonable tolerance — a bookkeeping/reporting mismatch worth investigating.
  const discrepancyAlerts = useMemo((): NOUDiscrepancyAlert[] => {
    return technicianReconciliation
      .filter(t => t.purchasedKg > 0 && t.loggedUsageKg > 0)
      .map(t => ({ ...t, ratio: t.purchasedKg / t.loggedUsageKg }))
      .filter(t => t.ratio >= 1.5 || t.ratio <= 0.67)
      .map(t => ({
        id: `discrepancy-${t.technicianId}`,
        technicianId: t.technicianId,
        technicianName: t.technicianName,
        province: t.province,
        purchasedKg: t.purchasedKg,
        loggedUsageKg: t.loggedUsageKg,
        ratio: t.ratio,
        flagReason: t.ratio >= 1.5
          ? `Purchased ${t.purchasedKg.toFixed(1)} kg but only logged ${t.loggedUsageKg.toFixed(1)} kg of field usage`
          : `Logged ${t.loggedUsageKg.toFixed(1)} kg of field usage against only ${t.purchasedKg.toFixed(1)} kg of recorded purchases`,
        action: 'investigate' as const,
      }))
      .sort((a, b) => Math.max(b.ratio, 1 / b.ratio) - Math.max(a.ratio, 1 / a.ratio));
  }, [technicianReconciliation]);

  // Grey market: technician has logged field usage with zero recorded purchases through any
  // tracked supplier — the refrigerant they charged was never sourced through a compliant channel.
  const greyMarketAlerts = useMemo((): NOUGreyMarketAlert[] => {
    return technicianReconciliation
      .filter(t => t.loggedUsageKg > 0 && t.purchasedKg === 0)
      .map(t => ({
        id: `greymarket-${t.technicianId}`,
        technicianId: t.technicianId,
        technicianName: t.technicianName,
        province: t.province,
        loggedUsageKg: t.loggedUsageKg,
        alertReason: `Logged ${t.loggedUsageKg.toFixed(1)} kg of refrigerant charged with no matching purchase from a registered supplier`,
        action: 'investigate' as const,
      }))
      .sort((a, b) => b.loggedUsageKg - a.loggedUsageKg);
  }, [technicianReconciliation]);

  if (!session) {
    return (
      <div className="rounded-lg border border-[#E5E0DB] bg-white p-6">
        <div className="animate-pulse space-y-3">
          <div className="h-5 w-48 rounded bg-[#E5E0DB]" />
          <div className="h-4 w-80 rounded bg-[#E5E0DB]" />
          <div className="grid gap-4 md:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="h-28 bg-[#FAFAF9]" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!accessAllowed) {
    return <AccessDenied />;
  }

  const kpiByLabel = (label: string) => kpis.find(k => k.label === label)!;
  const purchasedKpi = kpiByLabel('Purchased Kg');
  const emissionsKpi = kpiByLabel('Emissions Avoided');
  const recoveredKpi = kpiByLabel('Recovered Kg');
  const techniciansKpi = kpiByLabel('Registered Technicians');
  const alertCount = flagsState === 'ready' ? discrepancyAlerts.length + greyMarketAlerts.length : undefined;
  const panelClass = 'border border-[#E5E0DB] bg-white p-4 sm:p-6';
  const emptyClass = 'border border-dashed border-[#E5E0DB] bg-[#FAFAF9] p-4 text-sm text-[#44403C]';
  const quotaDetails = (supplier: (typeof approvedSuppliers)[number]) => {
    const usage = supplier.usagePercent === null ? null : Math.round(supplier.usagePercent);
    return (
      <div className="space-y-1">
        <p className="font-mono text-[13px] font-semibold text-[#1C1917]">{usage === null ? 'No quota set' : `${usage}%`}</p>
        <p className="font-mono text-xs text-[#57534E]">
          {supplier.salesKg.toLocaleString()} kg sold this year
        </p>
        {supplier.importQuotaKg !== null && <p className="font-mono text-xs text-[#57534E]">Quota {supplier.importQuotaKg.toLocaleString()} kg</p>}
        {usage !== null && (
          <div className="h-2 bg-[#E5E0DB]">
            <div className="h-2 bg-[#1C1917]" style={{ width: `${Math.min(usage, 100)}%` }} />
          </div>
        )}
        {isAdmin && <QuotaEditor supplierId={supplier.id} current={supplier.importQuotaKg} />}
      </div>
    );
  };
  const quotaBadge = (supplier: (typeof approvedSuppliers)[number]) => (
    <span className={`${BADGE_SIZE} border-transparent ${supplierStatusStyles[supplier.quotaStatus]}`}>{QUOTA_STATUS_LABELS[supplier.quotaStatus]}</span>
  );
  const visibleMonths = monthlyTrends.filter(p => p.purchasedKg > 0 || p.usedKg > 0);
  const maxMonthKg = Math.max(1, ...visibleMonths.flatMap(p => [p.purchasedKg, p.usedKg]));

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold text-[#1C1917]">NOU Dashboard</h1>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-[#44403C]">
            Purchases, suppliers, recovery volumes and flagged discrepancies across the national RAC network.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
              disabled={!reportReady}
              aria-describedby={reportReady ? undefined : 'unep-report-unavailable'}
              onClick={() => {
                const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

                // Header bar
                doc.setFillColor(15, 23, 42);
                doc.rect(0, 0, 297, 30, 'F');
                doc.setFontSize(16);
                doc.setTextColor(255, 255, 255);
                doc.setFont('', 'bold');
                doc.text('UNEP COMPLIANCE REPORT NATIONAL REFRIGERATION PROGRAMME', 148.5, 18, { align: 'center' });

                doc.setFontSize(9);
                doc.setFont('', 'normal');
                doc.setTextColor(156, 163, 175);
                doc.text(`Republic of Zimbabwe  |  Generated: ${new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}`, 148.5, 25, { align: 'center' });

                // KPI Section
                doc.setFontSize(12);
                doc.setTextColor(15, 23, 42);
                doc.setFont('', 'bold');
                doc.text('Programme Summary', 20, 45);

                doc.setLineWidth(0.3);
                doc.setDrawColor(229, 231, 235);
                doc.line(20, 48, 277, 48);

                const kpiData = [
                  ['Registered Technicians', String(liveStats.totalTechnicians)],
                  ['Total Refrigerant Purchased (kg)', liveStats.totalPurchasedKg.toLocaleString()],
                  ['Total Refrigerant Recovered (kg)', liveStats.totalRecoveredKg.toLocaleString()],
                  ['Emissions Avoided (CO2-eq Tonnes)', String(liveStats.emissionsAvoidedTonnes)],
                  ['Active Discrepancy Flags', String(discrepancyAlerts.length)],
                  ['Grey Market Alerts', String(greyMarketAlerts.length)],
                ];

                kpiData.forEach(([label, val], i) => {
                  const x = i % 3 === 0 ? 20 : i % 3 === 1 ? 109 : 198;
                  const y = 58 + Math.floor(i / 3) * 22;
                  doc.setFillColor(248, 250, 252);
                  doc.rect(x, y - 8, 83, 18, 'F');
                  doc.setFontSize(7);
                  doc.setFont('', 'normal');
                  doc.setTextColor(107, 114, 128);
                  doc.text(label.toUpperCase(), x + 4, y - 1);
                  doc.setFontSize(13);
                  doc.setFont('', 'bold');
                  doc.setTextColor(15, 23, 42);
                  doc.text(val, x + 4, y + 7);
                });

                // Compliance note
                doc.setFontSize(8);
                doc.setFont('', 'normal');
                doc.setTextColor(107, 114, 128);
                doc.text('This report was generated in accordance with Montreal Protocol Article 7 reporting obligations.', 20, 115);
                doc.text('Data reflects current registry and field submissions. Figures are subject to final verification.', 20, 120);
                if (liveStats.unknownGwp.length > 0) {
                  doc.text(doc.splitTextToSize(`Emissions Avoided leaves out ${describeUnknownGwp(liveStats.unknownGwp)} because no GWP is known.`, 257), 20, 125);
                }

                // Footer
                doc.setFillColor(248, 250, 252);
                doc.rect(0, 190, 297, 10, 'F');
                doc.setFontSize(7);
                doc.setTextColor(107, 114, 128);
                doc.text('CONFIDENTIAL FOR OFFICIAL USE ONLY', 148.5, 196, { align: 'center' });

                doc.save(`UNEP-compliance-report-${new Date().toISOString().split('T')[0]}.pdf`);
                success('UNEP compliance report downloaded');
              }}
              className={`inline-flex min-h-11 items-center gap-2 border border-[#E5E0DB] bg-white px-4 text-sm font-semibold text-[#1C1917] transition-colors hover:border-[#1C1917] disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS_RING}`}
            >
              <FileDown className="h-4 w-4" aria-hidden="true" />
              Generate UNEP Report
            </button>
          <button
            onClick={() => {
              // Go to whichever list has something in it: discrepancies first, else the flagged checks.
              const attempts = discrepancyAlerts.length === 0 ? document.getElementById('verification-flags') : null;
              if (attempts instanceof HTMLDetailsElement) attempts.open = true;
              const target = attempts ?? document.getElementById('discrepancy-flags');
              const group = target?.parentElement?.closest('details');
              if (group) group.open = true;
              target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
            className={`inline-flex min-h-11 items-center gap-2 border border-[#1C1917] bg-[#1C1917] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#292524] ${FOCUS_RING}`}
          >
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
            Review Flags
          </button>
          {!reportReady && (
            <p id="unep-report-unavailable" role="status" className="w-full text-xs text-[#44403C]">
              {reportFailed ? 'The report is unavailable because some data could not be loaded. Reload the page to try again.' : 'The report is available once all data has loaded.'}
            </p>
          )}
        </div>
      </header>

      {/* Pending NOU Actions */}
      <section>
        <article className="border border-[#E5E0DB] bg-white p-4 sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <Activity className="h-5 w-5 shrink-0 text-[#5A7D5A]" aria-hidden="true" />
            <div>
              <h2 className="text-base font-semibold text-[#1C1917]">Pending NOU Actions</h2>
              <p className="text-sm text-[#57534E]">Items requiring NOU decision</p>
            </div>
          </div>

          <div className="space-y-3">
            {/* Course approval is an administrator action; officers would be turned away. */}
            {isAdmin && (
            <Link
              href="/learn/approvals"
              className={`flex w-full items-center justify-between rounded-lg border border-[#B45309]/40 bg-[#FEF3C7] p-4 text-left transition-colors hover:border-[#1C1917] ${FOCUS_RING}`}
            >
              <div className="flex min-w-0 items-center gap-3">
                <BookOpen className="h-5 w-5 shrink-0 text-[#B45309]" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[#1C1917]">Course Approvals</p>
                  <p className="text-sm text-[#78350F]">
                    {pendingCourseApprovals} course{pendingCourseApprovals !== 1 ? 's' : ''} awaiting approval
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-[#B45309]" aria-hidden="true" />
            </Link>
            )}

            <Link
              href="/nou/applications"
              className={`flex w-full items-center justify-between rounded-lg border border-[#E5E0DB] bg-[#FAFAF9] p-4 text-left transition-colors hover:border-[#1C1917] ${FOCUS_RING}`}
            >
              <div className="flex min-w-0 items-center gap-3">
                <ShieldCheck className="h-5 w-5 shrink-0 text-[#5A7D5A]" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[#1C1917]">Registration Approvals</p>
                  <p className="text-sm text-[#44403C]">
                    {nouQueue?.total ?? 0} registration{(nouQueue?.total ?? 0) !== 1 ? 's' : ''} recommended by HEVACRAZ awaiting final approval
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-[#5A7D5A]" aria-hidden="true" />
            </Link>

            <Link
              href="/suppliers/approvals"
              className={`flex w-full items-center justify-between rounded-lg border border-[#E5E0DB] bg-[#FAFAF9] p-4 text-left transition-colors hover:border-[#1C1917] ${FOCUS_RING}`}
            >
              <div className="flex min-w-0 items-center gap-3">
                <PackageSearch className="h-5 w-5 shrink-0 text-[#5A7D5A]" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[#1C1917]">Reorder Approvals</p>
                  <p className="text-sm text-[#44403C]">
                    {pendingReorderApprovals} reorder{pendingReorderApprovals !== 1 ? 's' : ''} awaiting NOU approval
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-[#5A7D5A]" aria-hidden="true" />
            </Link>

            {vendorReportingSummary.certificateQueue > 0 && (
              <Link
                href="#supplier-compliance"
                className={`flex w-full items-center justify-between rounded-lg border border-[#E5E0DB] bg-[#FAFAF9] p-4 text-left transition-colors hover:border-[#1C1917] ${FOCUS_RING}`}
              >
                <div className="flex items-center gap-3">
                  <ShieldCheck className="h-5 w-5 shrink-0 text-[#5A7D5A]" aria-hidden="true" />
                  <div>
                    <p className="font-semibold text-[#1C1917]">Supplier Compliance Certificates</p>
                    <p className="text-sm text-[#44403C]">
                      {vendorReportingSummary.certificateQueue} certificate{vendorReportingSummary.certificateQueue !== 1 ? 's' : ''} awaiting review
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#57534E]" aria-hidden="true" />
              </Link>
            )}

            {flaggedVerifications.length > 0 && (
              <details id="verification-flags" className="scroll-mt-20 rounded-lg border border-red-300 bg-red-50 p-4">
                <summary className="flex cursor-pointer items-center gap-3">
                  <ShieldAlert className="h-5 w-5 shrink-0 text-red-700" aria-hidden="true" />
                  <span>
                    <span className="block font-semibold text-[#1C1917]">Suspicious Verification Attempts</span>
                    <span className="block text-sm text-red-800">
                      {flaggedVerifications.length} flag{flaggedVerifications.length !== 1 ? 's' : ''}, possible unregistered buyer activity. Show attempts.
                    </span>
                  </span>
                </summary>
                <ul className="mt-3 max-h-72 divide-y divide-red-200 overflow-y-auto bg-white">
                  {flaggedVerifications.map(v => (
                    <li key={v.id} className="px-3 py-2 text-sm">
                      <p className="font-medium text-[#1C1917]">&ldquo;{v.query}&rdquo;: {VERIFICATION_RESULT_LABELS[v.result]}</p>
                      <p className="text-xs text-[#57534E]">
                        Checked by {v.vendorName} using {VERIFICATION_METHOD_LABELS[v.method]} on {formatDateTime(v.createdAt)}
                      </p>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </div>
        </article>
      </section>

      <section aria-label="Key figures" className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        <KpiTile label={purchasedKpi.label} value={purchasedKpi.value} note={purchasedKpi.hint}>
          <p>Approved reorders whose type is a purchase of new stock:</p>
          <ul className="mt-2 space-y-1">{approvedReordersByGas.map(([gas, kg]) => <li key={gas} className="flex justify-between gap-3"><span>{gas}</span><span className="font-mono tabular-nums">{kg.toLocaleString()} kg</span></li>)}</ul>
          <p className="mt-2">This breakdown is year-to-date; the headline figure is based on all approved reorders returned by the API.</p>
        </KpiTile>
        <KpiTile label={emissionsKpi.label} value={emissionsKpi.value} note={emissionsKpi.hint}>
          <p>Recovered kilograms × each gas&apos;s global warming potential, in tonnes of CO₂-equivalent to one decimal place. It counts both field recovery logs and supplier recovery returns, using the refrigerant catalogue. A gas with no known potential is left out of the total and named on the card.</p>
        </KpiTile>
        <KpiTile label="Active Certifications" value={activeCertifications} note="Valid certificates in the registry">
          <p>Counts individual technician certification records marked valid. Technicians without a valid certification do not contribute to this count.</p>
        </KpiTile>
        <KpiTile label="Verifications This Month" value={verificationsThisMonth} note="Supplier checks run">
          <p>Counts supplier verification records created in the current calendar month, based on the application’s local month boundary.</p>
        </KpiTile>
      </section>

      <Section title="More Figures">
        <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:gap-4 xl:grid-cols-3">
          <KpiTile label={techniciansKpi.label} value={techniciansKpi.value} note={techniciansKpi.hint}>
            <p>Counts every technician in the registry ({liveStats.totalTechnicians}), whatever their status, worked out in the database.</p>
          </KpiTile>
          <KpiTile label={recoveredKpi.label} value={recoveredKpi.value} note={recoveredKpi.hint}>
            <p>Refrigerant recovered in the field (the total of technicians&apos; recovery log entries, all time) plus approved reorders of type recovery return. Both are shown in the card note.</p>
          </KpiTile>
          <KpiTile label="Pending Course Approvals" value={pendingCourseApprovals} note="Awaiting admin approval" attention={pendingCourseApprovals > 0}>
            <p>Counts courses whose current status is pending_nou. Drafts and courses awaiting other review stages are not included.</p>
          </KpiTile>
        </div>
      </Section>

      <Section title="Suppliers" count={supplierReviewQueue.length}>
        <article className={panelClass}>
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <Building2 className="h-5 w-5 shrink-0 text-[#5A7D5A]" aria-hidden="true" />
            <div className="min-w-0">
              <h3 className="text-base font-semibold text-[#1C1917]">Supplier Review & Network</h3>
              <p className="text-sm text-[#57534E]">Queue intake, quota checks, and approved coverage</p>
            </div>
            {isAdmin && (
              <button
                onClick={() => router.push('/admin/suppliers/add')}
                className="inline-flex min-h-11 items-center gap-2 border border-[#E5E0DB] bg-white px-3 text-xs font-semibold text-[#44403C] transition-colors hover:bg-[#FAFAF9] sm:ml-auto"
              >
                <Building2 className="h-4 w-4" aria-hidden="true" />
                Invite Supplier
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ['Submitted', supplierStatusCounts.submitted],
              ['In Review', supplierStatusCounts.underReview],
              ['Approved', supplierStatusCounts.approved],
              ['Rejected', supplierStatusCounts.rejected],
            ].map(([label, n]) => (
              <div key={label} className="border border-[#E5E0DB] bg-[#FAFAF9] p-3">
                <p className="text-xs text-[#57534E]">{label}</p>
                <p className="mt-2 font-mono text-2xl font-semibold text-[#1C1917]">{n}</p>
              </div>
            ))}
          </div>

          <div className="mt-5 border border-[#B45309]/40 bg-[#FEF3C7] p-4">
            <div>
              <p className="text-sm font-semibold text-[#78350F]">Applications Awaiting Review</p>
              <p className="text-xs text-[#78350F]">
                <span className="font-mono">{supplierReviewQueue.length}</span> queued for traceability and compliance checks
              </p>
            </div>

            <div className="mt-4 space-y-3">
              {supplierReviewQueue.length === 0 ? (
                <div className="border border-dashed border-[#B45309]/40 bg-white p-4 text-sm text-[#78350F]">
                  No supplier applications are waiting right now. New submissions from the supplier
                  registration flow will appear here automatically.
                </div>
              ) : (
                supplierReviewQueue.slice(0, 3).map((application) => (
                  <div key={application.id} className="border border-[#E5E0DB] bg-white p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold text-[#1C1917]">{application.companyName}</p>
                        <p className="text-sm text-[#57534E]">{application.city || 'City pending'}</p>
                        {application.province && application.province !== application.city && (
                          <p className="text-xs text-[#57534E]">{application.province}</p>
                        )}
                      </div>
                      <span className={`${BADGE_SIZE} border-transparent bg-[#FEF3C7] text-[#78350F]`}>
                        {application.status === 'pending-nou' ? 'Awaiting NOU' : application.status === 'under-review' ? 'Under review' : 'Submitted'}
                      </span>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {application.refrigerantsSupplied.slice(0, 3).map((refrigerant) => (
                        <span key={refrigerant} className={`${BADGE_SIZE} border-transparent bg-[#E5E0DB] font-mono text-[#44403C]`}>
                          {refrigerant}
                        </span>
                      ))}
                    </div>
                    <p className="mt-3 text-xs text-[#57534E]">
                      Submitted <span className="font-mono">{formatDay(application.submittedAt)}</span>
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="mt-5">
            {approvedSuppliers.length === 0 ? (
              <div className="border border-[#E5E0DB] px-4 py-6 text-sm text-[#57534E]">
                No approved suppliers yet. Approved applications will appear here with quota data.
              </div>
            ) : (
              <>
                <ul className="space-y-3 sm:hidden">
                  {approvedSuppliers.map((supplier) => (
                    <li key={supplier.id} className="border border-[#E5E0DB] p-4">
                      <p className="font-semibold text-[#1C1917]">{supplier.name}</p>
                      <p className="mb-3 text-xs text-[#57534E]">{supplier.province}</p>
                      <DetailList
                        columns={1}
                        items={[
                          { label: 'Refrigerants', value: supplier.refrigerants.join(', '), mono: true },
                          { label: 'Usage', value: quotaDetails(supplier) },
                          { label: 'Status', value: quotaBadge(supplier) },
                        ]}
                      />
                    </li>
                  ))}
                </ul>
                <div className="hidden overflow-x-auto border border-[#E5E0DB] sm:block">
                  <div className="min-w-[500px]">
                    <div className="grid grid-cols-[1.5fr_1fr_1fr_0.9fr] gap-3 border-b border-[#E5E0DB] bg-[#FAFAF9] px-4 py-3 text-xs font-semibold text-[#57534E]">
                      <span>Supplier</span>
                      <span>Refrigerants</span>
                      <span>Usage</span>
                      <span>Status</span>
                    </div>
                    <div className="divide-y divide-[#E5E0DB]">
                      {approvedSuppliers.map((supplier) => (
                        <div key={supplier.id} className="grid grid-cols-[1.5fr_1fr_1fr_0.9fr] gap-3 px-4 py-4 text-sm">
                          <div>
                            <p className="font-semibold text-[#1C1917]">{supplier.name}</p>
                            <p className="text-xs text-[#57534E]">{supplier.province}</p>
                          </div>
                          <div className="font-mono text-[13px] text-[#44403C]">{supplier.refrigerants.join(', ')}</div>
                          {quotaDetails(supplier)}
                          <div>{quotaBadge(supplier)}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </article>

        <details id="supplier-compliance" className="group scroll-mt-20 border border-[#E5E0DB] bg-white">
          <summary className={`flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 sm:px-6 [&::-webkit-details-marker]:hidden ${FOCUS_RING}`}>
            <h3 className="flex items-center gap-3 text-base font-semibold text-[#1C1917]">
              <ShieldCheck className="h-5 w-5 shrink-0 text-[#5A7D5A]" aria-hidden="true" />
              Supplier Compliance Certificates
            </h3>
            <span className="flex items-center gap-3">
              <span className="font-mono text-[13px] text-[#57534E]">{vendorReportingSummary.certificateQueue}</span>
              <ChevronRight className="h-4 w-4 shrink-0 text-[#78716C] transition-transform group-open:rotate-90" aria-hidden="true" />
            </span>
          </summary>
          <div className="space-y-3 border-t border-[#E5E0DB] p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-[#57534E]">Supplier certificate requests currently in the compliance pipeline</p>
              {isAdmin && <TextLink href="/admin/supplier-compliance">Review</TextLink>}
            </div>
            {supplierComplianceApplications.length === 0 ? (
              <div className={emptyClass}>No supplier compliance certificate requests have been submitted yet.</div>
            ) : (
              supplierComplianceApplications.slice(0, 4).map((entry) => (
                <div key={entry.id} className="border border-[#E5E0DB] bg-[#FAFAF9] p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-[#1C1917]">{entry.supplierName}</p>
                      <p className="text-sm text-[#57534E]">{CERTIFICATE_TYPE_LABELS[entry.certificateType]}</p>
                      <p className="font-mono text-xs text-[#57534E]">{entry.monthCoverage}</p>
                    </div>
                    <span className={`${BADGE_SIZE} border-[#E5E0DB] bg-white text-[#44403C]`}>
                      {COMPLIANCE_STATUS_LABELS[entry.status]}
                    </span>
                  </div>
                  <p className="mt-3 text-sm text-[#44403C]">{entry.supportingSummary}</p>
                </div>
              ))
            )}
          </div>
        </details>
      </Section>

      <Section title="Refrigerant Flows">
        <FirstChargePanel />

        <article className={panelClass}>
          <div className="mb-5 flex items-center gap-3">
            <BarChart3 className="h-5 w-5 shrink-0 text-[#5A7D5A]" aria-hidden="true" />
            <div>
              <h3 className="text-base font-semibold text-[#1C1917]">Refrigerant Volumes Approved</h3>
              <p className="text-sm text-[#57534E]">Approved purchases grouped by gas type</p>
            </div>
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <div>
              <h4 className="mb-3 text-sm font-semibold text-[#1C1917]">Year to Date <span className="font-mono font-normal text-[#57534E]">{now.getFullYear()}</span></h4>
              {approvedReordersByGas.length === 0 ? (
                <div className={emptyClass}>No approved purchases this year yet.</div>
              ) : (
                <div className="space-y-4">
                  {(() => {
                    const maxKg = Math.max(...approvedReordersByGas.map(([, kg]) => kg), 1);
                    return approvedReordersByGas.map(([gas, kg]) => (
                      <div key={gas} className="space-y-1">
                        <div className="flex items-center justify-between gap-3 text-sm">
                          <span className="font-medium text-[#44403C]">{gas}</span>
                          <span className="font-mono font-semibold text-[#1C1917]">{kg.toLocaleString()} kg</span>
                        </div>
                        <div className="h-3 bg-[#E5E0DB]">
                          <div className="h-3 bg-[#5A7D5A]" style={{ width: `${(kg / maxKg) * 100}%` }} />
                        </div>
                      </div>
                    ));
                  })()}
                </div>
              )}
            </div>
            <div>
              <h4 className="mb-3 text-sm font-semibold text-[#1C1917]">All Time</h4>
              {refrigerantBreakdown.length === 0 ? (
                <div className={emptyClass}>No approved refrigerant purchases recorded yet.</div>
              ) : (
                <div className="space-y-4">
                  {refrigerantBreakdown.map(item => (
                    <div key={item.refrigerant} className="space-y-1">
                      <div className="flex items-center justify-between gap-3 text-sm">
                        <span className="font-medium text-[#44403C]">{item.refrigerant}</span>
                        <span className="font-mono font-semibold text-[#1C1917]">{item.purchasedKg.toLocaleString()} kg</span>
                      </div>
                      <div className="h-3 bg-[#E5E0DB]">
                        <div className="h-3 bg-[#1C1917]" style={{ width: `${Math.min(item.percentage, 100)}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </article>

        <article className={panelClass}>
          <div className="mb-5">
            <h3 className="text-base font-semibold text-[#1C1917]">Monthly Purchases vs Supplier Sales</h3>
            <p className="text-sm text-[#57534E]">Last 6 months of approved reorders and supplier sales</p>
          </div>
          {visibleMonths.length === 0 ? (
            <p className="text-sm text-[#44403C]">No approved reorders or supplier sales in the last 6 months.</p>
          ) : (
            <div className="space-y-4">
              {visibleMonths.map(point => (
                <div key={point.month} className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-x-3 text-sm">
                    <span className="font-medium text-[#44403C]">{point.month}</span>
                    <span className="font-mono text-xs text-[#57534E]">
                      {point.purchasedKg} kg purchased / {point.usedKg} kg sold
                    </span>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div className="h-3 bg-[#E5E0DB]">
                      <div className="h-3 bg-[#1C1917]" style={{ width: `${(point.purchasedKg / maxMonthKg) * 100}%` }} />
                    </div>
                    <div className="h-3 bg-[#E5E0DB]">
                      <div className="h-3 bg-[#5A7D5A]" style={{ width: `${(point.usedKg / maxMonthKg) * 100}%` }} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </article>

        <article className={panelClass}>
          <div className="mb-4 flex items-center gap-3">
            <FileDown className="h-5 w-5 shrink-0 text-[#5A7D5A]" aria-hidden="true" />
            <div>
              <h3 className="text-base font-semibold text-[#1C1917]">Supplier-Linked Refrigerant Logs</h3>
              <p className="text-sm text-[#57534E]">Supplier sales tied to registered technicians</p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="border border-[#E5E0DB] bg-[#FAFAF9] p-4">
              <p className="text-xs text-[#57534E]">Technician-linked sales</p>
              <p className="mt-2 font-mono text-3xl font-semibold text-[#1C1917]">{vendorReportingSummary.technicianLinkedSales.length}</p>
            </div>
            <div className="border border-[#E5E0DB] bg-[#FAFAF9] p-4">
              <p className="text-xs text-[#57534E]">Reported to NOU</p>
              <p className="mt-2 font-mono text-3xl font-semibold text-[#1C1917]">{vendorReportingSummary.totalReportedKg} kg</p>
            </div>
            <div className="border border-[#E5E0DB] bg-[#FAFAF9] p-4">
              <p className="text-xs text-[#57534E]">Pending supplier filings</p>
              <p className="mt-2 font-mono text-3xl font-semibold text-[#1C1917]">{vendorReportingSummary.pendingNou}</p>
            </div>
          </div>

          <div className="mt-5">
            {vendorReportingSummary.technicianLinkedSales.length === 0 ? (
              <div className="border border-[#E5E0DB] px-4 py-6 text-sm text-[#57534E]">
                No supplier-linked technician sales have been filed yet.
              </div>
            ) : (
              <>
                <ul className="space-y-3 sm:hidden">
                  {vendorReportingSummary.technicianLinkedSales.slice(0, 5).map((entry) => (
                    <li key={entry.id} className="border border-[#E5E0DB] p-4">
                      <div className="mb-3 flex items-start justify-between gap-3">
                        <p className="min-w-0 font-semibold text-[#1C1917]">{entry.counterpartyName}</p>
                        <span className={`${BADGE_SIZE} border-transparent ${entry.reportedToNou ? 'bg-[#EEF3EE] text-[#2F4A2F]' : 'bg-[#FEF3C7] text-[#78350F]'}`}>
                          {entry.reportedToNou ? 'Filed' : 'Pending'}
                        </span>
                      </div>
                      <DetailList
                        columns={1}
                        items={[
                          { label: 'Registration Number', value: entry.technicianRegistrationNumber ?? 'Reg. pending', mono: true },
                          { label: 'Company', value: entry.counterpartyCompany ?? 'Company pending' },
                          { label: 'Supplier', value: entry.supplierName },
                          { label: 'Refrigerant', value: `${entry.refrigerant}, ${entry.quantityKg} kg`, mono: true },
                        ]}
                      />
                    </li>
                  ))}
                </ul>
                <div className="hidden overflow-x-auto border border-[#E5E0DB] sm:block">
                  <div className="min-w-[520px]">
                    <div className="grid grid-cols-[1.2fr_1fr_0.8fr_0.8fr] gap-3 border-b border-[#E5E0DB] bg-[#FAFAF9] px-4 py-3 text-xs font-semibold text-[#57534E]">
                      <span>Technician</span>
                      <span>Supplier</span>
                      <span>Refrigerant</span>
                      <span>NOU</span>
                    </div>
                    <div className="divide-y divide-[#E5E0DB]">
                      {vendorReportingSummary.technicianLinkedSales.slice(0, 5).map((entry) => (
                        <div key={entry.id} className="grid grid-cols-[1.2fr_1fr_0.8fr_0.8fr] gap-3 px-4 py-4 text-sm">
                          <div>
                            <p className="font-semibold text-[#1C1917]">{entry.counterpartyName}</p>
                            <p className="font-mono text-xs text-[#57534E]">{entry.technicianRegistrationNumber ?? 'Reg. pending'}</p>
                            <p className="text-xs text-[#57534E]">{entry.counterpartyCompany ?? 'Company pending'}</p>
                          </div>
                          <div className="text-[#44403C]">{entry.supplierName}</div>
                          <div className="text-[#44403C]">
                            <p>{entry.refrigerant}</p>
                            <p className="font-mono text-xs text-[#57534E]">{entry.quantityKg} kg</p>
                          </div>
                          <div>
                            <span className={`${BADGE_SIZE} border-transparent ${entry.reportedToNou ? 'bg-[#EEF3EE] text-[#2F4A2F]' : 'bg-[#FEF3C7] text-[#78350F]'}`}>
                              {entry.reportedToNou ? 'Filed' : 'Pending'}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </article>
      </Section>

      <Section title="Alerts" count={alertCount} defaultOpen={(alertCount ?? 0) > 0}>
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <article id="discrepancy-flags" className={`scroll-mt-20 ${panelClass}`}>
            <div className="mb-4 flex items-center gap-3">
              <AlertTriangle className="h-5 w-5 shrink-0 text-[#B45309]" aria-hidden="true" />
              <div>
                <h3 className="text-base font-semibold text-[#1C1917]">Discrepancy Alerts</h3>
                <p className="text-sm text-[#57534E]">Technicians flagged for follow-up</p>
                {gasLogs.length >= 500 && (
                  <p className="mt-1 text-xs text-[#78350F]">Logged usage here comes from the latest 500 gas logs only, so older usage is not counted. Check a flagged technician&apos;s own log before acting.</p>
                )}
              </div>
            </div>

            {flagsState !== 'ready' ? (
              <FlagsUnavailable state={flagsState} />
            ) : discrepancyAlerts.length === 0 ? (
              <div className={emptyClass}>No discrepancy alerts detected in the current reporting period.</div>
            ) : (
              <div className="space-y-3">
                {discrepancyAlerts.slice(0, 5).map((alert) => (
                  <div key={alert.id} className="border border-[#B45309]/40 bg-[#FEF3C7] p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold text-[#1C1917]">{alert.technicianName}</p>
                        <p className="text-xs text-[#57534E]">{alert.province}</p>
                      </div>
                      <span className={`${BADGE_SIZE} border-transparent bg-white font-mono text-[#78350F]`}>
                        {alert.ratio.toFixed(1)}x ratio
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-[#44403C]">{alert.flagReason}</p>
                  </div>
                ))}
              </div>
            )}
          </article>

          <article className={panelClass}>
            <div className="mb-4 flex items-center gap-3">
              <ShieldAlert className="h-5 w-5 shrink-0 text-red-700" aria-hidden="true" />
              <div>
                <h3 className="text-base font-semibold text-[#1C1917]">Grey Market Detection</h3>
                <p className="text-sm text-[#57534E]">Logs without matching purchase records</p>
              </div>
            </div>

            {flagsState === 'ready' && reconciliation.unlinked.accounts > 0 && (
              <p className="mb-3 border border-[#E5E0DB] bg-[#FAFAF9] px-3 py-2 text-xs text-[#44403C]">
                {reconciliation.unlinked.kg.toFixed(1)} kg of charges from {reconciliation.unlinked.accounts} account{reconciliation.unlinked.accounts === 1 ? '' : 's'} with no matching registry record {reconciliation.unlinked.accounts === 1 ? 'is' : 'are'} not checked here.
              </p>
            )}

            {flagsState !== 'ready' ? (
              <FlagsUnavailable state={flagsState} />
            ) : greyMarketAlerts.length === 0 ? (
              <div className={emptyClass}>No grey market flags detected. Supplier submissions within expected ranges.</div>
            ) : (
              <div className="space-y-3">
                {greyMarketAlerts.slice(0, 5).map((alert) => (
                  <div key={alert.id} className="border border-red-300 bg-red-50 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold text-[#1C1917]">{alert.technicianName}</p>
                        <p className="text-xs text-[#57534E]">{alert.province}</p>
                      </div>
                      <span className={`${BADGE_SIZE} border-transparent bg-red-100 font-mono text-red-800`}>
                        {alert.loggedUsageKg.toFixed(1)} kg
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-[#44403C]">{alert.alertReason}</p>
                  </div>
                ))}
              </div>
            )}
          </article>
        </div>
      </Section>

      <Section title="Activity" count={recentActivity.length}>
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.4fr_1fr]">
          <article className={panelClass}>
            <div className="mb-5 flex items-center gap-3">
              <Users className="h-5 w-5 shrink-0 text-[#5A7D5A]" aria-hidden="true" />
              <div>
                <h3 className="text-base font-semibold text-[#1C1917]">Recent System Activity</h3>
                <p className="text-sm text-[#57534E]">Last 10 events across the platform</p>
              </div>
            </div>

            <div className="divide-y divide-[#E5E0DB]">
              {recentActivity.length === 0 ? (
                <p className="py-4 text-sm text-[#57534E]">No recent activity to display.</p>
              ) : (
                recentActivity.map(event => {
                  const kindStyles: Record<typeof event.kind, string> = {
                    registration: 'border-[#5A7D5A]/40 bg-[#EEF3EE] text-[#2F4A2F]',
                    course: 'border-[#B45309]/40 bg-[#FEF3C7] text-[#78350F]',
                    reorder: 'border-[#E5E0DB] bg-[#FAFAF9] text-[#44403C]',
                    verification: 'border-red-300 bg-red-50 text-red-800',
                  };
                  const kindLabels: Record<typeof event.kind, string> = {
                    registration: 'Registration',
                    course: 'Course',
                    reorder: 'Reorder',
                    verification: 'Verification',
                  };
                  return (
                    <div key={event.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-start sm:gap-3">
                      <span className={`${BADGE_SIZE} ${kindStyles[event.kind]}`}>{kindLabels[event.kind]}</span>
                      <div className="min-w-0 flex-1">
                        <p className="break-words text-sm font-medium text-[#1C1917]">{event.label}</p>
                        <p className="whitespace-pre-line break-words text-xs text-[#57534E]">{event.detail}</p>
                      </div>
                      <span className="shrink-0 font-mono text-xs text-[#57534E]">{formatDay(event.at)}</span>
                    </div>
                  );
                })
              )}
            </div>
          </article>

          <article className={panelClass}>
            <div className="mb-4 flex items-center gap-3">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-[#5A7D5A]" aria-hidden="true" />
              <div>
                <h3 className="text-base font-semibold text-[#1C1917]">Regional Snapshot</h3>
                <p className="text-sm text-[#57534E]">Top technicians in the current dataset</p>
              </div>
            </div>

            <div className="space-y-3">
              {topTechnicians.length === 0 ? (
                <div className={emptyClass}>No technicians registered yet.</div>
              ) : (
                topTechnicians.map((tech, index) => (
                  <div key={tech.id} className="border border-[#E5E0DB] bg-[#FAFAF9] p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold text-[#1C1917]">
                          {index + 1}. {tech.name}
                        </p>
                        <p className="text-sm text-[#57534E]">{tech.province}</p>
                        <p className="text-xs text-[#57534E]">{tech.specialization}</p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="font-mono text-sm font-semibold text-[#1C1917]">
                          {tech.certifications.length} {plural(tech.certifications.length, 'cert')}
                        </p>
                        <p className="text-xs text-[#57534E]">{tech.status}</p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </article>
        </div>
      </Section>
    </div>
  );
}
