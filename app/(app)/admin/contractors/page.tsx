'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useContractorApplications, useInvites, resendInvite, revokeInvite } from '@/lib/api';
import { useConfirm } from '@/components/admin/useConfirm';
import { useToast } from '@/components/ui/Toast';
import { formatDay } from '@/lib/format-date';
import type { ContractorApplication } from '@/types/index';
import { useAuth } from '@/lib/auth';
import { HardHat, Mail, Phone, Search, UserPlus } from 'lucide-react';
import { controlClass } from '@/components/ui/field-styles';

const STATUS_BADGE: Record<string, string> = {
  invited: 'bg-[#F5F5F4] text-[#44403C] border-[#E5E0DB]',
  submitted: 'bg-amber-50 text-amber-800 border-amber-200',
  'under-review': 'bg-[#F5F5F4] text-[#44403C] border-[#E5E0DB]',
  approved: 'bg-[#EEF3EE] text-[#2F4A2F] border-[#5A7D5A]/30',
  rejected: 'bg-red-50 text-red-800 border-red-200',
};

export default function ContractorDirectoryPage() {
  const { user, isLoading: authLoading } = useAuth();
  const { data: contractors, error, isLoading } = useContractorApplications();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const { data: inviteData, mutate: reloadInvites } = useInvites();
  const { confirm, dialog } = useConfirm();
  const { success, warning, error: toastError } = useToast();

  const pendingInviteFor = (email: string) =>
    inviteData?.data.find((i) => i.role === 'contractor' && i.status === 'pending' && i.email.toLowerCase() === email.toLowerCase());

  const handleResend = async (inviteId: string, email: string) => {
    try {
      const result = await resendInvite(inviteId);
      if (result.emailSent) success(`Invite emailed to ${email} again.`);
      else warning('The email was not delivered. Copy the link from Invites to share it manually.');
    } catch (err) {
      toastError(err instanceof Error ? err.message : 'Could not resend the invite.');
    }
  };

  const handleRevoke = async (inviteId: string, email: string) => {
    if (!(await confirm({
      title: `Revoke the invite to ${email}?`,
      description: `The link already sent to ${email} will stop working.`,
      confirmLabel: 'Revoke Invite',
      variant: 'danger',
    }))) return;
    try {
      await revokeInvite(inviteId);
      await reloadInvites();
      success(`Invite to ${email} revoked.`);
    } catch (err) {
      toastError(err instanceof Error ? err.message : 'Could not revoke the invite.');
    }
  };

  const filtered = useMemo(() => {
    const data = contractors ?? [];
    const term = searchTerm.trim().toLowerCase();
    return data.filter((c) => {
      const matchesSearch = !term ||
        [c.companyName, c.contactName, c.email, c.tradeSpecialization, c.region]
          .filter(Boolean).join(' ').toLowerCase().includes(term);
      const matchesStatus = !filterStatus || c.status === filterStatus;
      return matchesSearch && matchesStatus;
    });
  }, [contractors, searchTerm, filterStatus]);

  if (authLoading || isLoading) {
    return <div className="p-8 text-sm text-[#78716C]">Loading…</div>;
  }

  if (!user || user.role !== 'org_admin') {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        Access restricted to org admins only.
      </div>
    );
  }

  if (error) {
    return <div className="p-8 text-sm text-red-600">Failed to load. {(error as Error).message}</div>;
  }

  return (
    <div className="space-y-6">
      {dialog}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#1C1917]">Contractor Directory</h1>
          <p className="mt-1 text-[#78716C]">Invited contractors and their onboarding status.</p>
        </div>
        <Link
          href="/admin/contractors/add"
          className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-700"
        >
          <UserPlus className="h-4 w-4" />
          Invite Contractor
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <SummaryCard label="Total Invited" value={(contractors ?? []).length} />
        <SummaryCard label="Submitted" value={(contractors ?? []).filter((c) => c.status === 'submitted').length} />
        <SummaryCard label="Approved" value={(contractors ?? []).filter((c) => c.status === 'approved').length} />
        <SummaryCard label="Awaiting Onboarding" value={(contractors ?? []).filter((c) => c.status === 'invited').length} />
      </div>

      <div className="rounded-lg border border-[#E5E0DB] bg-white p-6 shadow-sm">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-[#1C1917] mb-1.5">Search</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A8A29E]" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by company, contact, email, trade..."
                className={controlClass('input', { className: 'pl-10 pr-4' })}
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-[#1C1917] mb-1.5">Status</label>
            <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className={controlClass('select')}>
              <option value="">All statuses</option>
              <option value="invited">Invited</option>
              <option value="submitted">Submitted</option>
              <option value="under-review">Under review</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-[#E5E0DB] bg-white shadow-sm">
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <HardHat className="mx-auto mb-4 h-10 w-10 text-[#A8A29E]" />
            <h3 className="mb-1 text-lg font-semibold text-[#1C1917]">No Contractors Found</h3>
            <p className="text-[#78716C]">Invite a contractor to get started, or adjust your filters.</p>
          </div>
        ) : (
          <div className="divide-y divide-[#E5E0DB]">
            {filtered.map((c) => (
              <div key={c.id} className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-3">
                      <h3 className="font-semibold text-[#1C1917]">{c.companyName || c.email}</h3>
                      <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${STATUS_BADGE[c.status]}`}>
                        {c.status}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#78716C]">
                      <span className="inline-flex items-center gap-1"><Mail className="h-3 w-3" /> {c.email}</span>
                      {c.phone && <span className="inline-flex items-center gap-1"><Phone className="h-3 w-3" /> {c.phone}</span>}
                      <span>{c.region}</span>
                      {c.tradeSpecialization && <span>{c.tradeSpecialization}</span>}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {pendingInviteFor(c.email) && (
                      <>
                        <button type="button" onClick={() => void handleResend(pendingInviteFor(c.email)!.id, c.email)} className={ROW_BUTTON}>Resend Invite</button>
                        <button type="button" onClick={() => void handleRevoke(pendingInviteFor(c.email)!.id, c.email)} className={ROW_BUTTON}>Revoke Invite</button>
                      </>
                    )}
                    <button type="button" onClick={() => setOpenId(openId === c.id ? null : c.id)} aria-expanded={openId === c.id} className={ROW_BUTTON}>
                      {openId === c.id ? 'Hide Details' : 'View Details'}
                    </button>
                  </div>
                </div>
                {openId === c.id && <ContractorDetails contractor={c} />}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

const ROW_BUTTON = 'rounded-lg border border-[#D6D3D1] px-3 py-1.5 text-xs font-semibold text-[#1C1917] hover:bg-[#FAFAF9]';

function ContractorDetails({ contractor: c }: { contractor: ContractorApplication }) {
  const fields: Array<[string, string | undefined]> = [
    ['Contact Name', c.contactName],
    ['Trade', c.tradeSpecialization],
    ['Years in Operation', c.yearsInOperation],
    ['Team Size', c.teamSize],
    ['Safety Certification', c.hasSafetyCertification],
    ['Services', c.servicesOffered?.join(', ')],
    ['Biggest Challenge', c.biggestChallenge],
    ['Invited By', c.invitedBy],
    ['Invited', formatDay(c.createdAt)],
    ['Submitted', formatDay(c.submittedAt)],
    ['Review Note', c.reviewNote],
  ];
  return (
    <dl className="mt-4 grid gap-3 rounded-lg border border-[#E5E0DB] bg-[#FAFAF9] p-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
      {fields.map(([label, value]) => (
        <div key={label}>
          <dt className="text-xs font-semibold text-[#78716C]">{label}</dt>
          <dd className="mt-0.5 text-[#1C1917]">{value || '—'}</dd>
        </div>
      ))}
    </dl>
  );
}

function SummaryCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-[#E5E0DB] bg-white p-4 shadow-sm">
      <p className="text-xs font-semibold text-[#78716C]">{label}</p>
      <p className="mt-1 text-2xl font-bold text-[#1C1917]">{value}</p>
    </div>
  );
}
