'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useAuditLogPage } from '@/lib/api';
import { useDebouncedValue } from '@/lib/use-debounced-value';
import { controlClass } from '@/components/ui/field-styles';

const ENTITY_LABELS: Record<string, string> = {
  technician_application: 'Technician Application',
  student_application: 'Student Application',
  supplier_application: 'Supplier Application',
  registration_application: 'Registration Application',
  membership: 'Membership',
  user: 'User',
  invite: 'Invite',
  course: 'Course',
  exam_submission: 'Exam Grading',
  certificate_request: 'Certificate Request',
  coc_request: 'CoC Request',
  supplier_reorder: 'Refrigerant Reorder',
  trade_permit: 'Trade Permit',
  supplier_compliance: 'Supplier Compliance',
  accident: 'Accident Investigation',
};

const labelFor = (type: string) => ENTITY_LABELS[type] ?? type.replace(/_/g, ' ');
const words = (value: string) => value.replace(/[_-]/g, ' ');

export default function AuditTrailPage() {
  const [entityType, setEntityType] = useState('');
  const [search, setSearch] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const q = useDebouncedValue(search.trim(), 300);
  const { data, error, isLoading, mutate } = useAuditLogPage({ entityType, q, from, to, page });

  const reset = <T,>(set: (v: T) => void) => (v: T) => { set(v); setPage(1); };
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const field = controlClass('input', { className: 'mt-1' });

  const exportParams = new URLSearchParams({ format: 'csv', ...(entityType && { entityType }), ...(q && { q }), ...(from && { from }), ...(to && { to }) });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1C1917]">Audit Trail</h1>
        <p className="mt-1 text-sm text-[#78716C]">Who made each review decision, and when. Every approval, rejection and investigation update is recorded here.</p>
        <a href={`/api/audit-log?${exportParams}`} download className="mt-3 inline-flex border border-[#D6D3D1] bg-white px-3 py-2 text-sm font-semibold text-[#1C1917] hover:bg-[#FAFAF9]">
          Export CSV (these filters, up to 5,000 entries)
        </a>
      </div>

      <div className="grid grid-cols-1 gap-3 border border-[#E5E0DB] bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="block text-sm font-medium text-[#1C1917]">Record type
          <select className={field} value={entityType} onChange={(e) => reset(setEntityType)(e.target.value)}>
            <option value="">All types</option>
            {(data?.entityTypes ?? []).map((t) => <option key={t} value={t}>{labelFor(t)}</option>)}
          </select>
        </label>
        <label className="block text-sm font-medium text-[#1C1917]">Search (person, action, note)
          <input className={field} value={search} onChange={(e) => reset(setSearch)(e.target.value)} placeholder="e.g. Alfred or rejected" />
        </label>
        <label className="block text-sm font-medium text-[#1C1917]">From
          <input type="date" className={field} value={from} onChange={(e) => reset(setFrom)(e.target.value)} />
        </label>
        <label className="block text-sm font-medium text-[#1C1917]">To
          <input type="date" className={field} value={to} onChange={(e) => reset(setTo)(e.target.value)} />
        </label>
      </div>

      {error && (
        <div role="alert" className="flex items-center justify-between gap-3 border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <span>The audit trail could not be loaded.</span>
          <button type="button" onClick={() => mutate()} className="border border-red-300 bg-white px-3 py-1.5 font-semibold hover:bg-red-100">Try Again</button>
        </div>
      )}

      {isLoading && !data && <p className="text-sm text-[#78716C]">Loading…</p>}

      {data && (
        <div className="border border-[#E5E0DB] bg-white">
          <p className="border-b border-[#E5E0DB] px-4 py-2 text-xs text-[#78716C]">{data.total.toLocaleString()} {data.total === 1 ? 'entry' : 'entries'}</p>
          {data.items.length === 0 ? (
            <p className="p-6 text-sm text-[#78716C]">Nothing matches these filters.</p>
          ) : (
            <ul className="divide-y divide-[#E5E0DB]">
              {data.items.map((e) => (
                <li key={e.id} className="px-4 py-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <p className="text-sm font-semibold text-[#1C1917]">
                      {labelFor(e.entityType)} <span className="font-normal text-[#78716C]">·</span> <span className="capitalize">{words(e.action)}</span>
                    </p>
                    <time className="text-xs text-[#78716C]" dateTime={e.createdAt}>{new Date(e.createdAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}</time>
                  </div>
                  <p className="mt-0.5 text-xs text-[#57534E]">
                    By {e.performedBy}{e.performedByRole ? ` (${words(e.performedByRole)})` : ''}
                    {(e.previousStatus || e.newStatus) && <> · <span className="capitalize">{words(e.previousStatus ?? 'none')}</span> → <span className="font-semibold capitalize">{words(e.newStatus ?? 'none')}</span></>}
                  </p>
                  {e.notes && <p className="mt-1 text-xs text-[#44403C]">Note: {e.notes}</p>}
                  <p className="mt-1 break-all text-xs text-[#57534E]">
                    {e.recordHref
                      ? <Link href={e.recordHref} className="font-semibold text-[#B45309] hover:underline">{e.recordLabel}</Link>
                      : `Record ${e.entityId} (name not available)`}
                  </p>
                </li>
              ))}
            </ul>
          )}
          {pages > 1 && (
            <div className="flex items-center justify-between border-t border-[#E5E0DB] px-4 py-3 text-sm">
              <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="border border-[#E5E0DB] px-3 py-1.5 font-semibold disabled:opacity-40">Previous</button>
              <span className="text-[#57534E]">Page {page} of {pages}</span>
              <button type="button" disabled={page >= pages} onClick={() => setPage((p) => p + 1)} className="border border-[#E5E0DB] px-3 py-1.5 font-semibold disabled:opacity-40">Next</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
