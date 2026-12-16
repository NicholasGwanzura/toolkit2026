import { SearchX } from 'lucide-react';
import { Panel, PanelEmpty, PanelLoading, Notice } from '@/components/dashboard/DashboardCard';
import { ApplicationStatusPill } from '@/components/supplier/applicationStatus';
import { Meta } from '@/components/ui/DetailList';
import { INPUT, LABEL, BTN_SECONDARY } from '@/components/supplier/styles';
import type { SupplierApplicationRecord } from '@/lib/api';
import type { SupplierRegistrationStatus } from '@/types/index';

export type StatusFilter = SupplierRegistrationStatus | 'all';

export interface ApplicationsTableProps {
  applications: SupplierApplicationRecord[];
  provinces: string[];
  loading: boolean;
  error: boolean;
  search: string;
  onSearch: (value: string) => void;
  statusFilter: StatusFilter;
  onStatusFilter: (value: StatusFilter) => void;
  provinceFilter: string;
  onProvinceFilter: (value: string) => void;
  selectedId: string | null;
  onSelect: (id: string) => void;
}

export default function ApplicationsTable(props: ApplicationsTableProps) {
  const { applications, provinces, loading, error, search, statusFilter, provinceFilter, selectedId } = props;
  const filtered = search.trim() !== '' || statusFilter !== 'all' || provinceFilter !== 'all';
  const clear = () => {
    props.onSearch('');
    props.onStatusFilter('all');
    props.onProvinceFilter('all');
  };

  return (
    <Panel title="Applications" subtitle="Open an application to review it and make a decision">
      <div className="grid gap-3 border-b border-[#E5E0DB] p-4 sm:grid-cols-3 sm:px-6">
        <div>
          <label htmlFor="sup-search" className={LABEL}>Search</label>
          <input id="sup-search" type="search" value={search} onChange={(e) => props.onSearch(e.target.value)} placeholder="Company, contact or registration number" className={`${INPUT} mt-1`} />
        </div>
        <div>
          <label htmlFor="sup-status" className={LABEL}>Status</label>
          <select id="sup-status" value={statusFilter} onChange={(e) => props.onStatusFilter(e.target.value as StatusFilter)} className={`${INPUT} mt-1`}>
            <option value="all">All statuses</option>
            <option value="submitted">Submitted</option>
            <option value="under-review">Under review</option>
            <option value="pending-nou">Awaiting NOU</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
        <div>
          <label htmlFor="sup-province" className={LABEL}>Province</label>
          <select id="sup-province" value={provinceFilter} onChange={(e) => props.onProvinceFilter(e.target.value)} className={`${INPUT} mt-1`}>
            <option value="all">All provinces</option>
            {provinces.map((province) => <option key={province} value={province}>{province}</option>)}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="p-4"><PanelLoading label="Loading supplier applications" className="h-40" /></div>
      ) : error ? (
        <div className="p-4"><Notice tone="danger" role="alert">Could not load supplier applications. Reload the page to try again.</Notice></div>
      ) : applications.length === 0 ? (
        <>
          <PanelEmpty icon={SearchX}>{filtered ? 'No supplier applications match the current filters.' : 'No supplier applications have been submitted yet.'}</PanelEmpty>
          {filtered && <div className="flex justify-center pb-6"><button type="button" onClick={clear} className={BTN_SECONDARY}>Clear Filters</button></div>}
        </>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead className="border-b border-[#E5E0DB] bg-[#F7F4EF] text-xs font-semibold text-[#57534E]">
              <tr>
                <th scope="col" className="px-5 py-3">Company</th>
                <th scope="col" className="px-3 py-3">Location</th>
                <th scope="col" className="px-3 py-3">Status</th>
                <th scope="col" className="px-5 py-3 text-right"><span className="sr-only">Action</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E0DB]">
              {applications.map((application) => {
                const name = application.tradingName || application.companyName;
                const selected = application.id === selectedId;
                return (
                  <tr key={application.id} className={selected ? 'bg-[#F7F4EF]' : ''} aria-current={selected ? 'true' : undefined}>
                    <td className="px-5 py-3">
                      <p className="font-semibold text-[#1C1917]">{name}</p>
                      <Meta>{application.registrationNumber}</Meta>
                      <p className="text-xs text-[#57534E]">{application.contactName}</p>
                    </td>
                    <td className="px-3 py-3 text-[#44403C]">
                      {application.city}
                      <span className="block text-xs text-[#57534E]">{application.province}</span>
                    </td>
                    <td className="px-3 py-3"><ApplicationStatusPill status={application.status} /></td>
                    <td className="px-5 py-2 text-right">
                      <button
                        type="button"
                        onClick={() => props.onSelect(application.id)}
                        aria-label={`Review ${name}`}
                        aria-pressed={selected}
                        className={selected ? 'inline-flex min-h-11 items-center rounded-md px-3 text-sm font-semibold text-[#57534E]' : 'inline-flex min-h-11 items-center rounded-md px-3 text-sm font-semibold text-[#B45309] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309]'}
                      >
                        {selected ? 'Selected' : 'Review'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}
