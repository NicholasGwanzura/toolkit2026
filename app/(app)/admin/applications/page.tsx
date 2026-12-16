'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Building2,
  ClipboardCheck,
  Send,
  GraduationCap,
  HelpCircle,
  MailWarning,
  UserRoundCog,
  Wrench,
} from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { RegistryMatchPrompt, registryMatchFrom, type RegistryMatch } from '@/components/admin/RegistryMatchPrompt';
import {
  approveRegistrationApplication,
  approveStudentApplication,
  adminResendConfirmation,
  recommendRegistrationApplication,
  recommendSupplierApplication,
  recommendTechnicianApplication,
  rejectRegistrationApplication,
  rejectStudentApplication,
  rejectSupplierApplication,
  rejectTechnicianApplication,
  useApplicationCounts,
  useRegistrationApplicationsPage,
  useStudentApplicationsPage,
  useSupplierApplicationsPage,
  useTechnicianApplicationsPage,
} from '@/lib/api';
import { APPLICANT_ROLES } from '@/lib/application-roles';
import { STUDENT_ID_REVIEW_CHECK } from '@/lib/student-id';
import { ApplicationDocuments } from '@/components/admin/ApplicationDocuments';
import { Drawer } from '@/components/ui/Drawer';
import { DetailList, Meta, type DetailItem } from '@/components/ui/DetailList';
import type {
  ApplicationStatus,
  RegistrationApplication,
  StudentApplication,
  TechnicianApplication,
} from '@/types/index';
import type { SupplierApplicationRecord } from '@/lib/api';
import { Pager } from '@/components/ui/Pager';
import { ReviewModal } from '@/components/admin/ReviewModal';
import { SupplierReviewModal } from '@/components/supplier/SupplierReviewModal';
import { SiteVisitBlock } from '@/components/supplier/SiteVisitAndKyc';
import { applicantKindFor, isTwoStepKind, waitingReason, type ApplicantKind, type WaitingRow } from '@/lib/server/two-step-review';
import { useToast } from '@/components/ui/Toast';
import { daysSince, formatDateTime } from '@/lib/format-date';
import { lastEmailNote } from '@/lib/application-email-note';
import { approvalConsequence } from '@/lib/approval-text';
import { controlClass } from '@/components/ui/field-styles';

const PAGE_SIZE = 25;

type Lane = 'students' | 'technicians' | 'professionals' | 'suppliers';
type StatusFilter = 'open' | 'awaiting-email' | 'pending-nou' | 'approved' | 'rejected' | 'all';
type EntityType = 'technician_application' | 'student_application' | 'supplier_application' | 'registration_application';

const LANE_ENTITY: Record<Lane, EntityType> = {
  students: 'student_application',
  technicians: 'technician_application',
  professionals: 'registration_application',
  suppliers: 'supplier_application',
};

const STATUS_FILTERS: Array<{ id: StatusFilter; label: string }> = [
  { id: 'open', label: 'Needs Action' },
  { id: 'awaiting-email', label: 'Awaiting Email Confirmation' },
  { id: 'pending-nou', label: 'Awaiting NOU' },
  { id: 'approved', label: 'Approved' },
  { id: 'rejected', label: 'Rejected' },
  { id: 'all', label: 'All' },
];

const LANE_META: Record<Lane, { label: string; icon: React.ComponentType<{ className?: string }>; accent: string }> = {
  students: { label: 'Students', icon: GraduationCap, accent: 'text-[#2F4A2F] bg-[#EEF3EE] border-[#5A7D5A]/30' },
  technicians: { label: 'Technicians', icon: Wrench, accent: 'text-[#44403C] bg-[#F5F5F4] border-[#E5E0DB]' },
  professionals: { label: 'Trainers, Lecturers & Contractors', icon: UserRoundCog, accent: 'text-[#44403C] bg-[#F5F5F4] border-[#E5E0DB]' },
  suppliers: { label: 'Suppliers', icon: Building2, accent: 'text-amber-700 bg-amber-50 border-amber-200' },
};

const STATUS_BADGE: Record<ApplicationStatus, string> = {
  submitted: 'bg-[#F5F5F4] text-[#44403C] border-[#E5E0DB]',
  'under-review': 'bg-[#F5F5F4] text-[#44403C] border-[#E5E0DB]',
  'pending-nou': 'bg-amber-50 text-amber-800 border-amber-200',
  approved: 'bg-[#EEF3EE] text-[#2F4A2F] border-[#5A7D5A]/30',
  rejected: 'bg-[#F5F5F4] text-[#57534E] border-[#E5E0DB]',
};

const STATUS_LABEL: Record<ApplicationStatus, string> = {
  submitted: 'Submitted',
  'under-review': 'Under review',
  'pending-nou': 'Awaiting NOU',
  approved: 'Approved',
  rejected: 'Rejected',
};

/** Submission time, with how long an open application has been waiting. */
function SubmittedAt({ at, status }: { at: string; status: ApplicationStatus }) {
  const open = status === 'submitted' || status === 'under-review';
  const days = daysSince(at);
  return (
    <p>
      <Meta className="block">{formatDateTime(at)}</Meta>
      {open && days > 0 && (
        <span className={`block text-xs ${days >= 14 ? 'font-medium text-[#B45309]' : 'text-[#78716C]'}`}>Waiting {days} day{days === 1 ? '' : 's'}</span>
      )}
    </p>
  );
}

const BLOCKED_REASON = 'Waiting for the applicant to confirm their email';

function StatusBadge({ status }: { status: ApplicationStatus }) {
  return (
    <span
      className={`inline-flex items-center  border px-2.5 py-0.5 text-xs font-medium ${STATUS_BADGE[status]}`}
    >
      {STATUS_LABEL[status]}
    </span>
  );
}

function ReturnedBadge() {
  return (
    <span title="The National Ozone Unit sent this back to HEVACRAZ with a note." className="inline-flex items-center border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800">
      Returned by NOU
    </span>
  );
}

function EmailUnconfirmedBadge() {
  return (
    <span
      title="This applicant has not clicked the link in their confirmation email yet. They cannot be approved until they do."
      className="inline-flex items-center gap-1  border border-[#E5E0DB] bg-white px-2.5 py-0.5 text-xs font-medium text-[#B45309]"
    >
      <MailWarning className="h-3 w-3" />
      Email not confirmed
    </span>
  );
}

export default function ApplicationsAdminPage() {
  // useSearchParams needs a Suspense boundary.
  return (
    <Suspense fallback={<div className="p-8 text-sm text-[#78716C]">Loading...</div>}>
      <ApplicationsQueue />
    </Suspense>
  );
}

function ApplicationsQueue() {
  const { user, isLoading: authLoading } = useAuth();
  // Other screens link here as ?lane=students&status=all&q=email to open one application.
  const params = useSearchParams();
  const { success } = useToast();
  const [active, setActive] = useState<Lane>(() => {
    const lane = params.get('lane');
    return lane && lane in LANE_META ? (lane as Lane) : 'students';
  });
  const [acting, setActing] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [registryMatch, setRegistryMatch] = useState<{ id: string; name: string; reason: string; match: RegistryMatch } | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(
    () => STATUS_FILTERS.find((f) => f.id === params.get('status'))?.id ?? 'open',
  );
  const [search, setSearch] = useState(() => params.get('q') ?? '');
  const [selected, setSelected] = useState<string | null>(null);
  const [reviewing, setReviewing] = useState<string | null>(null);

  // Debounce the search box so each keystroke is not a request, and go back to page one on any change.
  const [debouncedSearch, setDebouncedSearch] = useState(search);
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);
  const [page, setPage] = useState(1);
  const viewKey = `${active}|${statusFilter}|${debouncedSearch}`;
  const [lastViewKey, setLastViewKey] = useState(viewKey);
  if (viewKey !== lastViewKey) {
    setLastViewKey(viewKey);
    setPage(1);
  }

  const query = { status: statusFilter, q: debouncedSearch, page, pageSize: PAGE_SIZE };
  const studentsResp = useStudentApplicationsPage(query, active === 'students');
  const techsResp = useTechnicianApplicationsPage(query, active === 'technicians');
  const suppliersResp = useSupplierApplicationsPage(query, active === 'suppliers');
  const professionalsResp = useRegistrationApplicationsPage(query, active === 'professionals');
  const activeResp = { students: studentsResp, technicians: techsResp, suppliers: suppliersResp, professionals: professionalsResp }[active];

  const rows: ApplicantRow[] = (
    active === 'students' ? (studentsResp.data?.items ?? []).map(studentRow)
    : active === 'technicians' ? (techsResp.data?.items ?? []).map(technicianRow)
    : active === 'suppliers' ? (suppliersResp.data?.items ?? []).map(supplierRow)
    : (professionalsResp.data?.items ?? []).map(professionalRow)
  );
  const selectedRow = rows.find((row) => row.id === selected) ?? null;
  const reviewRow = rows.find((row) => row.id === reviewing) ?? null;

  // Needs Action means open with a confirmed email; open with an unconfirmed email is its own filter.
  // The list API and these counts share one rule (matchesStatusFilter), so they always agree.
  const { data: applicationCounts } = useApplicationCounts();
  const laneCounts = applicationCounts?.byLane[active];
  const filterCounts: Partial<Record<StatusFilter, number>> = {
    open: laneCounts?.awaitingReview,
    'awaiting-email': laneCounts?.awaitingEmail,
  };
  const counts = {
    students: applicationCounts?.byLane.students.awaitingReview ?? 0,
    technicians: applicationCounts?.byLane.technicians.awaitingReview ?? 0,
    professionals: applicationCounts?.byLane.professionals.awaitingReview ?? 0,
    suppliers: applicationCounts?.byLane.suppliers.awaitingReview ?? 0,
  };

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="h-8 w-8 border-2 border-[#D6D3D1] border-t-[#1C1917] rounded-full animate-spin" />
      </div>
    );
  }

  if (!user || user.role !== 'org_admin') {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        Access restricted. This page is for HEVACRAZ admins only.
      </div>
    );
  }

  // HEVACRAZ's approve is a recommendation for contractors, technicians and suppliers (the National
  // Ozone Unit gives the final approval). Students, trainers and lecturers are approved in one step.
  const handleApprove = async (row: ApplicantRow, reason: string, linkToExisting = false) => {
    setActing(true);
    setActionError(null);
    setRegistryMatch(null);
    try {
      if (row.lane === 'students') await approveStudentApplication(row.id);
      else if (row.lane === 'technicians') await recommendTechnicianApplication(row.id, reason, { linkToExisting });
      else if (row.lane === 'suppliers') await recommendSupplierApplication(row.id, reason);
      else if (row.twoStep) await recommendRegistrationApplication(row.id, reason);
      else await approveRegistrationApplication(row.id);
      success(row.twoStep ? `${row.name} was recommended to the National Ozone Unit.` : `${row.name}'s application was approved.`);
      setSelected(null);
      setReviewing(null);
    } catch (err) {
      const match = row.lane === 'technicians' ? registryMatchFrom(err) : null;
      if (match) {
        setReviewing(null);
        setRegistryMatch({ id: row.id, name: row.name, reason, match });
        return;
      }
      throw err;
    } finally {
      setActing(false);
    }
  };

  const handleReject = async (row: ApplicantRow, reason: string) => {
    setActing(true);
    setActionError(null);
    try {
      const notes = { applicantMessage: reason };
      if (row.lane === 'students') await rejectStudentApplication(row.id, notes);
      else if (row.lane === 'technicians') await rejectTechnicianApplication(row.id, notes);
      else if (row.lane === 'professionals') await rejectRegistrationApplication(row.id, notes);
      else await rejectSupplierApplication(row.id, notes);
      success(`${row.name}'s application was rejected.`);
      setSelected(null);
      setReviewing(null);
    } finally {
      setActing(false);
    }
  };

  const handleResend = async (lane: Lane, id: string, email: string) => {
    setActionError(null);
    try {
      await adminResendConfirmation(LANE_ENTITY[lane], id);
      success(`Confirmation email sent to ${email}.`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not send the confirmation email.');
    }
  };

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-2xl font-bold text-[#1C1917]">Registration Applications</h1>
        <p className="mt-1 text-sm text-[#57534E]">Review and decide on incoming registration applications.</p>
        <details className="group mt-3 max-w-2xl text-sm text-[#57534E]">
          <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 font-medium text-[#1C1917] hover:underline [&::-webkit-details-marker]:hidden">
            <HelpCircle className="h-4 w-4 text-[#78716C]" aria-hidden />
            How Review Works
          </summary>
          <ul className="mt-2 list-disc space-y-1 pl-9 leading-6">
            <li>Applicants confirm their email address first. Until they do, they appear under Awaiting Email Confirmation and cannot be approved.</li>
            <li>Technicians, contractors and suppliers are approved in two steps. You recommend them to the National Ozone Unit with a reason, and the NOU gives the final approval. Nothing is created and the applicant is not told until the NOU decides.</li>
            <li>The NOU can send a recommendation back to you with a note. It then shows as Returned by NOU.</li>
            <li>Students, trainers and lecturers are approved by you alone. Approving a technician adds them to the public registry.</li>
            <li>Every decision needs a reason. A rejection reason is emailed to the applicant, so write it for them to read.</li>
          </ul>
        </details>
      </header>

      {registryMatch && (
        <RegistryMatchPrompt
          match={registryMatch.match}
          busy={acting}
          verb="Recommend"
          onConfirm={() => {
            const row = rows.find((r) => r.id === registryMatch.id);
            if (!row) return;
            handleApprove(row, registryMatch.reason, true).catch((err) => setActionError(err instanceof Error ? err.message : 'Could not recommend this application.'));
          }}
          onCancel={() => setRegistryMatch(null)}
        />
      )}

      {actionError && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {actionError}
        </div>
      )}

      {/* Tabs */}
      <div className="-mt-2 flex flex-wrap gap-x-2 border-b border-[#E5E0DB]" role="tablist" aria-label="Applicant role">
        {(Object.keys(LANE_META) as Lane[]).map((lane) => {
          const meta = LANE_META[lane];
          const Icon = meta.icon;
          const isActive = active === lane;
          return (
            <button
              key={lane}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => { setActive(lane); setSelected(null); }}
              className={`inline-flex items-center gap-2 px-3 py-3 text-sm font-medium transition-colors border-b-2 -mb-px ${
                isActive
                  ? 'border-[#1C1917] text-[#1C1917]'
                  : 'border-transparent text-[#78716C] hover:text-[#1C1917]'
              }`}
            >
              <Icon className="h-4 w-4" />
              {meta.label}
              <span
                className={`inline-flex h-5 min-w-[20px] items-center justify-center  px-1.5 text-xs font-medium ${
                  counts[lane] > 0 ? 'bg-[#1C1917] text-white' : 'bg-[#F5F5F4] text-[#78716C]'
                }`}
                aria-label={`${counts[lane]} needing action`}
              >
                {counts[lane]}
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
          {STATUS_FILTERS.filter((option) => active !== 'students' || option.id !== 'pending-nou').map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => setStatusFilter(option.id)}
              aria-pressed={statusFilter === option.id}
              className={`inline-flex items-center gap-1.5  border px-3.5 py-1.5 text-xs font-medium transition ${
                statusFilter === option.id
                  ? 'border-[#1C1917] bg-[#1C1917] text-white'
                  : 'border-[#E5E0DB] bg-white text-[#57534E] hover:bg-[#FAFAF9]'
              }`}
            >
              {option.label}
              {filterCounts[option.id] !== undefined && (
                <span className={statusFilter === option.id ? 'text-white/80' : 'text-[#78716C]'}>{filterCounts[option.id]}</span>
              )}
            </button>
          ))}
        </div>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name or email"
          aria-label="Search applications by name or email"
          className={controlClass('input', { className: 'sm:w-64' })}
        />
      </div>

      <LaneSection
        loading={activeResp.data === undefined}
        error={activeResp.error}
        empty={`No ${LANE_META[active].label.toLowerCase()} match these filters.`}
        count={rows.length}
      >
        <div className="hidden grid-cols-[minmax(0,1.4fr)_minmax(0,1.6fr)_minmax(0,1.2fr)_8rem] gap-4 px-4 pb-2 text-xs font-medium text-[#78716C] md:grid">
          <span>Applicant</span>
          <span>Contact</span>
          <span>Submitted</span>
          <span>Status</span>
        </div>
        <ul className="divide-y divide-[#E5E0DB] overflow-hidden rounded-lg border border-[#E5E0DB] bg-white">
          {rows.map((row) => (
            <li key={row.id}>
              <button
                type="button"
                onClick={() => setSelected(row.id)}
                className="grid w-full grid-cols-1 gap-1 px-4 py-3 text-left transition hover:bg-[#FAFAF9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1C1917] md:grid-cols-[minmax(0,1.4fr)_minmax(0,1.6fr)_minmax(0,1.2fr)_8rem] md:items-center md:gap-4"
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-[#1C1917]">{row.name}</span>
                  <span className="block truncate text-xs text-[#57534E]">{row.roleLabel}</span>
                </span>
                <span className="min-w-0">
                  <Meta className="block truncate">{row.email}</Meta>
                  <Meta className="block truncate">{row.phone}</Meta>
                </span>
                <span className="min-w-0">
                  <SubmittedAt at={row.submittedAt} status={row.status} />
                </span>
                <span className="flex flex-wrap items-center gap-1.5">
                  <StatusBadge status={row.status} />
                  {row.emailUnconfirmed && row.isOpen && <EmailUnconfirmedBadge />}
                  {row.returned && <ReturnedBadge />}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </LaneSection>

      {activeResp.data && (
        <Pager page={activeResp.data.page} pageSize={activeResp.data.pageSize} total={activeResp.data.total} onPage={setPage} />
      )}

      <ApplicantDrawer
        row={selectedRow}
        acting={acting}
        onClose={() => setSelected(null)}
        onReview={(row) => setReviewing(row.id)}
        onResend={(row) => handleResend(row.lane, row.id, row.email)}
      />

      {reviewRow && reviewRow.lane === 'suppliers' && (
        <SupplierReviewModal
          applicationId={reviewRow.id}
          waiting={(siteVisitRecorded) => waitingReason('supplier', { ...(reviewRow.waitingInput ?? { status: reviewRow.status }), siteVisitRecorded })}
          open
          onClose={() => setReviewing(null)}
          title={reviewRow.name}
          subtitle={reviewRow.roleLabel}
          details={[
            ...reviewRow.details,
            ...(reviewRow.returned && reviewRow.nouReturnNote ? [{ label: 'Returned By NOU', value: reviewRow.nouReturnNote }] : []),
            { label: reviewRow.twoStep ? 'If You Recommend' : 'If You Approve', value: reviewRow.twoStep ? 'The application goes to the National Ozone Unit for final approval. Nothing is created and the applicant is not emailed until they approve.' : approvalConsequence(reviewRow.lane, reviewRow.name) },
          ]}
          checks={checksFor(reviewRow)}
          approveLabel={reviewRow.twoStep ? 'Recommend to NOU' : 'Approve'}
          busy={acting}
          onDecision={(decision, reason) => (decision === 'approve' ? handleApprove(reviewRow, reason) : handleReject(reviewRow, reason))}
        />
      )}
      {reviewRow && reviewRow.lane !== 'suppliers' && (
        <ReviewModal
          open
          onClose={() => setReviewing(null)}
          title={reviewRow.name}
          subtitle={reviewRow.roleLabel}
          waitingReason={reviewRow.waiting}
          details={[
            ...reviewRow.details,
            ...(reviewRow.returned && reviewRow.nouReturnNote ? [{ label: 'Returned By NOU', value: reviewRow.nouReturnNote }] : []),
            { label: reviewRow.twoStep ? 'If You Recommend' : 'If You Approve', value: reviewRow.twoStep ? 'The application goes to the National Ozone Unit for final approval. Nothing is created and the applicant is not emailed until they approve.' : approvalConsequence(reviewRow.lane, reviewRow.name) },
          ]}
          checks={checksFor(reviewRow)}
          approveLabel={reviewRow.twoStep ? 'Recommend to NOU' : 'Approve'}
          busy={acting}
          onDecision={(decision, reason) => (decision === 'approve' ? handleApprove(reviewRow, reason) : handleReject(reviewRow, reason))}
        />
      )}
    </div>
  );
}

function LaneSection({
  loading,
  error,
  empty,
  count,
  children,
}: {
  loading: boolean;
  error: unknown;
  empty: string;
  count: number;
  children: React.ReactNode;
}) {
  if (loading) {
    return <div className="p-8 text-sm text-[#78716C]">Loading...</div>;
  }
  if (error) {
    const message = error instanceof Error ? error.message : 'Failed to load.';
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        {message}
      </div>
    );
  }
  if (count === 0) {
    return (
      <div className="rounded-lg border border-dashed border-[#E5E0DB] bg-[#FAFAF9] p-8 text-center text-sm text-[#78716C]">
        {empty}
      </div>
    );
  }
  return <div>{children}</div>;
}

// ---------------------------------------------------------------------------
// One shape for every kind of application, so the list and the drawer are written once.
// ---------------------------------------------------------------------------

interface ApplicantRow {
  lane: Lane;
  id: string;
  name: string;
  roleLabel: string;
  status: ApplicationStatus;
  isOpen: boolean;
  email: string;
  phone: string;
  submittedAt: string;
  emailUnconfirmed: boolean;
  lastEmail?: { status: string; sentAt: string };
  reviewNote?: string;
  kind: ApplicantKind;
  /** Goes to the National Ozone Unit for final approval after HEVACRAZ recommends it. */
  twoStep: boolean;
  /** One line on why it is waiting and on whom. */
  waiting: string;
  /** The facts the waiting line is built from, so it can be rebuilt with more (the supplier site visit). */
  waitingInput?: WaitingRow;
  /** The NOU sent it back and it has not been recommended again. */
  returned: boolean;
  nouReturnNote?: string;
  recommendation?: DetailItem[];
  details: DetailItem[];
  /** Longer free text, shown below the details. */
  notes?: string;
  reviewHref?: string;
}

const isOpenStatus = (status: ApplicationStatus) => status === 'submitted' || status === 'under-review';

type TwoStepSource = Pick<TechnicianApplication, 'status' | 'emailUnconfirmed' | 'hevacrazRecommendedBy' | 'hevacrazRecommendedAt' | 'hevacrazReason' | 'nouDecidedBy' | 'nouDecidedAt' | 'nouDecisionReason' | 'nouReturnNote'>;

/** The two-step fields every row shares: kind, why it is waiting, and the HEVACRAZ / NOU history. */
function twoStepParts(kind: ApplicantKind, app: TwoStepSource): Pick<ApplicantRow, 'kind' | 'twoStep' | 'waiting' | 'waitingInput' | 'returned' | 'nouReturnNote' | 'recommendation'> {
  const twoStep = isTwoStepKind(kind);
  const recommendation: DetailItem[] = [];
  if (twoStep && app.hevacrazRecommendedBy) {
    recommendation.push(
      { label: 'Recommended By', value: app.hevacrazRecommendedBy },
      { label: 'Recommended On', value: app.hevacrazRecommendedAt ? formatDateTime(app.hevacrazRecommendedAt) : '—', mono: true },
      { label: 'HEVACRAZ Reason', value: app.hevacrazReason || '—' },
    );
  }
  if (twoStep && app.nouDecidedBy) {
    recommendation.push(
      { label: app.status === 'approved' ? 'Final Approval By' : 'NOU Decision By', value: app.nouDecidedBy },
      { label: 'NOU Reason', value: app.nouDecisionReason || '—' },
    );
  }
  const waitingInput: WaitingRow = { status: app.status, emailUnconfirmed: !!app.emailUnconfirmed, hevacrazRecommendedBy: app.hevacrazRecommendedBy, hevacrazRecommendedAt: app.hevacrazRecommendedAt, nouReturnNote: app.nouReturnNote };
  return {
    kind,
    twoStep,
    waiting: waitingReason(kind, waitingInput),
    waitingInput,
    returned: twoStep && app.status === 'under-review' && !!app.nouReturnNote,
    nouReturnNote: app.nouReturnNote,
    recommendation,
  };
}

/** What the reviewer ticks before deciding. */
function checksFor(row: ApplicantRow): Array<{ id: string; label: string }> {
  const checks = [
    { id: 'identity', label: 'The name and contact details look genuine' },
    { id: 'documents', label: 'The supporting documents were opened and match the details' },
  ];
  if (row.lane === 'technicians') checks.push({ id: 'registry', label: 'The registration number is not already used by someone else' });
  if (row.lane === 'suppliers') checks.push({ id: 'company', label: 'The company registration and tax details are in order' });
  if (row.lane === 'students') checks.push({ id: 'college', label: STUDENT_ID_REVIEW_CHECK });
  return checks;
}

function studentRow(app: StudentApplication & { emailUnconfirmed?: boolean }): ApplicantRow {
  return {
    lane: 'students', id: app.id, name: `${app.firstName} ${app.lastName}`, roleLabel: 'Student',
    status: app.status, isOpen: isOpenStatus(app.status), email: app.email, phone: app.phone,
    submittedAt: app.submittedAt, emailUnconfirmed: !!app.emailUnconfirmed, lastEmail: app.lastEmail, reviewNote: app.reviewNote,
    kind: 'student', twoStep: false, returned: false,
    waiting: isOpenStatus(app.status) && !app.idDocumentName
      ? 'Student ID or enrolment letter not uploaded. HEVACRAZ cannot approve until one is on file.'
      : waitingReason('student', { status: app.status, emailUnconfirmed: !!app.emailUnconfirmed }),
    details: [
      { label: 'Email', value: app.email, mono: true },
      { label: 'Phone', value: app.phone, mono: true },
      { label: 'College or Polytechnic', value: app.polytech },
      { label: 'Programme', value: app.fieldOfStudy },
      { label: 'Student ID', value: app.studentIdNumber, mono: true },
      { label: 'Enrolment Year', value: app.enrolmentYear, mono: true },
      { label: 'ID Document', value: app.idDocumentName || 'Not uploaded', mono: !!app.idDocumentName },
    ],
  };
}

function technicianRow(app: TechnicianApplication & { emailUnconfirmed?: boolean }): ApplicantRow {
  return {
    lane: 'technicians', id: app.id, name: app.name, roleLabel: `Technician · ${app.specialization}`,
    status: app.status, isOpen: isOpenStatus(app.status), email: app.email, phone: app.contactNumber,
    submittedAt: app.submittedAt, emailUnconfirmed: !!app.emailUnconfirmed, lastEmail: app.lastEmail, reviewNote: app.reviewNote,
    reviewHref: `/admin/applicants/${app.id}`,
    ...twoStepParts('technician', app),
    details: [
      { label: 'Email', value: app.email, mono: true },
      { label: 'Phone', value: app.contactNumber, mono: true },
      { label: 'Registration Number', value: app.registrationNumber, mono: true },
      { label: 'Sub-Sector', value: app.specialization },
      { label: 'Province', value: app.province },
      { label: 'District', value: app.district },
      { label: 'Employment', value: `${app.employmentStatus}${app.employer ? ` at ${app.employer}` : ''}` },
      { label: 'Experience', value: `${app.yearsExperience} years`, mono: true },
      { label: 'Refrigerants Handled', value: app.refrigerantsHandled.join(', ') || '—' },
      { label: 'Certifications Attached', value: app.certifications.length, mono: true },
    ],
  };
}

function supplierRow(app: SupplierApplicationRecord): ApplicantRow {
  return {
    lane: 'suppliers', id: app.id, name: app.companyName, roleLabel: `Supplier · ${app.supplierType}`,
    status: app.status, isOpen: isOpenStatus(app.status), email: app.email, phone: app.phone,
    submittedAt: app.submittedAt, emailUnconfirmed: !!app.emailUnconfirmed, lastEmail: app.lastEmail, reviewNote: app.reviewNote,
    ...twoStepParts('supplier', app),
    details: [
      { label: 'Contact Person', value: app.contactName },
      { label: 'Email', value: app.email, mono: true },
      { label: 'Phone', value: app.phone, mono: true },
      { label: 'Registration Number', value: app.registrationNumber, mono: true },
      { label: 'Province', value: app.province },
      { label: 'City', value: app.city },
      { label: 'Refrigerants Supplied', value: app.refrigerantsSupplied.join(', ') || '—' },
    ],
  };
}

function professionalRow(app: RegistrationApplication): ApplicantRow {
  const details = app.details ?? {};
  const services = Array.isArray(details.servicesOffered) ? (details.servicesOffered as string[]) : [];
  const extra: DetailItem[] = app.role === 'contractor'
    ? [
        { label: 'Trade', value: String(details.tradeSpecialization ?? '—') },
        { label: 'Years In Operation', value: String(details.yearsInOperation ?? '—'), mono: true },
        { label: 'Team Size', value: String(details.teamSize ?? '—'), mono: true },
        { label: 'Safety Certification', value: String(details.hasSafetyCertification ?? '—') },
        { label: 'Services', value: services.join(', ') || '—' },
      ]
    : [];
  return {
    lane: 'professionals', id: app.id, name: `${app.firstName} ${app.lastName}`, roleLabel: APPLICANT_ROLES[app.role].label,
    status: app.status, isOpen: isOpenStatus(app.status), email: app.email, phone: app.phone,
    submittedAt: app.submittedAt, emailUnconfirmed: !!app.emailUnconfirmed, lastEmail: app.lastEmail, reviewNote: app.reviewNote,
    notes: app.experienceSummary,
    ...twoStepParts(applicantKindFor('registration_application', app.role), app),
    details: [
      { label: 'Email', value: app.email, mono: true },
      { label: 'Phone', value: app.phone, mono: true },
      { label: 'Organisation', value: app.organisation || '—' },
      { label: 'Region', value: app.region },
      ...extra,
    ],
  };
}

function ApplicantDrawer({
  row,
  acting,
  onClose,
  onReview,
  onResend,
}: {
  row: ApplicantRow | null;
  acting: boolean;
  onClose: () => void;
  onReview: (row: ApplicantRow) => void;
  onResend: (row: ApplicantRow) => Promise<void>;
}) {
  const [sending, setSending] = useState(false);

  const blocked = !!row && row.isOpen && row.emailUnconfirmed;
  const note = row ? lastEmailNote(row.lastEmail) : null;

  return (
    <Drawer
      open={row !== null}
      onClose={onClose}
      size="lg"
      title={row?.name ?? ''}
      description={row && (
        <span className="flex flex-wrap items-center gap-2">
          <span>{row.roleLabel}</span>
          <StatusBadge status={row.status} />
          {row.returned && <ReturnedBadge />}
        </span>
      )}
      footer={row && row.isOpen && (
        <div className="space-y-2">
          {blocked && (
            <p className="text-xs font-medium text-[#B45309]" id="approve-blocked">{BLOCKED_REASON}. You can still reject it.</p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onReview(row)}
              disabled={acting}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#1C1917] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#44403C] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ClipboardCheck className="h-4 w-4" />
              Review
            </button>
            {blocked && (
              <button
                type="button"
                disabled={acting || sending}
                onClick={async () => {
                  setSending(true);
                  try { await onResend(row); } finally { setSending(false); }
                }}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#1C1917] bg-white px-4 py-2 text-sm font-medium text-[#1C1917] transition hover:bg-[#F5F5F4] disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
                {sending ? 'Sending…' : 'Resend Confirmation Email'}
              </button>
            )}
          </div>
        </div>
      )}
    >
      {row && (
        <div className="space-y-6">
          <div className="rounded-md border border-[#E5E0DB] bg-[#FAFAF9] px-3 py-2.5 text-sm leading-6 text-[#44403C]">
            <p className="text-xs font-medium text-[#78716C]">Why It&apos;s Waiting</p>
            <p>{row.waiting}</p>
            {blocked && (
              <p className="mt-1 text-[#57534E]">
                Approval opens once they click the link we emailed to <Meta>{row.email}</Meta>. Resend it if they say it never arrived.
                {note && <span className={note.problem ? 'font-medium text-[#B45309]' : ''}> {note.text}.</span>}
              </p>
            )}
          </div>

          <DetailList items={row.details} columns={2} />
          {row.notes && (
            <div>
              <p className="text-xs font-medium text-[#78716C]">Experience Summary</p>
              <p className="mt-1 whitespace-pre-line text-sm leading-6 text-[#44403C]">{row.notes}</p>
            </div>
          )}
          <DetailList
            columns={2}
            items={[
              { label: 'Submitted', value: formatDateTime(row.submittedAt), mono: true },
              { label: 'Email', value: row.emailUnconfirmed ? 'Not confirmed yet' : 'Confirmed' },
            ]}
          />

          {row.returned && row.nouReturnNote && (
            <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm leading-6 text-amber-900">
              <p className="text-xs font-medium">Returned By NOU</p>
              <p>{row.nouReturnNote}</p>
            </div>
          )}
          {row.recommendation && row.recommendation.length > 0 && <DetailList items={row.recommendation} columns={2} />}

          {row.status === 'rejected' && (
            <div className="rounded-md border border-[#E5E0DB] bg-[#FAFAF9] px-3 py-2 text-sm text-[#44403C]">
              <span className="font-medium">Reason:</span> {row.reviewNote || 'No reason recorded.'}
            </div>
          )}

          {row.lane === 'suppliers' && <SiteVisitBlock applicationId={row.id} canRecord={row.status !== 'approved' && row.status !== 'rejected'} />}

          <div>
            <p className="mb-2 text-xs font-medium text-[#78716C]">Documents</p>
            <ApplicationDocuments entityType={LANE_ENTITY[row.lane]} entityId={row.id} />
          </div>

          {row.reviewHref && (
            <Link href={row.reviewHref} className="inline-block text-sm font-medium text-[#1C1917] underline underline-offset-2">
              Open Full Review Page
            </Link>
          )}
        </div>
      )}
    </Drawer>
  );
}
