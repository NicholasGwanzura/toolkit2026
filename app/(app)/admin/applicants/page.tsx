'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Users,
  Clock,
  CheckCircle2,
  XCircle,
  Wrench,
  Award,
  Search,
  ChevronRight,
  MapPin,
} from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { useTechnicianApplications, useTechnicians, useMemberships } from '@/lib/api';
import { ZIMBABWE_PROVINCES } from '@/constants/registry';
import { daysSince, formatDay as formatDate } from '@/lib/format-date';
import { applicationStatusLabel } from '@/lib/application-status-text';
import type { ApplicationStatus, TechnicianApplication } from '@/types/index';
import { controlClass } from '@/components/ui/field-styles';

const STATUS_BADGE: Record<ApplicationStatus, string> = {
  submitted: 'bg-[#F5F5F4] text-[#44403C] border-[#E5E0DB]',
  'under-review': 'bg-[#F5F5F4] text-[#44403C] border-[#E5E0DB]',
  'pending-nou': 'bg-amber-50 text-amber-800 border-amber-200',
  approved: 'bg-[#EEF3EE] text-[#2F4A2F] border-[#5A7D5A]/30',
  rejected: 'bg-[#F5F5F4] text-[#57534E] border-[#E5E0DB]',
};

const PAGE_SIZE = 15;

function SortHeader({ label, active, dir, onSort }: { label: string; active: boolean; dir: 'asc' | 'desc'; onSort: () => void }) {
  return (
    <th scope="col" className="px-5 py-3" aria-sort={active ? (dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
      <button type="button" onClick={onSort} className="font-semibold hover:text-[#1C1917]">
        {label}{active ? (dir === 'asc' ? ' ▲' : ' ▼') : ''}
      </button>
    </th>
  );
}

function StatusBadge({ status }: { status: ApplicationStatus }) {
  return (
    <span className={`inline-flex items-center  border px-2.5 py-0.5 text-xs font-medium ${STATUS_BADGE[status]}`}>
      {applicationStatusLabel(status)}
    </span>
  );
}

function KpiCard({ label, value, icon: Icon, accent }: { label: string; value: number; icon: typeof Users; accent: string }) {
  return (
    <div className="rounded-lg border border-[#E5E0DB] bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-[#78716C]">{label}</p>
          <p className="mt-2 text-3xl font-semibold text-[#1C1917]">{value}</p>
        </div>
        <div className={`rounded-lg p-2.5 ${accent}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}

type SortKey = 'submittedAt' | 'name' | 'province';

export default function ApplicantsAdminPage() {
  const { user, isLoading: authLoading } = useAuth();
  const { data: applications } = useTechnicianApplications();
  const { data: technicians } = useTechnicians();
  const { data: activeMemberships } = useMemberships({ status: 'active' });

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<ApplicationStatus | ''>('');
  const [provinceFilter, setProvinceFilter] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('submittedAt');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);

  const apps = useMemo(() => applications ?? [], [applications]);

  const stats = useMemo(() => {
    const pending = apps.filter((a) => a.status === 'submitted' || a.status === 'under-review').length;
    const approved = apps.filter((a) => a.status === 'approved').length;
    const rejected = apps.filter((a) => a.status === 'rejected').length;
    return {
      total: apps.length,
      pending,
      approved,
      rejected,
      totalTechnicians: technicians?.length ?? 0,
      activeMemberships: activeMemberships?.length ?? 0,
    };
  }, [apps, technicians, activeMemberships]);

  const provinceStats = useMemo(() => {
    const byProvince = new Map<string, { total: number; pending: number }>();
    for (const app of apps) {
      const entry = byProvince.get(app.province) ?? { total: 0, pending: 0 };
      entry.total += 1;
      if (app.status === 'submitted' || app.status === 'under-review') entry.pending += 1;
      byProvince.set(app.province, entry);
    }
    return [...byProvince.entries()]
      .map(([province, counts]) => ({ province, ...counts }))
      .sort((a, b) => b.total - a.total);
  }, [apps]);

  const filteredSorted = useMemo(() => {
    let result = [...apps];

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter((a) =>
        a.name.toLowerCase().includes(term) ||
        a.email.toLowerCase().includes(term) ||
        a.registrationNumber.toLowerCase().includes(term) ||
        a.contactNumber.toLowerCase().includes(term)
      );
    }
    if (statusFilter) result = result.filter((a) => a.status === statusFilter);
    if (provinceFilter) result = result.filter((a) => a.province === provinceFilter);

    result.sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'submittedAt') cmp = new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime();
      else if (sortKey === 'name') cmp = a.name.localeCompare(b.name);
      else cmp = a.province.localeCompare(b.province);
      return sortDir === 'asc' ? cmp : -cmp;
    });

    return result;
  }, [apps, searchTerm, statusFilter, provinceFilter, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filteredSorted.length / PAGE_SIZE));
  const pageItems = filteredSorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const resetFilters = () => {
    setSearchTerm('');
    setStatusFilter('');
    setProvinceFilter('');
    setPage(1);
  };

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortKey(key);
      setSortDir('desc');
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
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-[#1C1917]">Technician Applicants</h1>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-[#57534E]">
          Every technician application. Other roles are reviewed in{' '}
          <Link href="/admin/applications" className="font-medium text-[#1C1917] underline underline-offset-2">Registration Applications</Link>.
        </p>
      </div>

      {/* Applicants table */}
      <div className="rounded-lg border border-[#E5E0DB] bg-white">
        <div className="flex flex-col gap-3 border-b border-[#E5E0DB] p-5 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-sm font-semibold text-[#1C1917]">All Applicants</h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A8A29E]" />
              <input
                value={searchTerm}
                onChange={(e) => { setSearchTerm(e.target.value); setPage(1); }}
                aria-label="Search applicants"
                placeholder="Search name, email, phone, reg. number"
                className={controlClass('input', { className: 'pl-9 pr-3' })}
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value as ApplicationStatus | ''); setPage(1); }}
              aria-label="Filter by status"
              className={controlClass('select')}
            >
              <option value="">All statuses</option>
              <option value="submitted">Submitted</option>
              <option value="under-review">Under review</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
            <select
              value={provinceFilter}
              onChange={(e) => { setProvinceFilter(e.target.value); setPage(1); }}
              aria-label="Filter by province"
              className={controlClass('select')}
            >
              <option value="">All provinces</option>
              {ZIMBABWE_PROVINCES.map((p) => (
                <option key={p.id} value={p.name}>{p.name}</option>
              ))}
            </select>
            {(searchTerm || statusFilter || provinceFilter) && (
              <button onClick={resetFilters} className="rounded-lg border border-[#E5E0DB] px-3 py-2 text-xs font-semibold text-[#57534E] hover:bg-[#FAFAF9]">
                Clear Filters
              </button>
            )}
          </div>
        </div>

        {!applications ? (
          <p className="p-8 text-center text-sm text-[#78716C]">Loading…</p>
        ) : pageItems.length === 0 ? (
          <p className="p-8 text-center text-sm text-[#78716C]">No applicants match your filters.</p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#E5E0DB] bg-[#FAFAF9] text-left text-xs font-semibold text-[#78716C]">
                    <SortHeader label="Name" active={sortKey === 'name'} dir={sortDir} onSort={() => toggleSort('name')} />
                    <th className="px-5 py-3">Type</th>
                    <SortHeader label="Province" active={sortKey === 'province'} dir={sortDir} onSort={() => toggleSort('province')} />
                    <SortHeader label="Submitted" active={sortKey === 'submittedAt'} dir={sortDir} onSort={() => toggleSort('submittedAt')} />
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Reg. Number</th>
                    <th className="px-5 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E0DB]">
                  {pageItems.map((app: TechnicianApplication) => (
                    <tr key={app.id} className="hover:bg-[#FAFAF9]">
                      <td className="px-5 py-3 font-medium text-[#1C1917]">{app.name}</td>
                      <td className="px-5 py-3 text-[#78716C]">Technician</td>
                      <td className="px-5 py-3 text-[#78716C]">{app.province}</td>
                      <td className="px-5 py-3 text-[#57534E]">
                        {formatDate(app.submittedAt)}
                        {(app.status === 'submitted' || app.status === 'under-review') && (
                          <span className="block text-xs text-[#78716C]">waiting {daysSince(app.submittedAt)} d</span>
                        )}
                      </td>
                      <td className="px-5 py-3"><StatusBadge status={app.status} /></td>
                      <td className="px-5 py-3 font-mono text-xs text-[#78716C]">{app.registrationNumber}</td>
                      <td className="px-5 py-3 text-right">
                        <Link href={`/admin/applicants/${app.id}`} className="inline-flex items-center gap-1 text-xs font-semibold text-[#B45309] hover:underline">
                          Review <ChevronRight className="h-3 w-3" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between border-t border-[#E5E0DB] px-5 py-3 text-xs text-[#78716C]">
              <span>Page {page} of {totalPages} · {filteredSorted.length} total</span>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="rounded-lg border border-[#E5E0DB] px-3 py-1.5 font-semibold disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="rounded-lg border border-[#E5E0DB] px-3 py-1.5 font-semibold disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
        <KpiCard label="Total Applicants" value={stats.total} icon={Users} accent="bg-[#F5F5F4] text-[#44403C]" />
        <KpiCard label="Pending" value={stats.pending} icon={Clock} accent="bg-[#F5F5F4] text-[#B45309]" />
        <KpiCard label="Approved" value={stats.approved} icon={CheckCircle2} accent="bg-[#EEF3EE] text-[#2F4A2F]" />
        <KpiCard label="Rejected" value={stats.rejected} icon={XCircle} accent="bg-[#F5F5F4] text-[#57534E]" />
        <KpiCard label="Total Technicians" value={stats.totalTechnicians} icon={Wrench} accent="bg-[#F5F5F4] text-[#44403C]" />
        <KpiCard label="Active Memberships" value={stats.activeMemberships} icon={Award} accent="bg-[#F5F5F4] text-[#44403C]" />
      </div>

      {/* Province stats */}
      <div className="rounded-lg border border-[#E5E0DB] bg-white p-5">
        <h2 className="mb-4 text-sm font-semibold text-[#1C1917]">Applications by Province</h2>
        {provinceStats.length === 0 ? (
          <p className="text-sm text-[#78716C]">No data yet.</p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {provinceStats.map((p) => (
              <button
                key={p.province}
                onClick={() => { setProvinceFilter(p.province); setPage(1); }}
                className={`rounded-lg border p-3 text-left transition-colors ${provinceFilter === p.province ? 'border-[#E5E0DB] bg-[#F5F5F4]' : 'border-[#E5E0DB] hover:border-[#D6D3D1]'}`}
              >
                <p className="flex items-center gap-1 text-xs font-semibold text-[#57534E]"><MapPin className="h-3 w-3" />{p.province}</p>
                <p className="mt-1 text-xl font-bold text-[#1C1917]">{p.total}</p>
                {p.pending > 0 && <p className="text-xs text-[#B45309]">{p.pending} pending</p>}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
