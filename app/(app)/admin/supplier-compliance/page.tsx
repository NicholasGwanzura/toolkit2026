'use client';

import { useMemo, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import {
  useSupplierComplianceApplications,
  approveSupplierComplianceApplication,
  rejectSupplierComplianceApplication,
} from '@/lib/api';
import type { SupplierComplianceApplication } from '@/types/index';
import {
  CERTIFICATE_TYPE_LABELS,
  COMPLIANCE_FILTERS,
  COMPLIANCE_STATUS_LABELS,
  complianceCounts,
  isPendingCompliance,
  matchesComplianceFilter,
  type ComplianceFilter,
} from '@/lib/supplier-compliance-review';
import { FOCUS_RING, PANEL } from '@/components/dashboard/DashboardCard';
import { Modal } from '@/components/ui/Modal';
import { Pager } from '@/components/ui/Pager';
import { ReviewModal } from '@/components/admin/ReviewModal';
import { useToast } from '@/components/ui/Toast';
import { BADGE_SIZE } from '@/components/ui/compact';

const PAGE_SIZE = 20;

const STATUS_STYLE: Record<SupplierComplianceApplication['status'], string> = {
  draft: 'border-[#E5E0DB] bg-[#F7F4EF] text-[#44403C]',
  submitted: 'border-amber-200 bg-amber-50 text-[#B45309]',
  'under-review': 'border-amber-200 bg-amber-50 text-[#B45309]',
  approved: 'border-[#7A6A54] bg-[#F1F5F1] text-[#3F5A3F]',
  rejected: 'border-red-200 bg-red-50 text-red-700',
};

function formatDate(iso: string) {
  return new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' }).format(new Date(iso));
}

function StatusPill({ status }: { status: SupplierComplianceApplication['status'] }) {
  return (
    <span className={`${BADGE_SIZE} ${STATUS_STYLE[status]}`}>
      {COMPLIANCE_STATUS_LABELS[status]}
    </span>
  );
}

export default function AdminSupplierCompliancePage() {
  const { data, error: loadError, isLoading, mutate } = useSupplierComplianceApplications();
  const [filter, setFilter] = useState<ComplianceFilter>('pending');
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState<string | null>(null);
  const [reviewing, setReviewing] = useState<SupplierComplianceApplication | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const { success } = useToast();

  const rows = useMemo(
    () => [...(data ?? [])].sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()),
    [data],
  );
  const counts = complianceCounts(rows);
  const filtered = rows.filter((r) => matchesComplianceFilter(r.status, filter));
  const lastPage = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, lastPage);
  const visible = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const selected = rows.find((r) => r.id === openId) ?? null;

  const decide = async (entry: SupplierComplianceApplication, decision: 'approve' | 'reject', reason: string) => {
    if (decision === 'approve') {
      await approveSupplierComplianceApplication(entry.id, reason);
      success('Certificate approved.');
    } else {
      await rejectSupplierComplianceApplication(entry.id, reason);
      success('Request rejected.');
    }
    await mutate();
    setReviewing(null);
    setOpenId(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1C1917]">Supplier Compliance Certificates</h1>
        <p className="mt-1 text-sm text-[#57534E]">
          Review the compliance certificate requests that suppliers submit each month. The supplier is notified of every decision.
        </p>
      </div>

      {actionError && (
        <div role="alert" className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" /> {actionError}
        </div>
      )}

      <div role="tablist" aria-label="Filter by status" className="flex flex-wrap gap-2">
        {COMPLIANCE_FILTERS.map((tab) => {
          const active = filter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => { setFilter(tab.key); setPage(1); }}
              className={`min-h-11 rounded-lg border px-4 text-sm font-semibold ${FOCUS_RING} ${active ? 'border-[#1C1917] bg-[#1C1917] text-white' : 'border-[#E5E0DB] bg-white text-[#44403C] hover:bg-[#F7F4EF]'}`}
            >
              {tab.label} ({counts[tab.key]})
            </button>
          );
        })}
      </div>

      <section className={PANEL} aria-label="Compliance certificate requests">
        {isLoading ? (
          <p role="status" className="p-8 text-center text-sm text-[#57534E]">Loading requests…</p>
        ) : loadError ? (
          <div role="alert" className="p-8 text-center text-sm text-red-700">
            Could not load the requests.{' '}
            <button type="button" onClick={() => void mutate()} className={`font-semibold underline ${FOCUS_RING}`}>Try Again</button>
          </div>
        ) : filtered.length === 0 ? (
          <p className="p-8 text-center text-sm text-[#57534E]">
            {filter === 'pending' ? 'Nothing is waiting for review.' : 'No requests match this filter.'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E5E0DB] bg-[#F7F4EF] text-xs font-semibold text-[#57534E]">
                <tr>
                  <th scope="col" className="px-4 py-3">Supplier</th>
                  <th scope="col" className="px-4 py-3">Certificate Type</th>
                  <th scope="col" className="px-4 py-3">Month Covered</th>
                  <th scope="col" className="px-4 py-3">Submitted</th>
                  <th scope="col" className="px-4 py-3">Status</th>
                  <th scope="col" className="px-4 py-3"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E0DB]">
                {visible.map((entry) => (
                  <tr key={entry.id}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#1C1917]">{entry.supplierName}</p>
                      <p className="text-xs text-[#57534E]">{entry.supplierEmail}</p>
                    </td>
                    <td className="px-4 py-3 text-[#44403C]">{CERTIFICATE_TYPE_LABELS[entry.certificateType]}</td>
                    <td className="px-4 py-3 text-[#44403C]">{entry.monthCoverage}</td>
                    <td className="px-4 py-3 text-[#44403C]">{formatDate(entry.submittedAt)}</td>
                    <td className="px-4 py-3"><StatusPill status={entry.status} /></td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => { setOpenId(entry.id); setActionError(null); }}
                        className={`min-h-11 rounded-lg border border-[#E5E0DB] px-3 text-sm font-semibold text-[#1C1917] hover:bg-[#F7F4EF] ${FOCUS_RING}`}
                      >
                        Review<span className="sr-only"> {entry.supplierName}, {entry.monthCoverage}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {filtered.length > PAGE_SIZE && (
          <Pager page={currentPage} pageSize={PAGE_SIZE} total={filtered.length} onPage={setPage} />
        )}
      </section>

      <Modal open={selected !== null && !reviewing} onClose={() => setOpenId(null)} title="Compliance Certificate Request" size="lg">
        {selected && (
          <div className="space-y-4">
            {actionError && (
              <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{actionError}</p>
            )}
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <Field label="Supplier" value={selected.supplierName} />
              <Field label="Supplier Email" value={selected.supplierEmail} />
              <Field label="Contact Person" value={selected.contactPerson || 'Not given'} />
              <Field label="Certificate Type" value={CERTIFICATE_TYPE_LABELS[selected.certificateType]} />
              <Field label="Month Covered" value={selected.monthCoverage} />
              <Field label="Sites Covered" value={String(selected.sitesCovered)} />
              <Field label="Submitted" value={formatDate(selected.submittedAt)} />
              <div>
                <dt className="text-xs font-semibold text-[#57534E]">Status</dt>
                <dd className="mt-1"><StatusPill status={selected.status} /></dd>
              </div>
            </dl>
            <div>
              <p className="text-xs font-semibold text-[#57534E]">Supporting Summary</p>
              <p className="mt-1 whitespace-pre-wrap rounded-lg border border-[#E5E0DB] bg-[#F7F4EF] p-3 text-sm text-[#1C1917]">
                {selected.supportingSummary || 'No summary was given.'}
              </p>
            </div>
            {selected.notes && (
              <div>
                <p className="text-xs font-semibold text-[#57534E]">{selected.status === 'rejected' ? 'Rejection Reason' : 'Notes'}</p>
                <p className="mt-1 whitespace-pre-wrap text-sm text-[#1C1917]">{selected.notes}</p>
              </div>
            )}
            <p className="text-xs text-[#57534E]">Suppliers do not upload a document with this request, so there is no file to open.</p>
            {isPendingCompliance(selected.status) && (
              <div className="flex justify-end border-t border-[#E5E0DB] pt-4">
                <button
                  type="button"
                  onClick={() => setReviewing(selected)}
                  className={`inline-flex min-h-11 items-center bg-[#1C1917] px-4 text-sm font-semibold text-white hover:bg-[#292524] ${FOCUS_RING}`}
                >
                  Start Review
                </button>
              </div>
            )}
          </div>
        )}
      </Modal>

      {reviewing && (
        <ReviewModal
          open
          onClose={() => setReviewing(null)}
          title={`${CERTIFICATE_TYPE_LABELS[reviewing.certificateType]} Certificate`}
          subtitle={`${reviewing.supplierName}, ${reviewing.monthCoverage}`}
          waitingReason={`Submitted ${formatDate(reviewing.submittedAt)} and ${COMPLIANCE_STATUS_LABELS[reviewing.status].toLowerCase()}, covering ${reviewing.monthCoverage}.`}
          details={[
            { label: 'Supplier', value: reviewing.supplierName },
            { label: 'Supplier Email', value: reviewing.supplierEmail, mono: true },
            { label: 'Contact Person', value: reviewing.contactPerson || 'Not given' },
            { label: 'Month Covered', value: reviewing.monthCoverage, mono: true },
            { label: 'Sites Covered', value: String(reviewing.sitesCovered), mono: true },
            { label: 'Submitted', value: formatDate(reviewing.submittedAt), mono: true },
            { label: 'Supporting Summary', value: reviewing.supportingSummary || 'No summary was given.' },
          ]}
          checks={[
            { id: 'type', label: 'The certificate type matches the supplier and the month covered.' },
            { id: 'summary', label: 'The supporting summary backs up the request.' },
            { id: 'sites', label: `The number of sites covered (${reviewing.sitesCovered}) is plausible for this supplier.` },
          ]}
          onDecision={(decision, reason) => decide(reviewing, decision, reason)}
        />
      )}
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-semibold text-[#57534E]">{label}</dt>
      <dd className="mt-1 text-[#1C1917]">{value}</dd>
    </div>
  );
}
