'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Search, Award, ChevronRight, RefreshCcw } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { useMemberships, useTechnicians, updateMembership } from '@/lib/api';
import { ZIMBABWE_PROVINCES } from '@/constants/registry';
import { useToast } from '@/components/ui/Toast';
import { ReviewModal } from '@/components/admin/ReviewModal';
import { useConfirm } from '@/components/admin/useConfirm';
import { daysUntil, formatDay as formatDate } from '@/lib/format-date';
import type { Membership, MembershipStatus, Technician } from '@/types/index';
import { controlClass } from '@/components/ui/field-styles';
import { BADGE_SIZE } from '@/components/ui/compact';

const STATUS_BADGE: Record<MembershipStatus, string> = {
  active: 'bg-[#F1ECE4] text-[#5C4F3C] border-[#7A6A54]/30',
  expired: 'bg-[#F7F4EF] text-[#57534E] border-[#E5E0DB]',
  suspended: 'bg-amber-50 text-amber-800 border-amber-200',
  revoked: 'bg-red-50 text-red-800 border-red-200',
};

const EXPIRY_WARNING_DAYS = 60;

export default function MembershipsAdminPage() {
  const { user, isLoading: authLoading } = useAuth();
  const { success, error: toastError } = useToast();
  const [provinceFilter, setProvinceFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<MembershipStatus | ''>('');
  const [searchTerm, setSearchTerm] = useState('');
  const [expiryFilter, setExpiryFilter] = useState<'' | 'expiring-soon' | 'expired'>('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [reviewing, setReviewing] = useState<Membership | null>(null);
  const { confirm, dialog } = useConfirm();

  const { data: memberships } = useMemberships({
    province: provinceFilter || undefined,
    status: statusFilter || undefined,
    q: searchTerm || undefined,
  });
  const { data: technicians } = useTechnicians();

  const technicianById = useMemo(() => {
    const map = new Map<string, Technician>();
    for (const t of technicians ?? []) map.set(t.id, t);
    return map;
  }, [technicians]);

  const filtered = useMemo(() => {
    let rows = memberships ?? [];
    if (expiryFilter === 'expiring-soon') {
      rows = rows.filter((m) => m.status === 'active' && daysUntil(m.expiryDate) <= EXPIRY_WARNING_DAYS);
    } else if (expiryFilter === 'expired') {
      rows = rows.filter((m) => new Date(m.expiryDate).getTime() < Date.now());
    }
    return rows;
  }, [memberships, expiryFilter]);

  const expiringSoon = filtered.filter(
    (m) => m.status === 'active' && daysUntil(m.expiryDate) >= 0 && daysUntil(m.expiryDate) <= EXPIRY_WARNING_DAYS,
  );
  const nameOf = (technicianId: string) => technicianById.get(technicianId)?.name ?? 'this member';
  const renewedUntil = `31 December ${new Date().getFullYear() + 1}`;

  const resetFilters = () => {
    setProvinceFilter('');
    setStatusFilter('');
    setSearchTerm('');
    setExpiryFilter('');
  };

  const decide = async (m: Membership, decision: 'approve' | 'reject', reason: string) => {
    const name = nameOf(m.technicianId);
    if (decision === 'approve') {
      await updateMembership(m.id, { renew: true, reason });
      success(`${name}'s membership was renewed.`);
    } else {
      await updateMembership(m.id, { status: 'suspended', reason });
      success(`${name}'s membership was suspended.`);
    }
    setReviewing(null);
  };

  const handleRenewExpiring = async () => {
    const targets = expiringSoon;
    if (!(await confirm({
      title: `Renew ${targets.length} expiring membership${targets.length === 1 ? '' : 's'}?`,
      description: `${targets.map((m) => nameOf(m.technicianId)).join(', ')}. Each will run until ${renewedUntil}.`,
      confirmLabel: 'Renew All',
    }))) return;
    setBusyId('bulk');
    let renewed = 0;
    try {
      for (const m of targets) {
        await updateMembership(m.id, { renew: true });
        renewed += 1;
      }
      success(`${renewed} membership${renewed === 1 ? '' : 's'} renewed.`);
    } catch (err) {
      toastError(`${renewed} of ${targets.length} renewed. ${err instanceof Error ? err.message : 'The rest failed.'}`);
    } finally {
      setBusyId(null);
    }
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="mt-2 text-2xl font-bold text-[#1C1917]">Memberships</h1>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-[#57534E]">
          HEVACRAZ membership is distinct from technician registration — a technician can be
          registered without an active membership. Memberships run on a calendar year.
        </p>
      </div>

      <div className="rounded-lg border border-[#E5E0DB] bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A8A29E]" />
            <input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search name or number"
              aria-label="Search by member name or membership number"
              className={controlClass('input', { className: 'pl-9 pr-3' })}
            />
          </div>
          <select aria-label="Filter by province" value={provinceFilter} onChange={(e) => setProvinceFilter(e.target.value)} className={controlClass('select')}>
            <option value="">All provinces</option>
            {ZIMBABWE_PROVINCES.map((p) => <option key={p.id} value={p.name}>{p.name}</option>)}
          </select>
          <select aria-label="Filter by status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as MembershipStatus | '')} className={controlClass('select')}>
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="expired">Expired</option>
            <option value="suspended">Suspended</option>
            <option value="revoked">Revoked</option>
          </select>
          <select aria-label="Filter by expiry" value={expiryFilter} onChange={(e) => setExpiryFilter(e.target.value as typeof expiryFilter)} className={controlClass('select')}>
            <option value="">Any expiry</option>
            <option value="expiring-soon">Expiring within 60 days</option>
            <option value="expired">Already expired</option>
          </select>
          {expiringSoon.length > 0 && (
            <button
              type="button"
              onClick={() => void handleRenewExpiring()}
              disabled={busyId !== null}
              className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
            >
              Renew {expiringSoon.length} Expiring Within {EXPIRY_WARNING_DAYS} Days
            </button>
          )}
          {(provinceFilter || statusFilter || searchTerm || expiryFilter) && (
            <button onClick={resetFilters} className="rounded-lg border border-[#E5E0DB] px-3 py-2 text-xs font-semibold text-[#57534E] hover:bg-[#F7F4EF]">
              Clear Filters
            </button>
          )}
        </div>
      </div>

      <div className="rounded-lg border border-[#E5E0DB] bg-white shadow-sm">
        {!memberships ? (
          <p className="p-8 text-center text-sm text-[#78716C]">Loading…</p>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center">
            <Award className="mx-auto mb-2 h-8 w-8 text-[#E7E5E4]" />
            <p className="text-sm text-[#78716C]">No memberships match your filters.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#E5E0DB] bg-[#F7F4EF] text-left text-xs font-semibold text-[#78716C]">
                  <th className="px-5 py-3">Member</th>
                  <th className="px-5 py-3">Membership #</th>
                  <th className="px-5 py-3">Province</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Expiry</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E0DB]">
                {filtered.map((m) => {
                  const technician = technicianById.get(m.technicianId);
                  return (
                    <tr key={m.id} className="hover:bg-[#F7F4EF]">
                      <td className="px-5 py-3">
                        <Link href={`/technician-registry/${m.technicianId}`} className="font-medium text-[#B45309] hover:underline">
                          {technician?.name ?? 'Unknown Technician'}
                        </Link>
                      </td>
                      <td className="px-5 py-3 font-mono text-xs text-[#57534E]">{m.membershipNumber}</td>
                      <td className="px-5 py-3 text-[#78716C]">{m.province}</td>
                      <td className="px-5 py-3">
                        <span className={`${BADGE_SIZE} capitalize ${STATUS_BADGE[m.status]}`}>
                          {m.status}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-[#57534E]">
                        {formatDate(m.expiryDate)}
                        {m.status === 'active' && daysUntil(m.expiryDate) <= EXPIRY_WARNING_DAYS && (
                          <span className={`${BADGE_SIZE} mt-1 block border-amber-300 bg-amber-50 text-amber-900`}>
                            {daysUntil(m.expiryDate) < 0 ? 'Past expiry' : `Expires in ${daysUntil(m.expiryDate)} days`}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => setReviewing(m)}
                            disabled={busyId === m.id}
                            className="inline-flex items-center gap-1 border border-[#1C1917] bg-[#1C1917] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#292524] disabled:opacity-50"
                          >
                            <RefreshCcw className="h-3 w-3" /> Review
                          </button>
                          {technician && (
                            <Link href={`/technician-registry/${technician.id}`} className="inline-flex items-center gap-1 text-xs font-semibold text-[#57534E] hover:text-[#1C1917]">
                              Profile <ChevronRight className="h-3 w-3" />
                            </Link>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {reviewing && (
        <ReviewModal
          open
          onClose={() => setReviewing(null)}
          title={`Membership For ${nameOf(reviewing.technicianId)}`}
          subtitle={reviewing.membershipNumber}
          waitingReason={daysUntil(reviewing.expiryDate) < 0 ? `Membership expired ${formatDate(reviewing.expiryDate)} and is ${reviewing.status}.` : `Membership is ${reviewing.status} and expires ${formatDate(reviewing.expiryDate)}.`}
          details={[
            { label: 'Member', value: nameOf(reviewing.technicianId) },
            { label: 'Membership No', value: reviewing.membershipNumber, mono: true },
            { label: 'Type', value: reviewing.membershipType },
            { label: 'Province', value: reviewing.province },
            { label: 'Status', value: reviewing.status },
            { label: 'Started', value: formatDate(reviewing.startDate), mono: true },
            { label: 'Expires', value: formatDate(reviewing.expiryDate), mono: true },
          ]}
          checks={[{ id: 'standing', label: 'The member is in good standing with HEVACRAZ.' }]}
          approveLabel="Renew Membership"
          rejectLabel="Suspend Membership"
          rejectHint="Recorded in the audit trail."
          onDecision={(decision, reason) => decide(reviewing, decision, reason)}
        />
      )}
      {dialog}
    </div>
  );
}
