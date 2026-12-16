'use client';

import { useState } from 'react';
import { Building2, ClipboardCheck, Inbox, UserRoundCog, Wrench } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import {
  nouApproveRegistrationApplication,
  nouApproveSupplierApplication,
  nouApproveTechnicianApplication,
  rejectRegistrationApplication,
  rejectSupplierApplication,
  rejectTechnicianApplication,
  returnRegistrationApplication,
  returnSupplierApplication,
  returnTechnicianApplication,
  useNouContractorQueue,
  useNouSupplierQueue,
  useNouTechnicianQueue,
} from '@/lib/api';
import { ReviewModal } from '@/components/admin/ReviewModal';
import { SupplierReviewModal } from '@/components/supplier/SupplierReviewModal';
import { KycDocumentList, SiteVisitBlock } from '@/components/supplier/SiteVisitAndKyc';
import { ApplicationDocuments } from '@/components/admin/ApplicationDocuments';
import { Drawer } from '@/components/ui/Drawer';
import { DetailList, Meta, type DetailItem } from '@/components/ui/DetailList';
import { useToast } from '@/components/ui/Toast';
import { formatDateTime } from '@/lib/format-date';
import { waitingReason, type ApplicantKind } from '@/lib/server/two-step-review';
import type { TwoStepFields } from '@/types/index';

type Kind = 'technician' | 'contractor' | 'supplier';
type Filter = 'all' | Kind;

const FILTERS: Array<{ id: Filter; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'all', label: 'All', icon: Inbox },
  { id: 'technician', label: 'Technicians', icon: Wrench },
  { id: 'contractor', label: 'Contractors', icon: UserRoundCog },
  { id: 'supplier', label: 'Suppliers', icon: Building2 },
];

interface QueueRow {
  kind: Kind;
  id: string;
  name: string;
  roleLabel: string;
  email: string;
  phone: string;
  submittedAt: string;
  two: TwoStepFields;
  details: DetailItem[];
  notes?: string;
  entityType: 'technician_application' | 'registration_application' | 'supplier_application';
}

const ENTITY = { technician: 'technician_application', contractor: 'registration_application', supplier: 'supplier_application' } as const;

export default function NouApplicationsPage() {
  const { user, isLoading } = useAuth();
  const { success } = useToast();
  const canAct = user?.role === 'nou_officer';
  const allowed = user?.role === 'nou_officer' || user?.role === 'org_admin';

  const techs = useNouTechnicianQueue(allowed);
  const contractors = useNouContractorQueue(allowed);
  const suppliers = useNouSupplierQueue(allowed);

  const [filter, setFilter] = useState<Filter>('all');
  const [selected, setSelected] = useState<string | null>(null);
  const [reviewing, setReviewing] = useState<string | null>(null);
  const [acting, setActing] = useState(false);

  if (isLoading) return <div className="p-8 text-sm text-[#78716C]">Loading...</div>;
  if (!allowed) {
    return <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-sm text-red-700">Access restricted. This page is for the National Ozone Unit.</div>;
  }

  const pending = (status: string) => status === 'pending-nou';
  const rows: QueueRow[] = [
    ...(techs.data ?? []).filter((a) => pending(a.status)).map((a): QueueRow => ({
      kind: 'technician', id: a.id, name: a.name, roleLabel: `Technician · ${a.specialization}`, email: a.email, phone: a.contactNumber,
      submittedAt: a.submittedAt, two: a, entityType: ENTITY.technician,
      details: [
        { label: 'Email', value: a.email, mono: true },
        { label: 'Phone', value: a.contactNumber, mono: true },
        { label: 'Registration Number', value: a.registrationNumber, mono: true },
        { label: 'Sub-Sector', value: a.specialization },
        { label: 'Province', value: a.province },
        { label: 'District', value: a.district },
        { label: 'Employment', value: `${a.employmentStatus}${a.employer ? ` at ${a.employer}` : ''}` },
        { label: 'Experience', value: `${a.yearsExperience} years`, mono: true },
        { label: 'Refrigerants Handled', value: a.refrigerantsHandled.join(', ') || '—' },
      ],
    })),
    ...(contractors.data ?? []).filter((a) => pending(a.status) && a.role === 'contractor').map((a): QueueRow => {
      const d = a.details ?? {};
      const services = Array.isArray(d.servicesOffered) ? (d.servicesOffered as string[]) : [];
      return {
        kind: 'contractor', id: a.id, name: `${a.firstName} ${a.lastName}`, roleLabel: 'Contractor', email: a.email, phone: a.phone,
        submittedAt: a.submittedAt, two: a, entityType: ENTITY.contractor, notes: a.experienceSummary,
        details: [
          { label: 'Email', value: a.email, mono: true },
          { label: 'Phone', value: a.phone, mono: true },
          { label: 'Organisation', value: a.organisation || '—' },
          { label: 'Region', value: a.region },
          { label: 'Trade', value: String(d.tradeSpecialization ?? '—') },
          { label: 'Team Size', value: String(d.teamSize ?? '—'), mono: true },
          { label: 'Services', value: services.join(', ') || '—' },
        ],
      };
    }),
    ...(suppliers.data ?? []).filter((a) => pending(a.status)).map((a): QueueRow => ({
      kind: 'supplier', id: a.id, name: a.companyName, roleLabel: `Supplier · ${a.supplierType}`, email: a.email, phone: a.phone,
      submittedAt: a.submittedAt, two: a, entityType: ENTITY.supplier,
      details: [
        { label: 'Contact Person', value: a.contactName },
        { label: 'Email', value: a.email, mono: true },
        { label: 'Phone', value: a.phone, mono: true },
        { label: 'Registration Number', value: a.registrationNumber, mono: true },
        { label: 'Province', value: a.province },
        { label: 'City', value: a.city },
        { label: 'Refrigerants Supplied', value: a.refrigerantsSupplied.join(', ') || '—' },
        { label: 'Import Quota', value: a.importQuotaKg === undefined ? 'Not set' : `${a.importQuotaKg.toLocaleString()} kg`, mono: true },
      ],
    })),
  ].sort((x, y) => (x.two.hevacrazRecommendedAt ?? '').localeCompare(y.two.hevacrazRecommendedAt ?? ''));

  const counts: Record<Filter, number> = {
    all: rows.length,
    technician: rows.filter((r) => r.kind === 'technician').length,
    contractor: rows.filter((r) => r.kind === 'contractor').length,
    supplier: rows.filter((r) => r.kind === 'supplier').length,
  };
  const visible = rows.filter((r) => filter === 'all' || r.kind === filter);
  const selectedRow = rows.find((r) => r.id === selected) ?? null;
  const reviewRow = rows.find((r) => r.id === reviewing) ?? null;
  const loading = techs.data === undefined || contractors.data === undefined || suppliers.data === undefined;
  const error = techs.error ?? contractors.error ?? suppliers.error;

  const recommendationItems = (row: QueueRow): DetailItem[] => [
    { label: 'Recommended By', value: row.two.hevacrazRecommendedBy ?? '—' },
    { label: 'Recommended On', value: row.two.hevacrazRecommendedAt ? formatDateTime(row.two.hevacrazRecommendedAt) : '—', mono: true },
    { label: 'HEVACRAZ Reason', value: row.two.hevacrazReason || '—' },
  ];

  const run = async (row: QueueRow, action: () => Promise<unknown>, done: string) => {
    setActing(true);
    try {
      await action();
      success(done);
      setReviewing(null);
      setSelected(null);
    } finally {
      setActing(false);
    }
  };

  const approve = (row: QueueRow, reason: string) => run(row, () =>
    row.kind === 'technician' ? nouApproveTechnicianApplication(row.id, reason)
    : row.kind === 'contractor' ? nouApproveRegistrationApplication(row.id, reason)
    : nouApproveSupplierApplication(row.id, reason), `${row.name} was approved.`);
  const reject = (row: QueueRow, reason: string) => run(row, () =>
    row.kind === 'technician' ? rejectTechnicianApplication(row.id, { reason })
    : row.kind === 'contractor' ? rejectRegistrationApplication(row.id, { applicantMessage: reason })
    : rejectSupplierApplication(row.id, { applicantMessage: reason }), `${row.name}'s application was rejected.`);
  const sendBack = (row: QueueRow, reason: string) => run(row, () =>
    row.kind === 'technician' ? returnTechnicianApplication(row.id, reason)
    : row.kind === 'contractor' ? returnRegistrationApplication(row.id, reason)
    : returnSupplierApplication(row.id, reason), `${row.name} was returned to HEVACRAZ.`);

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-2xl font-bold text-[#1C1917]">Registration Approvals</h1>
        <p className="mt-1 max-w-2xl text-sm text-[#57534E]">
          HEVACRAZ has reviewed these applications and recommends them. Give the final decision, or send one back to HEVACRAZ with a note.
          {!canAct && ' You can view this queue, but only National Ozone Unit officers can decide.'}
        </p>
      </header>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by applicant type">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            aria-pressed={filter === f.id}
            className={`inline-flex items-center gap-1.5 border px-3.5 py-1.5 text-xs font-medium transition ${
              filter === f.id ? 'border-[#1C1917] bg-[#1C1917] text-white' : 'border-[#E5E0DB] bg-white text-[#57534E] hover:bg-[#FAFAF9]'
            }`}
          >
            <f.icon className="h-3.5 w-3.5" />
            {f.label}
            <span className={filter === f.id ? 'text-white/80' : 'text-[#78716C]'}>{counts[f.id]}</span>
          </button>
        ))}
      </div>

      {error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-sm text-red-700">{error instanceof Error ? error.message : 'Failed to load.'}</div>
      ) : loading ? (
        <div className="p-8 text-sm text-[#78716C]">Loading...</div>
      ) : visible.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#E5E0DB] bg-[#FAFAF9] p-8 text-center text-sm text-[#78716C]">Nothing is waiting for the National Ozone Unit.</div>
      ) : (
        <ul className="divide-y divide-[#E5E0DB] overflow-hidden rounded-lg border border-[#E5E0DB] bg-white">
          {visible.map((row) => (
            <li key={row.id}>
              <button
                type="button"
                onClick={() => setSelected(row.id)}
                className="grid w-full grid-cols-1 gap-1 px-4 py-3 text-left transition hover:bg-[#FAFAF9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1C1917] md:grid-cols-[minmax(0,1.4fr)_minmax(0,1.4fr)_minmax(0,1.2fr)] md:items-center md:gap-4"
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-[#1C1917]">{row.name}</span>
                  <span className="block truncate text-xs text-[#57534E]">{row.roleLabel}</span>
                </span>
                <span className="min-w-0">
                  <Meta className="block truncate">{row.email}</Meta>
                  <Meta className="block truncate">{row.phone}</Meta>
                </span>
                <span className="min-w-0 text-xs text-[#57534E]">
                  <span className="block truncate">By {row.two.hevacrazRecommendedBy ?? 'HEVACRAZ'}</span>
                  <Meta className="block">{row.two.hevacrazRecommendedAt ? formatDateTime(row.two.hevacrazRecommendedAt) : ''}</Meta>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <Drawer
        open={selectedRow !== null}
        onClose={() => setSelected(null)}
        size="lg"
        title={selectedRow?.name ?? ''}
        description={selectedRow?.roleLabel}
        footer={selectedRow && canAct && (
          <button
            type="button"
            onClick={() => setReviewing(selectedRow.id)}
            disabled={acting}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#1C1917] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#44403C] disabled:opacity-40"
          >
            <ClipboardCheck className="h-4 w-4" />
            Review
          </button>
        )}
      >
        {selectedRow && (
          <div className="space-y-6">
            <div className="rounded-md border border-[#E5E0DB] bg-[#FAFAF9] px-3 py-2.5 text-sm leading-6 text-[#44403C]">
              <p className="text-xs font-medium text-[#78716C]">HEVACRAZ Recommendation</p>
              <DetailList items={recommendationItems(selectedRow)} columns={1} className="mt-2" />
            </div>
            <DetailList items={selectedRow.details} columns={2} />
            {selectedRow.notes && (
              <div>
                <p className="text-xs font-medium text-[#78716C]">Experience Summary</p>
                <p className="mt-1 whitespace-pre-line text-sm leading-6 text-[#44403C]">{selectedRow.notes}</p>
              </div>
            )}
            <DetailList items={[{ label: 'Submitted', value: formatDateTime(selectedRow.submittedAt), mono: true }]} columns={2} />
            {selectedRow.kind === 'supplier' && (
              <>
                <div>
                  <p className="mb-2 text-xs font-medium text-[#78716C]">Company Documents (KYC)</p>
                  <KycDocumentList applicationId={selectedRow.id} />
                </div>
                <SiteVisitBlock applicationId={selectedRow.id} canRecord={false} />
              </>
            )}
            <div>
              <p className="mb-2 text-xs font-medium text-[#78716C]">Documents</p>
              <ApplicationDocuments entityType={selectedRow.entityType} entityId={selectedRow.id} />
            </div>
          </div>
        )}
      </Drawer>

      {reviewRow && reviewRow.kind === 'supplier' && (
        <SupplierReviewModal
          applicationId={reviewRow.id}
          waiting={(siteVisitRecorded) => waitingReason('supplier', { status: 'pending-nou', ...reviewRow.two, siteVisitRecorded })}
          open
          onClose={() => setReviewing(null)}
          title={reviewRow.name}
          subtitle={reviewRow.roleLabel}
          details={[
            ...recommendationItems(reviewRow),
            ...reviewRow.details,
            { label: 'If You Approve', value: 'The account is created and the applicant is emailed that they are approved. Your name is recorded as the final approver.' },
          ]}
          checks={[
            { id: 'recommendation', label: 'The HEVACRAZ recommendation and its reason make sense' },
            { id: 'details', label: 'The applicant details are complete and consistent' },
            { id: 'documents', label: 'The supporting documents were opened and match' },
          ]}
          approveLabel="Approve"
          busy={acting}
          extraActions={[{
            id: 'return',
            label: 'Return to HEVACRAZ',
            reasonLabel: 'What HEVACRAZ needs to fix',
            tone: 'neutral',
            onSubmit: (reason) => sendBack(reviewRow, reason),
          }]}
          onDecision={(decision, reason) => (decision === 'approve' ? approve(reviewRow, reason) : reject(reviewRow, reason))}
        />
      )}
      {reviewRow && reviewRow.kind !== 'supplier' && (
        <ReviewModal
          open
          onClose={() => setReviewing(null)}
          title={reviewRow.name}
          subtitle={reviewRow.roleLabel}
          waitingReason={waitingReason(reviewRow.kind as ApplicantKind, { status: 'pending-nou', ...reviewRow.two })}
          details={[
            ...recommendationItems(reviewRow),
            ...reviewRow.details,
            { label: 'If You Approve', value: 'The account is created and the applicant is emailed that they are approved. Your name is recorded as the final approver.' },
          ]}
          checks={[
            { id: 'recommendation', label: 'The HEVACRAZ recommendation and its reason make sense' },
            { id: 'details', label: 'The applicant details are complete and consistent' },
            { id: 'documents', label: 'The supporting documents were opened and match' },
          ]}
          approveLabel="Approve"
          busy={acting}
          extraActions={[{
            id: 'return',
            label: 'Return to HEVACRAZ',
            reasonLabel: 'What HEVACRAZ needs to fix',
            tone: 'neutral',
            onSubmit: (reason) => sendBack(reviewRow, reason),
          }]}
          onDecision={(decision, reason) => (decision === 'approve' ? approve(reviewRow, reason) : reject(reviewRow, reason))}
        />
      )}
    </div>
  );
}
