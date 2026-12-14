'use client';

import { SHOW_TECHNICIAN_SKILLS, technicianSkillsLabel } from '@/lib/technician-skills';
import { useState, useMemo } from 'react';
import { Search, CheckCircle, XCircle, Clock, UserPlus, Download } from 'lucide-react';
import Link from 'next/link';
import { downloadCsv } from '@/lib/csv';
import { useConfirm } from '@/components/admin/useConfirm';
import { formatDay } from '@/lib/format-date';
import { Technician } from '@/types/index';
import { ZIMBABWE_PROVINCES, TECHNICIAN_SPECIALIZATIONS } from '@/constants/registry';
import { useClientSession } from '@/lib/useClientSession';
import { useTechnicianPage, fetchAllTechnicians, updateTechnician, deleteTechnician, useMemberships, createMembership } from '@/lib/api';
import { useRouter } from 'next/navigation';
import { useToast } from '@/components/ui/Toast';
import { Pager } from '@/components/ui/Pager';

const PAGE_SIZE = 25;
const ROW_ACTION = 'whitespace-nowrap border bg-white px-2.5 py-1.5 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50';

export default function ManageTechniciansPage() {
  const router = useRouter();
  const { success, error: toastError } = useToast();
  const session = useClientSession();
  const canReview = session?.role === 'org_admin';
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProvince, setSelectedProvince] = useState('');
  const [selectedSpecialization, setSelectedSpecialization] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [selectedMembershipStatus, setSelectedMembershipStatus] = useState('');
  const { confirm, dialog } = useConfirm();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [mutationError, setMutationError] = useState<string | null>(null);

  const filters = useMemo(() => ({
    search: searchTerm.trim(),
    province: selectedProvince,
    specialization: selectedSpecialization,
    status: selectedStatus,
    membershipStatus: selectedMembershipStatus,
  }), [searchTerm, selectedProvince, selectedSpecialization, selectedStatus, selectedMembershipStatus]);

  // Any filter change goes back to the first page.
  const [page, setPage] = useState(1);
  const filterKey = JSON.stringify(filters);
  const [lastFilterKey, setLastFilterKey] = useState(filterKey);
  if (filterKey !== lastFilterKey) {
    setLastFilterKey(filterKey);
    setPage(1);
  }

  const { data: techniciansPage, error: techniciansError, isLoading: techniciansLoading } = useTechnicianPage(filters, page, PAGE_SIZE);
  const { data: membershipsData } = useMemberships();
  const filteredTechnicians = useMemo(() => techniciansPage?.items ?? [], [techniciansPage]);
  const provinceStats = useMemo(() => techniciansPage?.provinceCounts ?? [], [techniciansPage]);

  const membershipByTechnicianId = useMemo(() => {
    const map = new Map<string, NonNullable<typeof membershipsData>[number]>();
    for (const m of membershipsData ?? []) {
      // Prefer the active membership if a technician has more than one record (e.g. renewed).
      const existing = map.get(m.technicianId);
      if (!existing || (m.status === 'active' && existing.status !== 'active')) map.set(m.technicianId, m);
    }
    return map;
  }, [membershipsData]);

  const getStatusBadge = (status: string) => {
    const styles = {
      active: 'bg-[#EEF3EE] text-[#2F4A2F]',
      inactive: 'bg-[#F5F5F4] text-[#1C1917]',
      suspended: 'bg-red-100 text-red-800',
      pending: 'bg-[#FEF3C7] text-[#92400E]'
    };

    const labels = {
      active: 'Active',
      inactive: 'Inactive',
      suspended: 'Suspended',
      pending: 'Pending'
    };

    const icons = {
      active: CheckCircle,
      inactive: XCircle,
      suspended: XCircle,
      pending: Clock
    };

    const Icon = icons[status as keyof typeof icons];

    return (
      <span className={`flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full ${styles[status as keyof typeof styles]}`}>
        <Icon className="h-3 w-3" />
        {labels[status as keyof typeof labels]}
      </span>
    );
  };

  const run = async (id: string, action: () => Promise<unknown>, done: string) => {
    setMutationError(null);
    setBusyId(id);
    try {
      await action();
      success(done);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'The change could not be saved.';
      setMutationError(message);
      toastError(message);
    } finally {
      setBusyId(null);
    }
  };

  const handleGrantMembership = async ({ id, name, status }: Technician) => {
    if (!(await confirm({
      title: `Grant ${name} a membership?`,
      description: `This creates an active HEVACRAZ membership for ${name}, valid through 31 December ${new Date().getFullYear()}, and emails them if they have an address on file.${
        status === 'active' ? '' : ` Their registry status will also change from ${status} to active.`}`,
      confirmLabel: 'Grant Membership',
      variant: status === 'suspended' ? 'warning' : 'default',
    }))) return;
    await run(id, () => createMembership({ technicianId: id, activateTechnician: true }), `Membership granted to ${name}.`);
  };

  const handleReactivate = async ({ id, name }: Technician) => {
    if (!(await confirm({
      title: `Reactivate ${name}?`,
      description: `${name} will verify as active on the public registry again.`,
      confirmLabel: 'Reactivate',
    }))) return;
    await run(id, () => updateTechnician(id, { status: 'active' }), `${name} reactivated.`);
  };

  const handleSuspend = async ({ id, name, registrationNumber }: Technician) => {
    if (!(await confirm({
      title: `Suspend ${name}?`,
      description: `${name} (${registrationNumber}) will be marked suspended and no longer verify as active on the public registry. You can reactivate them at any time.`,
      confirmLabel: 'Suspend',
      variant: 'danger',
    }))) return;
    await run(id, () => updateTechnician(id, { status: 'suspended' }), `${name} suspended.`);
  };

  const handleDelete = async ({ id, name, registrationNumber }: Technician) => {
    if (!(await confirm({
      title: `Delete ${name}?`,
      description: `This permanently removes ${name} (${registrationNumber}) from the registry. It cannot be undone.`,
      confirmLabel: 'Delete',
      variant: 'danger',
    }))) return;
    await run(id, () => deleteTechnician(id), `${name}'s record was deleted.`);
  };

  const exportCSV = async () => {
    let all: Technician[];
    try {
      all = await fetchAllTechnicians(filters);
    } catch (err) {
      toastError(err instanceof Error ? err.message : 'Export failed');
      return;
    }
    const headers = ['Name', 'Registration Number', 'National ID', 'RAC Sub-sector', ...(SHOW_TECHNICIAN_SKILLS ? ['Technician Skills'] : []), 'Province', 'District', 'Status', 'Employment Status', 'Employer', 'Contact', 'Email', 'Expiry Date'];
    const rows = all.map(t => [
      t.name, t.registrationNumber, t.nationalId, t.specialization, ...(SHOW_TECHNICIAN_SKILLS ? [technicianSkillsLabel(t.technicianSkills)] : []),
      t.province, t.district, t.status, t.employmentStatus,
      t.employer ?? '', t.contactNumber, t.email ?? '', t.expiryDate,
    ]);
    downloadCsv(`technician-registry-${new Date().toISOString().split('T')[0]}.csv`, [headers, ...rows]);
    success(`Exported ${all.length} technician records`);
  };

  if (techniciansLoading) {
    return <div className="p-8 text-sm text-[#78716C]">Loading…</div>;
  }

  if (techniciansError) {
    return <div className="p-8 text-sm text-red-600">Failed to load. {techniciansError.message}</div>;
  }

  return (
    <div className="space-y-6">
      {dialog}

      {mutationError && (
        <div className="p-3 text-sm text-red-700 bg-red-50 border border-red-200">{mutationError}</div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#1C1917]">Program Administration</h1>
          <p className="text-[#78716C] mt-1">Grant memberships, suspend or remove records, and export the national registry. Certificate requests are handled under Certifications.</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => router.push('/technician-registry/add')}
            className="px-4 py-2 bg-white text-[#44403C] border border-[#E5E0DB] hover:bg-[#FAFAF9] transition-colors flex items-center gap-2 font-semibold"
          >
            <UserPlus className="h-4 w-4" />
            Direct Entry
          </button>
          <button
            onClick={exportCSV}
            className="px-4 py-2 bg-[#B45309] text-white hover:bg-[#92400E] transition-colors flex items-center gap-2 font-semibold shadow-sm "
          >
            <Download className="h-4 w-4" />
            Export Registry
          </button>
        </div>
      </div>

      <p className="text-sm">
        <Link href="/certifications" className="font-semibold text-[#B45309] hover:underline">Go to Certificate Requests</Link>
      </p>

          {/* Province summary */}
          {provinceStats.length > 0 && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {provinceStats.map((p) => (
                <button
                  key={p.province}
                  onClick={() => setSelectedProvince(selectedProvince === p.province ? '' : p.province)}
                  className={`p-3 text-left border transition-colors ${selectedProvince === p.province ? 'border-[#5A7D5A] bg-[#5A7D5A]/5' : 'border-[#E5E0DB] bg-white hover:border-[#D6D3D1]'}`}
                >
                  <p className="text-xs font-semibold text-[#78716C]">{p.province}</p>
                  <p className="mt-1 text-xl font-bold text-[#1C1917]">{p.total}</p>
                </button>
              ))}
            </div>
          )}

          {/* Search and Filters */}
          <div className="bg-white border border-[#E5E0DB] shadow-sm p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="lg:col-span-2">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-[#A8A29E]" />
                  <input
                    type="text"
                    placeholder="Search name, email, phone, reg./membership number..."
                    aria-label="Search technicians by name, email, phone, registration or membership number"
                    className="w-full pl-10 pr-4 py-2.5 border border-[#E5E0DB] focus:ring-2 focus:ring-[#5A7D5A] focus:border-transparent outline-none transition-all"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
              </div>

              <select
                aria-label="Filter by province"
                className="rounded-lg w-full px-3 py-2.5 border border-[#E5E0DB] focus:ring-2 focus:ring-[#5A7D5A] focus:border-transparent outline-none transition-all"
                value={selectedProvince}
                onChange={(e) => setSelectedProvince(e.target.value)}
              >
                <option value="">All Provinces</option>
                {ZIMBABWE_PROVINCES.map(province => (
                  <option key={province.id} value={province.name}>{province.name}</option>
                ))}
              </select>

              <select
                aria-label="Filter by status"
                className="rounded-lg w-full px-3 py-2.5 border border-[#E5E0DB] focus:ring-2 focus:ring-[#5A7D5A] focus:border-transparent outline-none transition-all"
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
              >
                <option value="">All Status</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="suspended">Suspended</option>
                <option value="pending">Pending</option>
              </select>

              <select
                aria-label="Filter by membership status"
                className="rounded-lg w-full px-3 py-2.5 border border-[#E5E0DB] focus:ring-2 focus:ring-[#5A7D5A] focus:border-transparent outline-none transition-all"
                value={selectedMembershipStatus}
                onChange={(e) => setSelectedMembershipStatus(e.target.value)}
              >
                <option value="">All Memberships</option>
                <option value="active">Active member</option>
                <option value="expired">Expired member</option>
                <option value="suspended">Suspended member</option>
                <option value="revoked">Revoked member</option>
                <option value="none">No membership</option>
              </select>
            </div>
          </div>

          {/* Technician List */}
          <div className="bg-white border border-[#E5E0DB] shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#E5E0DB] bg-[#FAFAF9] text-left text-xs font-semibold text-[#57534E]">
                    {['Technician', 'Sub-sector', 'Status', 'Membership', 'Expires', 'Actions'].map((h) => (
                      <th key={h} scope="col" className="px-4 py-3">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E0DB]">
                  {filteredTechnicians.map((technician) => {
                    const membership = membershipByTechnicianId.get(technician.id);
                    const busy = busyId === technician.id;
                    return (
                      <tr key={technician.id} className="hover:bg-[#FAFAF9]">
                        <td className="px-4 py-2.5">
                          <Link href={`/technician-registry/${technician.id}`} className="font-semibold text-[#B45309] hover:underline">{technician.name}</Link>
                          <span className="block text-xs text-[#57534E]">{technician.registrationNumber} · {technician.province}</span>
                        </td>
                        <td className="px-4 py-2.5 text-[#44403C]">{technician.specialization}</td>
                        <td className="px-4 py-2.5"><span className="inline-flex">{getStatusBadge(technician.status)}</span></td>
                        <td className="px-4 py-2.5 text-[#44403C]">
                          {membership ? <><span className="capitalize">{membership.status}</span><span className="block text-xs text-[#57534E]">{membership.membershipNumber}</span></> : 'None'}
                        </td>
                        <td className="px-4 py-2.5 whitespace-nowrap text-[#44403C]">{formatDay(technician.expiryDate)}</td>
                        <td className="px-4 py-2.5">
                          {canReview && (
                            <div className="flex flex-wrap items-center gap-2">
                              {membership?.status !== 'active' && (
                                <button type="button" onClick={() => void handleGrantMembership(technician)} disabled={busy} className={`${ROW_ACTION} border-[#5A7D5A]/30 text-[#2F4A2F] hover:bg-[#EEF3EE]`}>
                                  Grant Membership
                                </button>
                              )}
                              {technician.status === 'active' ? (
                                <button type="button" onClick={() => void handleSuspend(technician)} disabled={busy} className={`${ROW_ACTION} border-amber-300 text-amber-900 hover:bg-amber-50`}>
                                  Suspend
                                </button>
                              ) : technician.status !== 'pending' && (
                                <button type="button" onClick={() => void handleReactivate(technician)} disabled={busy} className={`${ROW_ACTION} border-[#D6D3D1] text-[#1C1917] hover:bg-[#FAFAF9]`}>
                                  Reactivate
                                </button>
                              )}
                              <button type="button" onClick={() => void handleDelete(technician)} disabled={busy} className={`${ROW_ACTION} border-red-200 text-red-700 hover:bg-red-50`}>
                                Delete
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {filteredTechnicians.length === 0 && (
              <div className="p-12 text-center">
                <Search className="mx-auto h-12 w-12 text-[#A8A29E] mb-4" />
                <h3 className="text-lg font-semibold text-[#1C1917] mb-2">No Technicians Found</h3>
                <p className="text-[#78716C]">Try adjusting your search or filter criteria</p>
              </div>
            )}
            {techniciansPage && (
              <Pager page={techniciansPage.page} pageSize={techniciansPage.pageSize} total={techniciansPage.total} onPage={setPage} />
            )}
          </div>
    </div>
  );
}
