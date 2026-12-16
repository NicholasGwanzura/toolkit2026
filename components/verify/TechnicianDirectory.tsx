'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Loader2, MapPin } from 'lucide-react';
import { Drawer } from '@/components/ui/Drawer';
import { controlClass } from '@/components/ui/field-styles';
import { ProfileAvatar } from '@/components/verify/ProfileAvatar';
import { DetailGrid, ExpiryLine, VerifyPageHeader } from '@/components/verify/VerificationResult';
import { ZIMBABWE_PROVINCES } from '@/constants/registry';
import { PUBLIC_SERVICES, RAC_SUBSECTORS } from '@/lib/rac-subsectors';
import { technicianVerdict, type PublicTechnicianRecord } from '@/lib/verification-status';

const PAGE_SIZE = 12;
const SELECT = controlClass('select', { size: 'sm' });

const SECTOR_OPTIONS = [
  { value: 'domestic', label: 'Domestic' },
  { value: 'commercial', label: 'Commercial' },
  { value: 'industrial', label: 'Industrial' },
];
const sectorLabel = (value: string) => SECTOR_OPTIONS.find((o) => o.value === value)?.label ?? value;

interface Filters {
  sector: string;
  subSector: string;
  service: string;
  province: string;
  district: string;
}
const NO_FILTERS: Filters = { sector: '', subSector: '', service: '', province: '', district: '' };

interface DirectoryResponse {
  items: PublicTechnicianRecord[];
  total: number;
  page: number;
  pageSize: number;
}

export const DIRECTORY_DESCRIPTION =
  'Find a certified refrigeration and air conditioning technician near you by sector, sub-sector, service and area.';

function Field({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-[#1C1917]">{label}</label>
      {children}
    </div>
  );
}

function Detail({ technician, now }: { technician: PublicTechnicianRecord; now: Date }) {
  const verdict = technicianVerdict(technician, now);
  return (
    <div className="space-y-5">
      <ProfileAvatar src={technician.photoUrl} name={technician.name} size="lg" />
      <p className="text-sm text-[#57534E]">{verdict.summary}</p>
      <DetailGrid
        items={[
          ['Registration Number', <span key="reg" className="font-mono">{technician.registrationNumber}</span>],
          ['Province', technician.province || 'Not recorded'],
          ['District', technician.district || 'Not recorded'],
          ['Works In', technician.sectors?.length ? technician.sectors.map(sectorLabel).join(', ') : 'Not recorded'],
          ['Sub-Sector', technician.subSector || 'Not recorded'],
          ['Service', technician.service || 'Not recorded'],
          ['Registration Status', technician.status.charAt(0).toUpperCase() + technician.status.slice(1)],
          ['Registration Expiry', <ExpiryLine key="exp" value={technician.expiryDate} now={now} />],
        ]}
      />
      <div>
        <h3 className="text-sm font-semibold text-[#57534E]">Licence Classes Held</h3>
        {technician.licenceClasses.length > 0 ? (
          <ul className="mt-2 flex flex-wrap gap-2">
            {technician.licenceClasses.map((name) => (
              <li key={name} className="border border-[#E5E0DB] bg-[#F7F4EF] px-3 py-1.5 text-sm font-medium text-[#1C1917]">{name}</li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-[#57534E]">No licence classes are recorded.</p>
        )}
      </div>
    </div>
  );
}

export default function TechnicianDirectory() {
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<DirectoryResponse | null>(null);
  const [loadedKey, setLoadedKey] = useState('');
  const [error, setError] = useState('');
  const [districtList, setDistrictList] = useState<{ province: string; names: string[] }>({ province: '', names: [] });
  const [selected, setSelected] = useState<PublicTechnicianRecord | null>(null);
  const [now] = useState(() => new Date());
  const firstRun = useRef(true);

  // Districts that have certified technicians in the chosen province.
  useEffect(() => {
    if (!filters.province) return;
    const province = filters.province;
    const controller = new AbortController();
    fetch(`/api/public/technicians/areas?province=${encodeURIComponent(filters.province)}`, { signal: controller.signal })
      .then((r) => (r.ok ? (r.json() as Promise<{ districts: string[] }>) : { districts: [] }))
      .then((body) => setDistrictList({ province, names: body.districts ?? [] }))
      .catch(() => {});
    return () => controller.abort();
  }, [filters.province]);

  // Results follow the filters (debounced); a newer request cancels the older one.
  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ mode: 'directory', page: String(page) });
    for (const [key, value] of Object.entries(filters)) if (value) params.set(key, value);
    const key = params.toString();
    const timer = setTimeout(
      async () => {
        try {
          const response = await fetch(`/api/public/technicians?${params}`, { signal: controller.signal });
          if (!response.ok) {
            const body = (await response.json().catch(() => ({}))) as { error?: string };
            setError(response.status === 429 ? 'Too many searches. Wait a minute and try again.' : (body.error ?? 'The directory is unavailable right now. Try again shortly.'));
            setData(null);
          } else {
            setData((await response.json()) as DirectoryResponse);
            setError('');
          }
          setLoadedKey(key);
        } catch (caught) {
          if ((caught as Error).name === 'AbortError') return;
          setError('The directory is unavailable right now. Check your connection and try again.');
          setLoadedKey(key);
        }
      },
      firstRun.current ? 0 : 300,
    );
    firstRun.current = false;
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [filters, page]);

  const change = (patch: Partial<Filters>) => {
    setFilters((current) => ({ ...current, ...patch }));
    setPage(1);
  };

  const requestKey = (() => {
    const params = new URLSearchParams({ mode: 'directory', page: String(page) });
    for (const [key, value] of Object.entries(filters)) if (value) params.set(key, value);
    return params.toString();
  })();
  const loading = loadedKey !== requestKey;
  const districts = districtList.province === filters.province ? districtList.names : [];
  const pages = data ? Math.max(1, Math.ceil(data.total / (data.pageSize || PAGE_SIZE))) : 1;
  const filtered = Object.values(filters).some(Boolean);

  return (
    <div className="bg-white pt-20">
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 md:py-14">
        <VerifyPageHeader heading="Find a Certified Technician" description={DIRECTORY_DESCRIPTION} centered compact={false} />

        <form onSubmit={(event) => event.preventDefault()} className="mb-8 border border-[#E5E0DB] bg-[#F7F4EF] p-4 sm:p-5" aria-label="Filter technicians">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Field id="dir-sector" label="Sector">
              <select id="dir-sector" value={filters.sector} onChange={(e) => change({ sector: e.target.value })} className={SELECT}>
                <option value="">Any Sector</option>
                {SECTOR_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </Field>
            <Field id="dir-subsector" label="Sub-Sector">
              <select id="dir-subsector" value={filters.subSector} onChange={(e) => change({ subSector: e.target.value })} className={SELECT}>
                <option value="">Any Sub-Sector</option>
                {RAC_SUBSECTORS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </Field>
            <Field id="dir-service" label="Service">
              <select id="dir-service" value={filters.service} onChange={(e) => change({ service: e.target.value })} className={SELECT}>
                <option value="">Any Service</option>
                {PUBLIC_SERVICES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </Field>
            <Field id="dir-province" label="Area">
              <select id="dir-province" value={filters.province} onChange={(e) => change({ province: e.target.value, district: '' })} className={SELECT}>
                <option value="">Any Province</option>
                {ZIMBABWE_PROVINCES.map((p) => <option key={p.id} value={p.name}>{p.name}</option>)}
              </select>
            </Field>
          </div>
          {filters.province && (
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="lg:col-start-4">
                <Field id="dir-district" label="District">
                  <select id="dir-district" value={filters.district} onChange={(e) => change({ district: e.target.value })} className={SELECT}>
                    <option value="">Any District</option>
                    {districts.map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                </Field>
              </div>
            </div>
          )}
          {filtered && (
            <button type="button" onClick={() => { setFilters(NO_FILTERS); setPage(1); }} className="mt-4 min-h-11 text-sm font-semibold text-[#B45309] underline-offset-4 hover:underline">
              Clear Filters
            </button>
          )}
        </form>

        <div aria-live="polite" className="mb-4 flex items-center gap-3 text-sm text-[#57534E]">
          {loading ? (
            <span className="inline-flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />Searching...</span>
          ) : data ? (
            <span><span className="font-mono font-semibold text-[#1C1917]">{data.total}</span> {data.total === 1 ? 'technician' : 'technicians'} found</span>
          ) : null}
        </div>

        {error && <p role="alert" className="border border-[#E5E0DB] bg-[#F7F4EF] p-5 text-[#1C1917]">{error}</p>}

        {!error && data && data.items.length === 0 && !loading && (
          <p className="border border-[#E5E0DB] bg-[#F7F4EF] p-5 text-[#1C1917]">No certified technicians match these filters. Try a wider area or fewer filters.</p>
        )}

        {!error && data && data.items.length > 0 && (
          <ul className={`grid gap-px border border-[#E5E0DB] bg-[#E5E0DB] sm:grid-cols-2 lg:grid-cols-3 ${loading ? 'opacity-60' : ''}`}>
            {data.items.map((t) => {
              const standing = technicianVerdict(t, now);
              const chips = [
                ...(t.sectors ?? []).map(sectorLabel),
                t.subSector,
                t.service && t.service !== 'Not recorded' ? t.service : '',
              ].filter(Boolean);
              const place = [t.district, t.province].filter(Boolean).join(', ');
              return (
                <li key={t.id} className="flex min-w-0">
                  <button
                    type="button"
                    onClick={() => setSelected(t)}
                    className="group relative flex min-h-11 w-full min-w-0 flex-col gap-3 bg-white p-4 text-left transition-colors duration-150 hover:bg-[#F7F4EF] focus-visible:bg-[#F7F4EF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#D97706]"
                  >
                    <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 origin-left scale-x-0 bg-[#D97706] transition-transform duration-200 ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100" />
                    <span className="flex items-start gap-3">
                      <ProfileAvatar src={t.photoUrl} name={t.name} />
                      <span className="min-w-0 flex-1">
                        <span className="block break-words font-semibold text-[#1C1917]">{t.name}</span>
                        <span className="mt-0.5 block break-all font-mono text-xs text-[#57534E]">{t.registrationNumber}</span>
                      </span>
                      <span className={`inline-flex h-6 shrink-0 items-center border px-2 text-xs font-semibold ${standing.verified ? 'border-[#7A6A54] text-[#7A6A54]' : 'border-[#D97706] text-[#D97706]'}`}>
                        {standing.verified ? 'Valid' : standing.label}
                      </span>
                    </span>
                    {place && (
                      <span className="inline-flex items-center gap-1.5 text-sm text-[#57534E]">
                        <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span className="min-w-0 break-words">{place}</span>
                      </span>
                    )}
                    {chips.length > 0 && (
                      <span className="flex flex-wrap gap-1.5">
                        {chips.map((chip, i) => (
                          <span key={`${chip}-${i}`} className="inline-flex h-6 items-center border border-[#E5E0DB] bg-[#F7F4EF] px-2 text-xs font-medium text-[#1C1917]">{chip}</span>
                        ))}
                      </span>
                    )}
                    {t.licenceClasses.length > 0 && (
                      <span className="flex flex-wrap gap-1.5">
                        {t.licenceClasses.map((name) => (
                          <span key={name} className="inline-flex h-6 items-center border border-[#E5E0DB] px-2 text-xs text-[#57534E]">{name}</span>
                        ))}
                      </span>
                    )}
                    <span className="mt-auto flex items-center justify-between border-t border-[#E5E0DB] pt-3 text-sm font-semibold text-[#1C1917]">
                      <span className="inline-flex items-center gap-1">View Profile<ArrowUpRight className="h-4 w-4" aria-hidden="true" /></span>
                      {/* Slot for a future star rating. */}
                      <span />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        {data && pages > 1 && !error && (
          <nav className="mt-6 flex items-center justify-between gap-3 border-t border-[#E5E0DB] pt-4 text-sm" aria-label="Pagination">
            <button type="button" disabled={page <= 1 || loading} onClick={() => setPage(page - 1)} className="min-h-11 border border-[#E5E0DB] px-4 font-semibold disabled:opacity-40">Previous</button>
            <span className="font-mono text-[#57534E]">Page {page} of {pages}</span>
            <button type="button" disabled={page >= pages || loading} onClick={() => setPage(page + 1)} className="min-h-11 border border-[#E5E0DB] px-4 font-semibold disabled:opacity-40">Next</button>
          </nav>
        )}
      </div>

      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.name ?? ''}
        description={selected ? <span className="font-mono">{selected.registrationNumber}</span> : undefined}
        size="md"
      >
        {selected && <Detail technician={selected} now={now} />}
      </Drawer>
    </div>
  );
}
