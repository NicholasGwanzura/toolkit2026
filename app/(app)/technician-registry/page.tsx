'use client';

import { Suspense, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Download, Search } from 'lucide-react';
import autoTable from 'jspdf-autotable';
import { jsPDF } from 'jspdf';
import { Technician } from '@/types/index';
import { useAuth } from '@/lib/auth';
import { fetchAllTechnicians, useTechnicianPage } from '@/lib/api';
import { TechnicianRegistryList } from '@/components/registry/TechnicianRegistryList';
import { Pager } from '@/components/ui/Pager';
import { RegistryLoginsPanel } from '@/components/admin/RegistryLoginsPanel';
import { TECHNICIAN_SPECIALIZATIONS, ZIMBABWE_PROVINCES } from '@/constants/registry';
import { SHOW_TECHNICIAN_SKILLS, TECHNICIAN_SKILLS, technicianSkillsLabel } from '@/lib/technician-skills';

const PAGE_SIZE = 25;

type CertificationFilter = '' | 'valid' | 'expired' | 'pending';

function TechnicianRegistryContent() {
  const searchParams = useSearchParams();
  const { user: session } = useAuth();
  const canManageRegistry = session?.role === 'org_admin' || session?.role === 'trainer' || session?.role === 'lecturer';

  const [searchTerm, setSearchTerm] = useState(() => searchParams.get('search') ?? '');
  const [selectedProvince, setSelectedProvince] = useState(() => searchParams.get('province') ?? '');
  const [selectedDistrict, setSelectedDistrict] = useState(() => searchParams.get('district') ?? '');
  const [selectedSpecialization, setSelectedSpecialization] = useState(() => searchParams.get('specialization') ?? '');
  const [selectedSkills, setSelectedSkills] = useState('');
  const [selectedStatus, setSelectedStatus] = useState(() => searchParams.get('status') ?? '');
  const [selectedEmploymentStatus, setSelectedEmploymentStatus] = useState('');
  const [selectedCertificationStatus, setSelectedCertificationStatus] = useState<CertificationFilter>('');

  const availableDistricts = useMemo(() => {
    if (!selectedProvince) {
      return ZIMBABWE_PROVINCES.flatMap(province => province.districts).sort();
    }

    return (
      ZIMBABWE_PROVINCES.find(province => province.name === selectedProvince)?.districts ?? []
    );
  }, [selectedProvince]);

  const filters = useMemo(() => ({
    search: searchTerm.trim(),
    province: selectedProvince,
    district: selectedDistrict,
    specialization: selectedSpecialization,
    skills: TECHNICIAN_SKILLS.find((option) => option.label === selectedSkills)?.value ?? '',
    status: selectedStatus,
    employment: selectedEmploymentStatus,
    certification: selectedCertificationStatus,
  }), [searchTerm, selectedProvince, selectedDistrict, selectedSpecialization, selectedSkills, selectedStatus, selectedEmploymentStatus, selectedCertificationStatus]);

  // Any filter change goes back to the first page.
  const [page, setPage] = useState(1);
  const filterKey = JSON.stringify(filters);
  const [lastFilterKey, setLastFilterKey] = useState(filterKey);
  if (filterKey !== lastFilterKey) {
    setLastFilterKey(filterKey);
    setPage(1);
  }

  const { data: techniciansPage, error: techniciansError, isLoading: techniciansLoading } = useTechnicianPage(filters, page, PAGE_SIZE);
  const filteredTechnicians = useMemo(() => techniciansPage?.items ?? [], [techniciansPage]);
  const registrySummary = techniciansPage?.summary ?? { total: 0, active: 0, employed: 0, provinces: 0, towns: 0, validCertificates: 0 };
  const [exporting, setExporting] = useState(false);

  const exportPdf = async () => {
    setExporting(true);
    let all: Technician[];
    try {
      all = await fetchAllTechnicians(filters);
    } catch {
      setExporting(false);
      return;
    }
    setExporting(false);
    const doc = new jsPDF({ orientation: 'landscape' });

    doc.setFontSize(18);
    doc.text('National RAC Technician Verification and Competency Registry Report', 14, 18);
    doc.setFontSize(10);
    doc.text(`Generated: ${new Date().toLocaleString('en-ZW')}`, 14, 26);
    doc.text(`Records: ${all.length}`, 14, 32);

    autoTable(doc, {
      startY: 38,
      head: [[
        'Name',
        'Registration',
        'Province',
        'Town',
        'RAC Sub-sector',
        ...(SHOW_TECHNICIAN_SKILLS ? ['Technician Skills'] : []),
        'Status',
        'Employer',
        'Contact',
        'Email',
      ]],
      body: all.map(tech => [
        tech.name,
        tech.registrationNumber,
        tech.province,
        tech.district,
        tech.specialization,
        ...(SHOW_TECHNICIAN_SKILLS ? [technicianSkillsLabel(tech.technicianSkills)] : []),
        tech.status,
        tech.employer ?? tech.employmentStatus,
        tech.contactNumber,
        tech.email ?? 'N/A',
      ]),
      headStyles: { fillColor: [44, 36, 32] },
      styles: { fontSize: 8, cellPadding: 2.5 },
    });

    doc.save(`technician-registry-${new Date().toISOString().slice(0, 10)}.pdf`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-[#1C1917]">Tech Registry</h1>

          </div>
          <p className="mt-1 text-[#78716C]">
            All registered technicians, searchable by province, town, RAC sub-sector, and status.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canManageRegistry && (
            <>
              <Link
                href="/technician-registry/add"
                className="inline-flex items-center gap-2 border border-[#D6D3D1] bg-white px-4 py-2.5 text-sm font-semibold text-[#1C1917] transition-colors hover:bg-[#FAFAF9]"
              >
                Add Technician
              </Link>
              <Link
                href="/technician-registry/manage"
                className="inline-flex items-center gap-2 border border-[#D6D3D1] bg-white px-4 py-2.5 text-sm font-semibold text-[#1C1917] transition-colors hover:bg-[#FAFAF9]"
              >
                Manage Registry
              </Link>
            </>
          )}
          <button
            onClick={exportPdf}
            disabled={exporting}
            className="inline-flex items-center gap-2 bg-[#1C1917] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#44403C]"
          >
            <Download className="h-4 w-4" />
            {exporting ? 'Preparing report...' : 'Export PDF Report'}
          </button>
        </div>
      </div>

      {session?.role === 'org_admin' && <RegistryLoginsPanel />}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-6">
        <SummaryCard label="Registered Techs" value={registrySummary.total} />
        <SummaryCard label="Active" value={registrySummary.active} />
        <SummaryCard label="Employed" value={registrySummary.employed} />
        <SummaryCard label="Provinces" value={registrySummary.provinces} />
        <SummaryCard label="Towns" value={registrySummary.towns} />
        <SummaryCard label="Valid Certs (All Technicians)" value={registrySummary.validCertificates} />
      </div>

      <div className="rounded-lg border border-[#E5E0DB] bg-white p-6 ">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="xl:col-span-2">
            <label className="mb-2 block text-xs font-bold text-[#78716C]">Search</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A8A29E]" />
              <input
                type="text"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Name, registration, ID, employer, email, contact, town..."
                className="w-full rounded-full border border-[#D6D3D1] py-2.5 pl-10 pr-4 focus:border-transparent focus:ring-2 focus:ring-[#1C1917]"
              />
            </div>
          </div>
          <FilterSelect
            label="Province"
            value={selectedProvince}
            onChange={value => {
              setSelectedProvince(value);
              setSelectedDistrict('');
            }}
            options={ZIMBABWE_PROVINCES.map(province => province.name)}
          />
          <FilterSelect
            label="Town"
            value={selectedDistrict}
            onChange={setSelectedDistrict}
            options={availableDistricts}
          />
          <FilterSelect
            label="RAC Sub-Sector"
            value={selectedSpecialization}
            onChange={setSelectedSpecialization}
            options={TECHNICIAN_SPECIALIZATIONS}
          />
          {SHOW_TECHNICIAN_SKILLS && (
            <FilterSelect
              label="Technician Skills"
              value={selectedSkills}
              onChange={setSelectedSkills}
              options={TECHNICIAN_SKILLS.map((option) => option.label)}
            />
          )}
          <FilterSelect
            label="Registration Status"
            value={selectedStatus}
            onChange={setSelectedStatus}
            options={['active', 'inactive', 'suspended', 'pending']}
          />
          <FilterSelect
            label="Employment"
            value={selectedEmploymentStatus}
            onChange={setSelectedEmploymentStatus}
            options={['employed', 'self-employed', 'unemployed']}
          />
          <FilterSelect
            label="Certification"
            value={selectedCertificationStatus}
            onChange={value => setSelectedCertificationStatus(value as CertificationFilter)}
            options={['valid', 'expired', 'pending']}
          />
        </div>
      </div>

      <TechnicianRegistryList
        items={filteredTechnicians}
        loading={techniciansLoading}
        error={techniciansError}
        toolbar={<p className="text-sm text-[#57534E]">{techniciansPage ? `${techniciansPage.total} technicians` : ''}</p>}
        footer={techniciansPage && (
          <Pager page={techniciansPage.page} pageSize={techniciansPage.pageSize} total={techniciansPage.total} onPage={setPage} />
        )}
      />
    </div>
  );
}

function SummaryCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-[#E5E0DB] bg-white p-5 ">
      <p className="text-sm font-semibold text-[#78716C]">{label}</p>
      <p className="mt-2 text-2xl font-bold text-[#1C1917]">{value}</p>
    </div>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
}) {
  return (
    <div>
      <label className="block text-xs font-bold text-[#78716C]">
        {label}
      <select
        value={value}
        onChange={event => onChange(event.target.value)}
        className="mt-2 w-full rounded-full border border-[#D6D3D1] bg-white px-4 py-2.5 text-sm font-normal text-[#1C1917] focus:border-transparent focus:ring-2 focus:ring-[#1C1917]"
      >
        <option value="">All</option>
        {options.map(option => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
      </label>
    </div>
  );
}

export default function TechnicianRegistryPage() {
  return (
    <Suspense fallback={
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-[#E5E0DB]" />
      </div>
    }>
      <TechnicianRegistryContent />
    </Suspense>
  );
}
