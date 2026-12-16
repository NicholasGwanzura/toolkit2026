'use client';

import { useMemo, useState, type KeyboardEvent } from 'react';
import { Award, FileSearch } from 'lucide-react';
import type { TrainerCertificateRequest } from '@/types/index';
import { Drawer } from '@/components/ui/Drawer';
import { DetailList } from '@/components/ui/DetailList';
import { Select, SearchInput } from '@/components/ui/Field';
import { ViewToggle, useViewMode } from '@/components/ui/ViewToggle';
import { cn } from '@/lib/utils';
import { formatDay } from '@/lib/format-date';
import { ReviewModal } from '@/components/admin/ReviewModal';
import { BADGE_SIZE } from '@/components/ui/compact';

type StatusKey = 'submitted' | 'approved' | 'issued' | 'rejected' | 'revoked';
type StatusFilter = 'all' | StatusKey;

const STATUS_LABEL: Record<StatusKey, string> = {
  submitted: 'Submitted',
  approved: 'Approved',
  issued: 'Issued',
  rejected: 'Rejected',
  revoked: 'Revoked',
};

const STATUS_STYLE: Record<StatusKey, string> = {
  submitted: 'border-[#B45309]/40 bg-[#FEF3C7] text-[#78350F]',
  approved: 'border-[#5A7D5A]/40 bg-[#EEF3EE] text-[#2F4A2F]',
  issued: 'border-[#5A7D5A]/40 bg-[#EEF3EE] text-[#2F4A2F]',
  rejected: 'border-red-300 bg-red-50 text-red-800',
  revoked: 'border-red-300 bg-red-50 text-red-800',
};

export function requestStatus(request: TrainerCertificateRequest): StatusKey {
  if (request.revokedAt) return 'revoked';
  if (request.status === 'submitted-for-admin-approval') return 'submitted';
  if (request.status === 'admin-approved') return 'approved';
  if (request.status === 'issued') return 'issued';
  return 'rejected';
}

function Status({ status }: { status: StatusKey }) {
  return (
    <span className={cn(BADGE_SIZE, STATUS_STYLE[status])}>
      {STATUS_LABEL[status]}
    </span>
  );
}

const scores = (r: TrainerCertificateRequest) => `${r.theoryScore} / ${r.practicalScore} / ${r.overallScore}`;
const SCORES_TIP = 'Theory / Practical / Overall, in percent';
const FOCUS = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1C1917]';

function lastMonths(count: number): { value: string; label: string }[] {
  const now = new Date();
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    return {
      value: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
      label: d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }),
    };
  });
}

interface Props {
  requests: TrainerCertificateRequest[];
  /** technician id -> province, for the Region filter. */
  provinceById: Map<string, string | undefined>;
  provinces: { id: string; name: string }[];
  loading?: boolean;
  error?: string;
  /** Resolves when the decision is saved; rejects with the API error so the review modal can show it. */
  onDecision: (id: string, decision: 'approve' | 'reject', reason: string) => Promise<void>;
  onRevoke: (request: TrainerCertificateRequest) => void;
}

export function CertificateRequestsPanel({ requests, provinceById, provinces, loading, error, onDecision, onRevoke }: Props) {
  const [view, setView] = useViewMode('certificate-requests-view');
  const [search, setSearch] = useState('');
  const [region, setRegion] = useState('');
  const [month, setMonth] = useState('');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [openId, setOpenId] = useState<string | null>(null);
  const [reviewId, setReviewId] = useState<string | null>(null);
  const months = useMemo(() => lastMonths(12), []);

  // Everything except the status filter, so the tiles show counts for the other filters.
  const scoped = useMemo(() => {
    const term = search.trim().toLowerCase();
    return requests.filter((r) => {
      const matchesSearch = !term
        || r.technicianName.toLowerCase().includes(term)
        || r.courseTitle.toLowerCase().includes(term)
        || r.trainerName.toLowerCase().includes(term)
        || r.technicianRegistrationNumber.toLowerCase().includes(term)
        || (r.certificateNumber ?? '').toLowerCase().includes(term);
      const matchesRegion = !region || provinceById.get(r.technicianId) === region;
      const matchesMonth = !month || r.submittedAt.startsWith(month) || r.examDate.startsWith(month);
      return matchesSearch && matchesRegion && matchesMonth;
    });
  }, [requests, search, region, month, provinceById]);

  const counts = useMemo(() => {
    const c: Record<StatusKey, number> = { submitted: 0, approved: 0, issued: 0, rejected: 0, revoked: 0 };
    for (const r of scoped) c[requestStatus(r)] += 1;
    return c;
  }, [scoped]);

  const visible = useMemo(() => (status === 'all' ? scoped : scoped.filter((r) => requestStatus(r) === status)), [scoped, status]);
  const reviewing = reviewId ? requests.find((r) => r.id === reviewId) ?? null : null;
  const open = openId ? requests.find((r) => r.id === openId) ?? null : null;
  const filtered = Boolean(search || region || month || status !== 'all');
  const clearFilters = () => { setSearch(''); setRegion(''); setMonth(''); setStatus('all'); };

  const tiles: { key: StatusKey; tone: string }[] = [
    { key: 'submitted', tone: counts.submitted > 0 ? 'text-[#B45309]' : 'text-[#1C1917]' },
    { key: 'approved', tone: 'text-[#1C1917]' },
    { key: 'issued', tone: 'text-[#1C1917]' },
    { key: 'rejected', tone: 'text-[#1C1917]' },
  ];

  const onRowKey = (event: KeyboardEvent, id: string) => {
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setOpenId(id); }
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map(({ key, tone }) => {
          const active = status === key;
          return (
            <button
              key={key}
              type="button"
              aria-pressed={active}
              onClick={() => setStatus(active ? 'all' : key)}
              className={cn(
                'rounded-lg border bg-white px-4 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1C1917] focus-visible:ring-offset-2',
                active ? 'border-[#1C1917]' : 'border-[#E5E0DB] hover:border-[#A8A29E]',
              )}
            >
              <span className="block text-sm font-medium text-[#57534E]">{STATUS_LABEL[key]}</span>
              <span className={cn('mt-0.5 block font-mono text-2xl font-semibold tabular-nums', tone)}>{counts[key]}</span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_200px_200px]">
        <SearchInput value={search} onChange={setSearch} label="Search requests" placeholder="Search technician, course, trainer or certificate" />
        <Select aria-label="Region" value={region} onChange={(e) => setRegion(e.target.value)}>
          <option value="">All Regions</option>
          {provinces.map((p) => <option key={p.id} value={p.name}>{p.name}</option>)}
        </Select>
        <Select aria-label="Month" value={month} onChange={(e) => setMonth(e.target.value)}>
          <option value="">All Months</option>
          {months.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
        </Select>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Filter by status" className="flex flex-wrap gap-1.5">
          {(['all', 'submitted', 'approved', 'issued', 'rejected', 'revoked'] as const).map((key) => {
            const active = status === key;
            const label = key === 'all' ? 'All' : STATUS_LABEL[key];
            return (
              <button
                key={key}
                type="button"
                aria-pressed={active}
                onClick={() => setStatus(key)}
                className={cn(
                  ' border px-3 py-1 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1C1917] focus-visible:ring-offset-1',
                  active ? 'border-[#1C1917] bg-[#1C1917] text-white' : 'border-[#E5E0DB] bg-white text-[#57534E] hover:border-[#A8A29E]',
                )}
              >
                {label}
                <span className={cn('ml-1.5 font-mono text-xs tabular-nums', active ? 'text-white/80' : 'text-[#78716C]')}>
                  {key === 'all' ? scoped.length : counts[key]}
                </span>
              </button>
            );
          })}
        </div>
        <ViewToggle value={view} onChange={setView} label="Certificate requests view" />
      </div>

      {error ? (
        <p role="alert" className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>
      ) : loading ? (
        <div role="status" aria-label="Loading certificate requests" className="space-y-2">
          {[0, 1, 2].map((i) => <div key={i} className="h-14 animate-pulse rounded-lg border border-[#E5E0DB] bg-[#FAFAF9]" />)}
        </div>
      ) : visible.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#E5E0DB] bg-white px-6 py-12 text-center">
          <FileSearch className="mx-auto h-8 w-8 text-[#A8A29E]" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-[#1C1917]">{filtered ? 'No requests match these filters' : 'No certificate requests yet'}</p>
          <p className="mt-1 text-sm text-[#78716C]">{filtered ? 'Try a different search or clear the filters.' : 'Requests appear here once a trainer submits a marked assessment.'}</p>
          {filtered && (
            <button type="button" onClick={clearFilters} className="mt-4 min-h-10 rounded-lg border border-[#D6D3D1] bg-white px-4 text-sm font-semibold text-[#1C1917] hover:bg-[#FAFAF9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1C1917]">
              Clear Filters
            </button>
          )}
        </div>
      ) : view === 'list' ? (
        <div className="overflow-x-auto rounded-lg border border-[#E5E0DB] bg-white">
          <table className="w-full min-w-[960px] text-sm">
            <thead>
              <tr className="border-b border-[#E5E0DB] bg-[#FAFAF9] text-left text-xs font-semibold text-[#57534E]">
                <th scope="col" className="px-4 py-2.5">Technician</th>
                <th scope="col" className="px-4 py-2.5">Course</th>
                <th scope="col" className="px-4 py-2.5">Trainer</th>
                <th scope="col" className="px-4 py-2.5"><abbr title={SCORES_TIP} className="no-underline">Scores</abbr></th>
                <th scope="col" className="px-4 py-2.5">Exam Date</th>
                <th scope="col" className="px-4 py-2.5">Status</th>
                <th scope="col" className="px-4 py-2.5">Certificate No</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((r) => (
                <tr
                  key={r.id}
                  tabIndex={0}
                  onClick={() => setOpenId(r.id)}
                  onKeyDown={(e) => onRowKey(e, r.id)}
                  aria-label={`Open request for ${r.technicianName}`}
                  className={cn('cursor-pointer border-b border-[#E5E0DB] last:border-b-0 hover:bg-[#FAFAF9]', FOCUS)}
                >
                  <td className="px-4 py-3">
                    <p className="font-semibold text-[#1C1917]">{r.technicianName}</p>
                    <p className="mt-0.5 font-mono text-xs text-[#57534E]">{r.technicianRegistrationNumber}</p>
                  </td>
                  <td className="px-4 py-3 text-[#44403C]">{r.courseTitle}</td>
                  <td className="px-4 py-3 text-[#57534E]">{r.trainerName}</td>
                  <td className="px-4 py-3 font-mono text-[13px] text-[#1C1917]" title={SCORES_TIP}>{scores(r)}</td>
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-[13px] text-[#57534E]">{formatDay(r.examDate)}</td>
                  <td className="px-4 py-3"><Status status={requestStatus(r)} /></td>
                  <td className="px-4 py-3 font-mono text-[13px] text-[#57534E]">{r.certificateNumber ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((r) => (
            <li key={r.id}>
              <button
                type="button"
                onClick={() => setOpenId(r.id)}
                className="flex h-full w-full flex-col rounded-lg border border-[#E5E0DB] bg-white p-4 text-left transition-colors hover:border-[#A8A29E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1C1917] focus-visible:ring-offset-2"
              >
                <span className="flex items-start justify-between gap-3">
                  <span className="min-w-0 truncate font-semibold text-[#1C1917]">{r.technicianName}</span>
                  <Status status={requestStatus(r)} />
                </span>
                <span className="mt-0.5 block truncate font-mono text-xs text-[#57534E]">{r.technicianRegistrationNumber} · {r.technicianCompany}</span>
                <span className="mt-3 block text-sm text-[#44403C]">{r.courseTitle}</span>
                <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#57534E]" title={SCORES_TIP}>
                  <span className="font-mono text-[13px] text-[#1C1917]">{scores(r)}</span>
                  <span className="font-mono">{formatDay(r.examDate)}</span>
                </span>
                <span className="mt-3 flex min-h-5 flex-wrap items-center gap-2">
                  {r.certificateNumber && <span className="font-mono text-xs text-[#44403C]">{r.certificateNumber}</span>}
                  {!r.examSubmissionId && <span className="rounded border border-[#E5E0DB] bg-[#FAFAF9] px-1.5 py-0.5 text-[11px] text-[#78716C]">Manual entry</span>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <Drawer
        open={Boolean(open)}
        onClose={() => setOpenId(null)}
        title={open?.technicianName ?? 'Certificate Request'}
        description={open ? <span className="inline-flex items-center gap-2"><Status status={requestStatus(open)} /><span className="font-mono text-[13px]">{open.technicianRegistrationNumber}</span></span> : undefined}
        footer={open ? <DrawerActions request={open} onReview={(id) => { setReviewId(id); setOpenId(null); }} onRevoke={(r) => { setOpenId(null); onRevoke(r); }} /> : undefined}
      >
        {open && <RequestDetail request={open} />}
      </Drawer>
      {reviewing && (
        <ReviewModal
          open
          onClose={() => setReviewId(null)}
          title={`Certificate For ${reviewing.technicianName}`}
          subtitle={reviewing.courseTitle}
          waitingReason={`Submitted ${formatDay(reviewing.submittedAt)} by ${reviewing.trainerName}; overall score ${reviewing.overallScore}% (theory ${reviewing.theoryScore}%, practical ${reviewing.practicalScore}%).`}
          details={[
            { label: 'Registration No', value: reviewing.technicianRegistrationNumber, mono: true },
            { label: 'Employer', value: reviewing.technicianCompany },
            { label: 'Course', value: reviewing.courseTitle },
            { label: 'Trainer', value: reviewing.trainerName },
            { label: 'Exam Date', value: formatDay(reviewing.examDate), mono: true },
            { label: 'Theory Score', value: `${reviewing.theoryScore}%`, mono: true },
            { label: 'Practical Score', value: `${reviewing.practicalScore}%`, mono: true },
            { label: 'Overall Score', value: `${reviewing.overallScore}%`, mono: true },
            { label: 'Source', value: reviewing.examSubmissionId ? 'Linked to a graded exam' : 'Manual entry' },
          ]}
          checks={[
            { id: 'scores', label: 'The scores meet the pass mark for this course.' },
            { id: 'identity', label: 'The registration number and employer match the technician.' },
            { id: 'source', label: reviewing.examSubmissionId ? 'The linked exam result matches the theory score.' : 'The manual entry is backed by the trainer’s records.' },
          ]}
          approveLabel="Approve For Issuance"
          onDecision={async (decision, reason) => {
            await onDecision(reviewing.id, decision, reason);
            setReviewId(null);
          }}
        />
      )}
    </div>
  );
}

function RequestDetail({ request: r }: { request: TrainerCertificateRequest }) {
  return (
    <div className="space-y-6">
      <DetailList
        items={[
          { label: 'Registration No', value: r.technicianRegistrationNumber, mono: true },
          { label: 'Employer', value: r.technicianCompany },
          { label: 'Course', value: r.courseTitle },
          { label: 'Trainer', value: r.trainerName },
          { label: 'Exam Date', value: formatDay(r.examDate), mono: true },
          { label: 'Submitted', value: formatDay(r.submittedAt), mono: true },
          { label: 'Theory Score', value: `${r.theoryScore}%`, mono: true },
          { label: 'Practical Score', value: `${r.practicalScore}%`, mono: true },
          { label: 'Overall Score', value: `${r.overallScore}%`, mono: true },
          { label: 'Certificate No', value: r.certificateNumber ?? '—', mono: true },
          ...(r.issuedAt ? [{ label: 'Issued', value: formatDay(r.issuedAt), mono: true }] : []),
          ...(r.expiresAt ? [{ label: 'Expires', value: formatDay(r.expiresAt), mono: true }] : []),
          ...(r.adminReviewer ? [{ label: 'Reviewed By', value: r.adminReviewer }] : []),
          ...(r.reviewedAt ? [{ label: 'Reviewed', value: formatDay(r.reviewedAt), mono: true }] : []),
        ]}
      />
      <div className="rounded-lg border border-[#E5E0DB] bg-[#FAFAF9] px-4 py-3 text-sm text-[#44403C]">
        <p className="font-semibold text-[#1C1917]">{r.examSubmissionId ? 'Linked to a graded exam' : 'Manual entry'}</p>
        <p className="mt-1 text-[#57534E]">
          {r.examSubmissionId
            ? 'The theory score comes from the learner’s graded exam in the Learning Hub.'
            : 'This request is not linked to an exam in the Learning Hub. The trainer entered the scores by hand, for example after an in-person practical.'}
        </p>
      </div>
      {r.notes && (
        <div>
          <p className="text-xs font-medium text-[#78716C]">Trainer Notes</p>
          <p className="mt-1 text-sm text-[#1C1917]">{r.notes}</p>
        </div>
      )}
      {r.revokedAt && (
        <div className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
          <p className="font-semibold">Revoked {formatDay(r.revokedAt)}{r.revokedBy ? ` by ${r.revokedBy}` : ''}</p>
          {r.revokedReason && <p className="mt-1">{r.revokedReason}</p>}
        </div>
      )}
    </div>
  );
}

function DrawerActions({ request: r, onReview, onRevoke }: {
  request: TrainerCertificateRequest;
  onReview: (id: string) => void;
  onRevoke: (request: TrainerCertificateRequest) => void;
}) {
  const canRevoke = r.status === 'issued' && Boolean(r.certificateNumber) && !r.revokedAt;
  if (r.status !== 'submitted-for-admin-approval' && !canRevoke) {
    return <p className="text-sm text-[#78716C]">No actions available for this request.</p>;
  }
  return (
    <div className="flex flex-wrap justify-end gap-2">
      {r.status === 'submitted-for-admin-approval' && (
        <button type="button" onClick={() => onReview(r.id)} className="min-h-11 bg-[#1C1917] px-4 text-sm font-semibold text-white hover:bg-[#292524] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1C1917] focus-visible:ring-offset-2">
          Start Review
        </button>
      )}
      {canRevoke && (
        <button type="button" onClick={() => onRevoke(r)} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-red-300 bg-white px-4 text-sm font-semibold text-red-700 hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700">
          <Award className="h-4 w-4" aria-hidden="true" />
          Revoke Certificate
        </button>
      )}
    </div>
  );
}
