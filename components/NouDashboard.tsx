'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { jsPDF } from 'jspdf';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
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
import { Drilldown } from '@/components/ui/Drilldown';
import { FOCUS_RING, StatTile, TextLink } from '@/components/dashboard/DashboardCard';
import { FirstChargePanel } from '@/components/dashboard/FirstChargePanel';
import { useCourses, useReorders, useVerifications, useSupplierApplications, useSupplierLedger, useSupplierComplianceApplications, useTechnicians, useGasLogs, useRecoveryTotals, useAdminDashboardSummary, setSupplierImportQuota } from '@/lib/api';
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

export default function NouDashboard() {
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
        application => application.status === 'submitted' || application.status === 'under-review'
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
        detail: `${tech.province} · ${tech.specialization}`,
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
          detail: `By ${v.vendorName} query: "${v.query}"`,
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

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-[#E5E0DB] bg-white p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#57534E]">
              National Compliance Oversight Unit
            </p>
            <h1 className="text-2xl font-semibold text-[#1C1917]">
              NOU Dashboard
            </h1>
            <p className="max-w-2xl text-sm leading-6 text-[#44403C]">
              Track refrigerant purchases, approved suppliers, recovery volumes, and flagged
              discrepancies across the national RAC network.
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
                doc.text(`Republic of Zimbabwe  |  Generated: ${new Date().toLocaleDateString('en-ZW', { day: 'numeric', month: 'long', year: 'numeric' })}`, 148.5, 25, { align: 'center' });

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
              className={`inline-flex min-h-11 items-center gap-2 rounded-lg border border-[#E5E0DB] bg-white px-4 text-sm font-semibold text-[#1C1917] transition-colors hover:border-[#1C1917] disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS_RING}`}
            >
              <FileDown className="h-4 w-4" aria-hidden="true" />
              Generate UNEP Report
            </button>
            <button
              onClick={() => {
                // Go to whichever list has something in it: discrepancies first, else the flagged checks.
                const attempts = discrepancyAlerts.length === 0 ? document.getElementById('verification-flags') : null;
                if (attempts instanceof HTMLDetailsElement) attempts.open = true;
                (attempts ?? document.getElementById('discrepancy-flags'))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className={`inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#B45309] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#92400E] ${FOCUS_RING}`}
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
        </div>
      </section>

      {/* Pending NOU Actions + Recent Activity */}
      <section className="grid gap-6 xl:grid-cols-[1fr_1.4fr]">
        <article className="rounded-lg border border-[#E5E0DB] bg-white p-6">
          <div className="mb-5 flex items-center gap-3">
            <Activity className="h-5 w-5 text-[#5A7D5A]" aria-hidden="true" />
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
              <div className="flex items-center gap-3">
                <BookOpen className="h-5 w-5 text-[#B45309]" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[#1C1917]">Course Approvals</p>
                  <p className="text-sm text-[#78350F]">
                    {pendingCourseApprovals} course{pendingCourseApprovals !== 1 ? 's' : ''} awaiting approval
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-[#B45309]" aria-hidden="true" />
            </Link>
            )}

            <Link
              href="/suppliers/approvals"
              className={`flex w-full items-center justify-between rounded-lg border border-[#E5E0DB] bg-[#FAFAF9] p-4 text-left transition-colors hover:border-[#1C1917] ${FOCUS_RING}`}
            >
              <div className="flex items-center gap-3">
                <PackageSearch className="h-5 w-5 text-[#5A7D5A]" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[#1C1917]">Reorder Approvals</p>
                  <p className="text-sm text-[#44403C]">
                    {pendingReorderApprovals} reorder{pendingReorderApprovals !== 1 ? 's' : ''} awaiting NOU approval
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-[#5A7D5A]" aria-hidden="true" />
            </Link>

            {vendorReportingSummary.certificateQueue > 0 && (
              <Link
                href="#supplier-compliance"
                className={`flex w-full items-center justify-between rounded-lg border border-[#E5E0DB] bg-[#FAFAF9] p-4 text-left transition-colors hover:border-[#1C1917] ${FOCUS_RING}`}
              >
                <div className="flex items-center gap-3">
                  <ShieldCheck className="h-5 w-5 text-[#5A7D5A]" aria-hidden="true" />
                  <div>
                    <p className="font-semibold text-[#1C1917]">Supplier Compliance Certificates</p>
                    <p className="text-sm text-[#44403C]">
                      {vendorReportingSummary.certificateQueue} certificate{vendorReportingSummary.certificateQueue !== 1 ? 's' : ''} awaiting review
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-[#57534E]" aria-hidden="true" />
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
                        Checked by {v.vendorName} using {VERIFICATION_METHOD_LABELS[v.method]} on {new Intl.DateTimeFormat('en-ZW', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(v.createdAt))}
                      </p>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </div>
        </article>

        <article className="rounded-lg border border-[#E5E0DB] bg-white p-6">
          <div className="mb-5 flex items-center gap-3">
            <Users className="h-5 w-5 text-[#5A7D5A]" aria-hidden="true" />
            <div>
              <h2 className="text-base font-semibold text-[#1C1917]">Recent System Activity</h2>
              <p className="text-sm text-[#57534E]">Last 10 events across the platform</p>
            </div>
          </div>

          <div className="divide-y divide-[#E5E0DB]">
            {recentActivity.length === 0 ? (
              <p className="py-4 text-sm text-[#57534E]">No recent activity to display.</p>
            ) : (
              recentActivity.map(event => {
                const kindStyles: Record<typeof event.kind, string> = {
                  registration: 'bg-[#EEF3EE] text-[#2F4A2F]',
                  course: 'bg-[#FEF3C7] text-[#78350F]',
                  reorder: 'bg-[#FAFAF9] text-[#44403C]',
                  verification: 'bg-red-50 text-red-800',
                };
                const kindLabels: Record<typeof event.kind, string> = {
                  registration: 'Reg',
                  course: 'Course',
                  reorder: 'Reorder',
                  verification: 'Verif',
                };
                return (
                  <div key={event.id} className="flex items-start gap-3 py-3">
                    <span className={`mt-0.5 shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold capitalize ${kindStyles[event.kind]}`}>
                      {kindLabels[event.kind]}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-[#1C1917]">{event.label}</p>
                      <p className="truncate text-xs text-[#57534E]">{event.detail}</p>
                    </div>
                    <span className="shrink-0 text-xs text-[#57534E]">
                      {new Intl.DateTimeFormat('en-ZW', { dateStyle: 'short' }).format(new Date(event.at))}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </article>
      </section>

      <section aria-label="Key figures" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {kpis.map((item) => (
          <StatTile key={item.label} label={item.label} value={item.value} note={item.hint} icon={item.icon}>
            <Drilldown label="Metric Details" className="border-t border-[#E5E0DB] pt-1">
                {item.label === 'Registered Technicians' ? (
                  <p>Counts every technician in the registry ({liveStats.totalTechnicians}), whatever their status, worked out in the database.</p>
                ) : item.label === 'Purchased Kg' ? (
                  <div>
                    <p>Approved reorders whose type is a purchase of new stock:</p>
                    <ul className="mt-2 space-y-1">{approvedReordersByGas.map(([gas, kg]) => <li key={gas} className="flex justify-between gap-3"><span>{gas}</span><span className="tabular-nums">{kg.toLocaleString()} kg</span></li>)}</ul>
                    <p className="mt-2">This breakdown is year-to-date; the headline KPI is based on all approved reorders returned by the API.</p>
                  </div>
                ) : item.label === 'Recovered Kg' ? (
                  <p>Refrigerant recovered in the field (the total of technicians&apos; recovery log entries, all time) plus approved reorders of type recovery return. Both are shown in the card note.</p>
                ) : (
                  <p>Recovered kilograms × each gas&apos;s global warming potential, in tonnes of CO₂-equivalent to one decimal place. It counts both field recovery logs and supplier recovery returns, using the refrigerant catalogue. A gas with no known potential is left out of the total and named on the card.</p>
                )}
              </Drilldown>
          </StatTile>
        ))}
      </section>

      <section aria-label="Registry and queue figures" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatTile label="Active Certifications" value={activeCertifications} note="Valid certificates in the registry" icon={ShieldCheck}>
          <Drilldown label="Metric Details" className="border-t border-[#E5E0DB] pt-1">
            <p>Counts individual technician certification records marked valid. Technicians without a valid certification do not contribute to this count.</p>
          </Drilldown>
        </StatTile>
        <StatTile label="Pending Course Approvals" value={pendingCourseApprovals} note="Awaiting admin approval" icon={BookOpen} attention={pendingCourseApprovals > 0}>
          <Drilldown label="Metric Details" className="border-t border-[#E5E0DB] pt-1">
            <p>Counts courses whose current status is pending_nou. Drafts and courses awaiting other review stages are not included.</p>
          </Drilldown>
        </StatTile>
        <StatTile label="Reorders Awaiting NOU" value={pendingReorderApprovals} note="Gas reorders pending" icon={PackageSearch} attention={pendingReorderApprovals > 0}>
          <Drilldown label="Metric Details" className="border-t border-[#E5E0DB] pt-1">
            <p>Counts reorder records currently in pending_nou status; records awaiting HEVACRAZ review are not included.</p>
          </Drilldown>
        </StatTile>
        <StatTile label="Verifications This Month" value={verificationsThisMonth} note="Vendor checks run" icon={UserCheck}>
          <Drilldown label="Metric Details" className="border-t border-[#E5E0DB] pt-1">
            <p>Counts vendor verification records created in the current calendar month, based on the application’s local month boundary.</p>
          </Drilldown>
        </StatTile>
      </section>

      <FirstChargePanel />

      {/* Refrigerant volumes approved YTD by gas type */}
      {approvedReordersByGas.length > 0 && (
        <section className="rounded-lg border border-[#E5E0DB] bg-white p-6">
          <div className="mb-5 flex items-center gap-3">
            <BarChart3 className="h-5 w-5 text-[#5A7D5A]" aria-hidden="true" />
            <div>
              <h2 className="text-base font-semibold text-[#1C1917]">Refrigerant Volumes Approved YTD</h2>
              <p className="text-sm text-[#57534E]">Approved reorders grouped by gas type {now.getFullYear()}</p>
            </div>
          </div>

          <div className="space-y-4">
            {(() => {
              const maxKg = Math.max(...approvedReordersByGas.map(([, kg]) => kg), 1);
              return approvedReordersByGas.map(([gas, kg]) => (
                <div key={gas} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-[#44403C]">{gas}</span>
                    <span className="font-semibold text-[#1C1917]">{kg.toLocaleString()} kg</span>
                  </div>
                  <div className="h-3 rounded-full bg-[#E5E0DB]">
                    <div
                      className="h-3 rounded-full bg-[#5A7D5A]"
                      style={{ width: `${(kg / maxKg) * 100}%` }}
                    />
                  </div>
                </div>
              ));
            })()}
          </div>
        </section>
      )}

      <section className="grid gap-6 xl:grid-cols-2">
        <article className="rounded-lg border border-[#E5E0DB] bg-white p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[#1C1917]">Refrigerant Breakdown</h2>
              <p className="text-sm text-[#57534E]">Purchased kilograms by refrigerant type</p>
            </div>
            <span className="rounded-full bg-[#EEF3EE] px-3 py-1 text-xs font-semibold text-[#2F4A2F]">
              Approved suppliers
            </span>
          </div>

          <div className="space-y-4">
            {refrigerantBreakdown.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[#E5E0DB] bg-[#FAFAF9] p-4 text-sm text-[#44403C]">
                No approved refrigerant purchases recorded yet.
              </div>
            ) : (
              refrigerantBreakdown.map(item => (
                <div key={item.refrigerant} className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-[#44403C]">{item.refrigerant}</span>
                    <span className="font-semibold text-[#1C1917]">{item.purchasedKg.toLocaleString()} kg</span>
                  </div>
                  <div className="h-3 rounded-full bg-[#E5E0DB]">
                    <div
                      className="h-3 rounded-full bg-[#1C1917]"
                      style={{ width: `${Math.min(item.percentage, 100)}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </article>

        <article className="rounded-lg border border-[#E5E0DB] bg-white p-6">
          <div className="mb-5">
            <h2 className="text-base font-semibold text-[#1C1917]">Monthly Purchases vs Supplier Sales</h2>
            <p className="text-sm text-[#57534E]">Last 6 months of approved reorders and vendor sales</p>
          </div>

          <div className="space-y-4">
            {(() => {
              const max = Math.max(
                1,
                ...monthlyTrends.flatMap(p => [p.purchasedKg, p.usedKg]),
              );
              const hasData = monthlyTrends.some(p => p.purchasedKg > 0 || p.usedKg > 0);
              if (!hasData) {
                return (
                  <div className="rounded-lg border border-dashed border-[#E5E0DB] bg-[#FAFAF9] p-4 text-sm text-[#44403C]">
                    No approved reorders or vendor sales in the last 6 months.
                  </div>
                );
              }
              return monthlyTrends.map(point => (
                <div key={point.month} className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-[#44403C]">{point.month}</span>
                    <span className="text-xs text-[#57534E]">
                      {point.purchasedKg} kg purchased / {point.usedKg} kg sold
                    </span>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div className="h-3 rounded-full bg-[#E5E0DB]">
                      <div
                        className="h-3 rounded-full bg-[#1C1917]"
                        style={{ width: `${(point.purchasedKg / max) * 100}%` }}
                      />
                    </div>
                    <div className="h-3 rounded-full bg-[#E5E0DB]">
                      <div
                        className="h-3 rounded-full bg-[#5A7D5A]"
                        style={{ width: `${(point.usedKg / max) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>
              ));
            })()}
          </div>
        </article>
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <article className="rounded-lg border border-[#E5E0DB] bg-white p-6">
          <div className="mb-4 flex items-center gap-3">
            <Building2 className="h-5 w-5 text-[#5A7D5A]" aria-hidden="true" />
            <div>
              <h2 className="text-base font-semibold text-[#1C1917]">Supplier Review & Network</h2>
              <p className="text-sm text-[#57534E]">Queue intake, quota checks, and approved coverage</p>
            </div>
            {isAdmin && (
              <button
                onClick={() => router.push('/admin/suppliers/add')}
                className="ml-auto inline-flex items-center gap-2 border border-[#E5E0DB] bg-white px-3 py-2 text-xs font-semibold text-[#44403C] transition-colors hover:bg-[#FAFAF9]"
              >
                <Building2 className="h-4 w-4" aria-hidden="true" />
                Invite Supplier
              </button>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-4">
            <div className="rounded-lg border border-[#E5E0DB] bg-[#FAFAF9] p-3">
              <p className="text-xs text-[#57534E]">Submitted</p>
              <p className="mt-2 text-2xl font-bold text-[#1C1917]">{supplierStatusCounts.submitted}</p>
            </div>
            <div className="rounded-lg border border-[#E5E0DB] bg-[#FAFAF9] p-3">
              <p className="text-xs text-[#57534E]">In review</p>
              <p className="mt-2 text-2xl font-bold text-[#1C1917]">{supplierStatusCounts.underReview}</p>
            </div>
            <div className="rounded-lg border border-[#E5E0DB] bg-[#FAFAF9] p-3">
              <p className="text-xs text-[#57534E]">Approved</p>
              <p className="mt-2 text-2xl font-bold text-[#1C1917]">{supplierStatusCounts.approved}</p>
            </div>
            <div className="rounded-lg border border-[#E5E0DB] bg-[#FAFAF9] p-3">
              <p className="text-xs text-[#57534E]">Rejected</p>
              <p className="mt-2 text-2xl font-bold text-[#1C1917]">{supplierStatusCounts.rejected}</p>
            </div>
          </div>

          <div className="mt-5 rounded-lg border border-[#B45309]/40 bg-[#FEF3C7] p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-[#78350F]">Applications awaiting review</p>
                <p className="text-xs text-[#78350F]">
                  {supplierReviewQueue.length} queued for traceability and compliance checks
                </p>
              </div>
              <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#78350F]">
                Supplier intake
              </span>
            </div>

            <div className="mt-4 space-y-3">
              {supplierReviewQueue.length === 0 ? (
                <div className="rounded-lg border border-dashed border-[#B45309]/40 bg-white p-4 text-sm text-[#78350F]">
                  No supplier applications are waiting right now. New submissions from the supplier
                  registration flow will appear here automatically.
                </div>
              ) : (
                supplierReviewQueue.slice(0, 3).map((application) => (
                  <div key={application.id} className="rounded-lg border border-[#E5E0DB] bg-white p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-[#1C1917]">{application.companyName}</p>
                        <p className="text-sm text-[#57534E]">
                          {application.province} · {application.city || 'City pending'}
                        </p>
                      </div>
                      <span className="rounded-full bg-[#FEF3C7] px-3 py-1 text-xs font-semibold text-[#78350F]">
                        {application.status === 'under-review' ? 'Under review' : 'Submitted'}
                      </span>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {application.refrigerantsSupplied.slice(0, 3).map((refrigerant) => (
                        <span
                          key={refrigerant}
                          className="rounded-full bg-[#E5E0DB] px-3 py-1 text-xs font-medium text-[#44403C]"
                        >
                          {refrigerant}
                        </span>
                      ))}
                    </div>
                    <p className="mt-3 text-xs text-[#57534E]">
                      Submitted{' '}
                      {new Intl.DateTimeFormat('en-ZW', { dateStyle: 'medium' }).format(
                        new Date(application.submittedAt)
                      )}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-lg overflow-x-auto border border-[#E5E0DB]">
           <div className="min-w-[500px]">
            <div className="grid grid-cols-[1.5fr_1fr_1fr_0.9fr] gap-3 border-b border-[#E5E0DB] bg-[#FAFAF9] px-4 py-3 text-xs font-semibold  text-[#57534E]">
              <span>Supplier</span>
              <span>Refrigerants</span>
              <span>Usage</span>
              <span>Status</span>
            </div>
            <div className="divide-y divide-[#E5E0DB]">
              {approvedSuppliers.length === 0 ? (
                <div className="px-4 py-6 text-sm text-[#57534E]">
                  No approved suppliers yet. Approved applications will appear here with quota data.
                </div>
              ) : (
                approvedSuppliers.map((supplier) => {
                  const usage = supplier.usagePercent === null ? null : Math.round(supplier.usagePercent);

                  return (
                    <div key={supplier.id} className="grid grid-cols-[1.5fr_1fr_1.2fr_0.9fr] gap-3 px-4 py-4 text-sm">
                      <div>
                        <p className="font-semibold text-[#1C1917]">{supplier.name}</p>
                        <p className="text-xs text-[#57534E]">{supplier.province}</p>
                      </div>
                      <div className="text-[#44403C]">{supplier.refrigerants.join(', ')}</div>
                      <div className="space-y-1">
                        <p className="font-semibold text-[#1C1917]">
                          {usage === null ? 'No quota set' : `${usage}%`}
                          <span className="ml-2 text-xs font-normal text-[#57534E]">
                            {supplier.salesKg.toLocaleString()} kg sold this year
                            {supplier.importQuotaKg !== null ? ` of ${supplier.importQuotaKg.toLocaleString()} kg` : ''}
                          </span>
                        </p>
                        {usage !== null && (
                          <div className="h-2 rounded-full bg-[#E5E0DB]">
                            <div className="h-2 rounded-full bg-[#1C1917]" style={{ width: `${Math.min(usage, 100)}%` }} />
                          </div>
                        )}
                        {isAdmin && <QuotaEditor supplierId={supplier.id} current={supplier.importQuotaKg} />}
                      </div>
                      <div>
                        <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${supplierStatusStyles[supplier.quotaStatus]}`}>
                          {QUOTA_STATUS_LABELS[supplier.quotaStatus]}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
           </div>
          </div>
        </article>

        <article id="discrepancy-flags" className="rounded-lg border border-[#E5E0DB] bg-white p-6">
          <div className="mb-4 flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 text-[#B45309]" aria-hidden="true" />
            <div>
              <h2 className="text-base font-semibold text-[#1C1917]">Discrepancy Alerts</h2>
              <p className="text-sm text-[#57534E]">Technicians flagged for follow-up</p>
              {gasLogs.length >= 500 && (
                <p className="mt-1 text-xs text-[#78350F]">Logged usage here comes from the latest 500 gas logs only, so older usage is not counted. Check a flagged technician&apos;s own log before acting.</p>
              )}
            </div>
          </div>

          {flagsState !== 'ready' ? (
            <FlagsUnavailable state={flagsState} />
          ) : discrepancyAlerts.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#E5E0DB] bg-[#FAFAF9] p-6 text-sm text-[#44403C]">
              No discrepancy alerts detected in the current reporting period.
            </div>
          ) : (
            <div className="space-y-3">
              {discrepancyAlerts.slice(0, 5).map((alert) => (
                <div key={alert.id} className="rounded-lg border border-[#B45309]/40 bg-[#FEF3C7] p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-[#1C1917]">{alert.technicianName}</p>
                      <p className="text-xs text-[#57534E]">{alert.province}</p>
                    </div>
                    <span className="inline-flex rounded-full bg-[#FEF3C7] px-3 py-1 text-xs font-semibold text-[#78350F]">
                      {alert.ratio.toFixed(1)}x ratio
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-[#44403C]">{alert.flagReason}</p>
                </div>
              ))}
            </div>
          )}
        </article>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <article className="rounded-lg border border-[#E5E0DB] bg-white p-6">
          <div className="mb-4 flex items-center gap-3">
            <FileDown className="h-5 w-5 text-[#5A7D5A]" aria-hidden="true" />
            <div>
              <h2 className="text-base font-semibold text-[#1C1917]">Vendor-Linked Refrigerant Logs</h2>
              <p className="text-sm text-[#57534E]">Supplier sales tied to registered technicians</p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-[#E5E0DB] bg-[#FAFAF9] p-4">
              <p className="text-xs text-[#57534E]">Technician-linked sales</p>
              <p className="mt-2 text-3xl font-bold text-[#1C1917]">{vendorReportingSummary.technicianLinkedSales.length}</p>
            </div>
            <div className="rounded-lg border border-[#E5E0DB] bg-[#FAFAF9] p-4">
              <p className="text-xs text-[#57534E]">Reported to NOU</p>
              <p className="mt-2 text-3xl font-bold text-[#1C1917]">{vendorReportingSummary.totalReportedKg} kg</p>
            </div>
            <div className="rounded-lg border border-[#E5E0DB] bg-[#FAFAF9] p-4">
              <p className="text-xs text-[#57534E]">Pending vendor filings</p>
              <p className="mt-2 text-3xl font-bold text-[#1C1917]">{vendorReportingSummary.pendingNou}</p>
            </div>
          </div>

          <div className="mt-5 rounded-lg overflow-x-auto border border-[#E5E0DB]">
           <div className="min-w-[520px]">
            <div className="grid grid-cols-[1.2fr_1fr_0.8fr_0.8fr] gap-3 border-b border-[#E5E0DB] bg-[#FAFAF9] px-4 py-3 text-xs font-semibold  text-[#57534E]">
              <span>Technician</span>
              <span>Supplier</span>
              <span>Refrigerant</span>
              <span>NOU</span>
            </div>
            <div className="divide-y divide-[#E5E0DB]">
              {vendorReportingSummary.technicianLinkedSales.length === 0 ? (
                <div className="px-4 py-6 text-sm text-[#57534E]">
                  No vendor-linked technician sales have been filed yet.
                </div>
              ) : (
                vendorReportingSummary.technicianLinkedSales.slice(0, 5).map((entry) => (
                  <div key={entry.id} className="grid grid-cols-[1.2fr_1fr_0.8fr_0.8fr] gap-3 px-4 py-4 text-sm">
                    <div>
                      <p className="font-semibold text-[#1C1917]">{entry.counterpartyName}</p>
                      <p className="text-xs text-[#57534E]">
                        {entry.technicianRegistrationNumber ?? 'Reg. pending'} · {entry.counterpartyCompany ?? 'Company pending'}
                      </p>
                    </div>
                    <div className="text-[#44403C]">{entry.supplierName}</div>
                    <div className="text-[#44403C]">{entry.refrigerant} · {entry.quantityKg} kg</div>
                    <div>
                      <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${entry.reportedToNou ? 'bg-[#EEF3EE] text-[#2F4A2F]' : 'bg-[#FEF3C7] text-[#78350F]'}`}>
                        {entry.reportedToNou ? 'Filed' : 'Pending'}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
           </div>
          </div>
        </article>

        <article id="supplier-compliance" className="scroll-mt-20 rounded-lg border border-[#E5E0DB] bg-white p-6">
          <div className="mb-4 flex items-center gap-3">
            <ShieldCheck className="h-5 w-5 text-[#5A7D5A]" aria-hidden="true" />
            <div>
              <h2 className="text-base font-semibold text-[#1C1917]">Supplier Compliance Certificates</h2>
              <p className="text-sm text-[#57534E]">Vendor certificate requests currently in the compliance pipeline</p>
            </div>
            {isAdmin && <TextLink href="/admin/supplier-compliance" className="ml-auto">Review</TextLink>}
          </div>

          <div className="rounded-lg border border-[#E5E0DB] bg-[#FAFAF9] p-4">
            <p className="text-xs text-[#57534E]">Queue awaiting review</p>
            <p className="mt-2 text-3xl font-bold text-[#1C1917]">{vendorReportingSummary.certificateQueue}</p>
          </div>

          <div className="mt-4 space-y-3">
            {supplierComplianceApplications.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[#E5E0DB] bg-[#FAFAF9] p-4 text-sm text-[#44403C]">
                No supplier compliance certificate requests have been submitted yet.
              </div>
            ) : (
              supplierComplianceApplications.slice(0, 4).map((entry) => (
                <div key={entry.id} className="rounded-lg border border-[#E5E0DB] bg-[#FAFAF9] p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-[#1C1917]">{entry.supplierName}</p>
                      <p className="text-sm text-[#57534E]">
                        {CERTIFICATE_TYPE_LABELS[entry.certificateType]} · {entry.monthCoverage}
                      </p>
                    </div>
                    <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#44403C]">
                      {COMPLIANCE_STATUS_LABELS[entry.status]}
                    </span>
                  </div>
                  <p className="mt-3 text-sm text-[#44403C]">{entry.supportingSummary}</p>
                </div>
              ))
            )}
          </div>
        </article>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <article className="rounded-lg border border-[#E5E0DB] bg-white p-6">
          <div className="mb-4 flex items-center gap-3">
            <ShieldAlert className="h-5 w-5 text-red-700" aria-hidden="true" />
            <div>
              <h2 className="text-base font-semibold text-[#1C1917]">Grey Market Detection</h2>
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
            <div className="rounded-lg border border-dashed border-[#E5E0DB] bg-[#FAFAF9] p-6 text-sm text-[#44403C]">
              No grey market flags detected. Vendor submissions within expected ranges.
            </div>
          ) : (
            <div className="space-y-3">
              {greyMarketAlerts.slice(0, 5).map((alert) => (
                <div key={alert.id} className="border border-red-300 bg-red-50 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-[#1C1917]">{alert.technicianName}</p>
                      <p className="text-xs text-[#57534E]">{alert.province}</p>
                    </div>
                    <span className="inline-flex rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-800">
                      {alert.loggedUsageKg.toFixed(1)} kg
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-[#44403C]">{alert.alertReason}</p>
                </div>
              ))}
            </div>
          )}
        </article>

        <article className="rounded-lg border border-[#E5E0DB] bg-white p-6">
          <div className="mb-4 flex items-center gap-3">
            <CheckCircle2 className="h-5 w-5 text-[#5A7D5A]" aria-hidden="true" />
            <div>
              <h2 className="text-base font-semibold text-[#1C1917]">Regional Snapshot</h2>
              <p className="text-sm text-[#57534E]">Top technicians in the current dataset</p>
            </div>
          </div>

          <div className="space-y-3">
            {topTechnicians.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[#E5E0DB] bg-[#FAFAF9] p-4 text-sm text-[#44403C]">
                No technicians registered yet.
              </div>
            ) : (
              topTechnicians.map((tech, index) => (
                <div key={tech.id} className="rounded-lg border border-[#E5E0DB] bg-[#FAFAF9] p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-[#1C1917]">
                        {index + 1}. {tech.name}
                      </p>
                      <p className="text-sm text-[#57534E]">
                        {tech.province} · {tech.specialization}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-[#1C1917]">
                        {tech.certifications.length} certs
                      </p>
                      <p className="text-xs text-[#57534E]">{tech.status}</p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </article>
      </section>
    </div>
  );
}
