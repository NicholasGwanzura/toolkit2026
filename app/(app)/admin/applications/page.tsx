'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Building2,
  CheckCircle2,
  Send,
  GraduationCap,
  HelpCircle,
  MailWarning,
  UserRoundCog,
  Wrench,
  XCircle,
} from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { RegistryMatchPrompt, registryMatchFrom, type RegistryMatch } from '@/components/admin/RegistryMatchPrompt';
import {
  approveRegistrationApplication,
  approveStudentApplication,
  approveSupplierApplication,
  adminResendConfirmation,
  approveTechnicianApplication,
  rejectRegistrationApplication,
  rejectStudentApplication,
  rejectSupplierApplication,
  rejectTechnicianApplication,
  useApplicationCounts,
  useRegistrationApplicationsPage,
  useStudentApplicationsPage,
  useSupplierApplicationsPage,
  useTechnicianApplicationsPage,
  type RejectionNotes,
} from '@/lib/api';
import { APPLICANT_ROLES } from '@/lib/application-roles';
import { ApplicationDocuments } from '@/components/admin/ApplicationDocuments';
import { Drawer } from '@/components/ui/Drawer';
import { Steps } from '@/components/ui/Steps';
import { DetailList, Meta, type DetailItem } from '@/components/ui/DetailList';
import type {
  ApplicationStatus,
  RegistrationApplication,
  StudentApplication,
  TechnicianApplication,
} from '@/types/index';
import type { SupplierApplicationRecord } from '@/lib/api';
import { Pager } from '@/components/ui/Pager';
import { useConfirm } from '@/components/admin/useConfirm';
import { RejectApplicationDialog } from '@/components/admin/RejectApplicationDialog';
import { useToast } from '@/components/ui/Toast';
import { daysSince, formatDateTime } from '@/lib/format-date';
import { lastEmailNote } from '@/lib/application-email-note';
import { approvalConsequence } from '@/lib/approval-text';
import { controlClass } from '@/components/ui/field-styles';

const PAGE_SIZE = 25;

type Lane = 'students' | 'technicians' | 'professionals' | 'suppliers';
type StatusFilter = 'open' | 'awaiting-email' | 'approved' | 'rejected' | 'all';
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
  approved: 'bg-[#EEF3EE] text-[#2F4A2F] border-[#5A7D5A]/30',
  rejected: 'bg-[#F5F5F4] text-[#57534E] border-[#E5E0DB]',
};

const STATUS_LABEL: Record<ApplicationStatus, string> = {
  submitted: 'Submitted',
  'under-review': 'Under review',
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
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${STATUS_BADGE[status]}`}
    >
      {STATUS_LABEL[status]}
    </span>
  );
}

function EmailUnconfirmedBadge() {
  return (
    <span
      title="This applicant has not clicked the link in their confirmation email yet. They cannot be approved until they do."
      className="inline-flex items-center gap-1 rounded-full border border-[#E5E0DB] bg-white px-2.5 py-0.5 text-xs font-medium text-[#B45309]"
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
  const { confirm, dialog } = useConfirm();
  const [active, setActive] = useState<Lane>(() => {
    const lane = params.get('lane');
    return lane && lane in LANE_META ? (lane as Lane) : 'students';
  });
  const [acting, setActing] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [registryMatch, setRegistryMatch] = useState<{ id: string; name: string; match: RegistryMatch } | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(
    () => STATUS_FILTERS.find((f) => f.id === params.get('status'))?.id ?? 'open',
  );
  const [search, setSearch] = useState(() => params.get('q') ?? '');
  const [selected, setSelected] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<{
    lane: Lane;
    id: string;
    title: string;
  } | null>(null);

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

  const handleApprove = async (lane: Lane, id: string, name: string, linkToExisting = false) => {
    // The "link to existing record" prompt is itself the confirmation.
    if (!linkToExisting && !(await confirm({
      title: `Approve ${name}?`,
      description: approvalConsequence(lane, name),
      confirmLabel: 'Approve Application',
    }))) return;
    setActing(true);
    setActionError(null);
    setRegistryMatch(null);
    try {
      if (lane === 'students') await approveStudentApplication(id);
      else if (lane === 'technicians') await approveTechnicianApplication(id, { linkToExisting });
      else if (lane === 'professionals') await approveRegistrationApplication(id);
      else await approveSupplierApplication(id);
      success(`${name}'s application was approved.`);
      setSelected(null);
    } catch (err) {
      const match = lane === 'technicians' ? registryMatchFrom(err) : null;
      if (match) setRegistryMatch({ id, name, match });
      else setActionError(err instanceof Error ? err.message : 'Could not approve this application.');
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

  const handleRejectConfirm = async (notes: RejectionNotes) => {
    if (!rejectTarget) return;
    setActing(true);
    setActionError(null);
    try {
      if (rejectTarget.lane === 'students') await rejectStudentApplication(rejectTarget.id, notes);
      else if (rejectTarget.lane === 'technicians')
        await rejectTechnicianApplication(rejectTarget.id, notes);
      else if (rejectTarget.lane === 'professionals') await rejectRegistrationApplication(rejectTarget.id, notes);
      else await rejectSupplierApplication(rejectTarget.id, notes);
      success(`${rejectTarget.title}'s application was rejected.`);
      setSelected(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not reject this application.');
    } finally {
      setRejectTarget(null);
      setActing(false);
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
            <li>Approving a technician adds them to the public registry.</li>
            <li>Applicants are emailed when you approve or reject, so write the rejection message for them to read.</li>
          </ul>
        </details>
      </header>

      {registryMatch && (
        <RegistryMatchPrompt
          match={registryMatch.match}
          busy={acting}
          onConfirm={() => handleApprove('technicians', registryMatch.id, registryMatch.name, true)}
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
                className={`inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-xs font-medium ${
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
          {STATUS_FILTERS.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => setStatusFilter(option.id)}
              aria-pressed={statusFilter === option.id}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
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
        onApprove={(row) => handleApprove(row.lane, row.id, row.name)}
        onReject={(row) => setRejectTarget({ lane: row.lane, id: row.id, title: row.name })}
        onResend={(row) => handleResend(row.lane, row.id, row.email)}
      />

      {rejectTarget && (
        <RejectApplicationDialog
          name={rejectTarget.title}
          busy={acting}
          onConfirm={handleRejectConfirm}
          onCancel={() => setRejectTarget(null)}
        />
      )}
      {dialog}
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
  details: DetailItem[];
  /** Longer free text, shown below the details. */
  notes?: string;
  reviewHref?: string;
}

const isOpenStatus = (status: ApplicationStatus) => status === 'submitted' || status === 'under-review';

function studentRow(app: StudentApplication & { emailUnconfirmed?: boolean }): ApplicantRow {
  return {
    lane: 'students', id: app.id, name: `${app.firstName} ${app.lastName}`, roleLabel: 'Student',
    status: app.status, isOpen: isOpenStatus(app.status), email: app.email, phone: app.phone,
    submittedAt: app.submittedAt, emailUnconfirmed: !!app.emailUnconfirmed, lastEmail: app.lastEmail, reviewNote: app.reviewNote,
    details: [
      { label: 'Email', value: app.email, mono: true },
      { label: 'Phone', value: app.phone, mono: true },
      { label: 'Institution', value: app.polytech },
      { label: 'Programme', value: app.fieldOfStudy },
      { label: 'Student ID', value: app.studentIdNumber, mono: true },
      { label: 'Enrolment Year', value: app.enrolmentYear, mono: true },
      ...(app.idDocumentName ? [{ label: 'ID Document', value: app.idDocumentName, mono: true }] : []),
    ],
  };
}

function technicianRow(app: TechnicianApplication & { emailUnconfirmed?: boolean }): ApplicantRow {
  return {
    lane: 'technicians', id: app.id, name: app.name, roleLabel: `Technician · ${app.specialization}`,
    status: app.status, isOpen: isOpenStatus(app.status), email: app.email, phone: app.contactNumber,
    submittedAt: app.submittedAt, emailUnconfirmed: !!app.emailUnconfirmed, lastEmail: app.lastEmail, reviewNote: app.reviewNote,
    reviewHref: `/admin/applicants/${app.id}`,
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
    details: [
      { label: 'Email', value: app.email, mono: true },
      { label: 'Phone', value: app.phone, mono: true },
      { label: 'Organisation', value: app.organisation || '—' },
      { label: 'Region', value: app.region },
      ...extra,
    ],
  };
}

const REVIEW_STEPS = [
  { id: 'details', label: 'Check Details' },
  { id: 'documents', label: 'Check Documents' },
  { id: 'decide', label: 'Decide' },
] as const;

function ApplicantDrawer({
  row,
  acting,
  onClose,
  onApprove,
  onReject,
  onResend,
}: {
  row: ApplicantRow | null;
  acting: boolean;
  onClose: () => void;
  onApprove: (row: ApplicantRow) => void;
  onReject: (row: ApplicantRow) => void;
  onResend: (row: ApplicantRow) => Promise<void>;
}) {
  // Start at step one for each applicant.
  const [step, setStep] = useState(0);
  const [stepFor, setStepFor] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  if ((row?.id ?? null) !== stepFor) {
    setStepFor(row?.id ?? null);
    setStep(0);
  }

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
        </span>
      )}
      footer={row && row.isOpen && (
        <div className="space-y-2">
          {blocked && (
            <p className="text-xs font-medium text-[#B45309]" id="approve-blocked">{BLOCKED_REASON}.</p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onApprove(row)}
              disabled={acting || blocked}
              aria-describedby={blocked ? 'approve-blocked' : undefined}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#1C1917] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#44403C] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <CheckCircle2 className="h-4 w-4" />
              Approve
            </button>
            <button
              type="button"
              onClick={() => onReject(row)}
              disabled={acting}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E0DB] bg-white px-4 py-2 text-sm font-medium text-red-700 transition hover:bg-[#FAFAF9] disabled:opacity-50"
            >
              <XCircle className="h-4 w-4" />
              Reject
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
          <Steps steps={REVIEW_STEPS} current={step} onStepClick={setStep} />

          {step === 0 && (
            <div className="space-y-5">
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
              {note && (
                <p className={`text-sm ${note.problem ? 'font-medium text-[#B45309]' : 'text-[#57534E]'}`}>
                  {note.text}.
                </p>
              )}
              {row.reviewHref && (
                <Link href={row.reviewHref} className="inline-block text-sm font-medium text-[#1C1917] underline underline-offset-2">
                  Open Full Review Page
                </Link>
              )}
            </div>
          )}

          {step === 1 && (
            <div className="space-y-2">
              <p className="text-sm text-[#57534E]">Open each file to confirm it matches the details you checked.</p>
              <ApplicationDocuments entityType={LANE_ENTITY[row.lane]} entityId={row.id} defaultOpen />
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4 text-sm text-[#44403C]">
              {row.status === 'approved' && <p>This application was approved.</p>}
              {row.status === 'rejected' && (
                <div className="rounded-md border border-[#E5E0DB] bg-[#FAFAF9] px-3 py-2">
                  <span className="font-medium">Reason:</span> {row.reviewNote || 'No reason recorded.'}
                </div>
              )}
              {row.isOpen && !blocked && <p>Approve or reject this application using the buttons below. The applicant is emailed the decision.</p>}
              {blocked && (
                <div className="rounded-md border border-[#E5E0DB] bg-[#FAFAF9] px-3 py-2.5 leading-6">
                  <p className="font-medium text-[#B45309]">{BLOCKED_REASON}.</p>
                  <p className="text-[#57534E]">
                    Approval opens once they click the link we emailed to <Meta>{row.email}</Meta>. Resend it if they say it never arrived.
                  </p>
                  {note && <p className={note.problem ? 'font-medium text-[#B45309]' : 'text-[#57534E]'}>{note.text}.</p>}
                </div>
              )}
            </div>
          )}

          <div className="flex justify-between border-t border-[#E5E0DB] pt-4">
            <button
              type="button"
              disabled={step === 0}
              onClick={() => setStep(step - 1)}
              className="rounded-md border border-[#E5E0DB] px-3 py-1.5 text-sm font-medium text-[#57534E] hover:bg-[#FAFAF9] disabled:opacity-40"
            >
              Back
            </button>
            {step < REVIEW_STEPS.length - 1 && (
              <button
                type="button"
                onClick={() => setStep(step + 1)}
                className="rounded-md border border-[#1C1917] px-3 py-1.5 text-sm font-medium text-[#1C1917] hover:bg-[#F5F5F4]"
              >
                Next: {REVIEW_STEPS[step + 1].label}
              </button>
            )}
          </div>
        </div>
      )}
    </Drawer>
  );
}
