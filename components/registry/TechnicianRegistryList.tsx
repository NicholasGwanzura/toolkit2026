'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ChevronRight, LayoutGrid, List, Search } from 'lucide-react';
import type { Technician } from '@/types/index';
import { Drawer } from '@/components/ui/Drawer';
import { DetailList, Meta } from '@/components/ui/DetailList';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { cn } from '@/lib/utils';
import { capitalise, expiryTone, formatDate } from './registry-format';

export type RegistryView = 'list' | 'cards';
const STORAGE_KEY = 'registry-view';

/** Remembered view. Starts as list (server and first paint), then adopts the saved choice. */
export function useRegistryView(): [RegistryView, (view: RegistryView) => void] {
  const [view, setView] = useState<RegistryView>('list');
  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is only readable after mount
    if (saved === 'list' || saved === 'cards') setView(saved);
  }, []);
  const choose = (next: RegistryView) => {
    setView(next);
    window.localStorage.setItem(STORAGE_KEY, next);
  };
  return [view, choose];
}

export function ViewSwitch({ value, onChange }: { value: RegistryView; onChange: (view: RegistryView) => void }) {
  const options = [
    { id: 'list' as const, label: 'List', Icon: List },
    { id: 'cards' as const, label: 'Cards', Icon: LayoutGrid },
  ];
  return (
    <div role="group" aria-label="Registry view" className="hidden items-center gap-1 rounded-full border border-[#E5E0DB] bg-white p-1 sm:inline-flex">
      {options.map(({ id, label, Icon }) => (
        <button
          key={id}
          type="button"
          aria-pressed={value === id}
          onClick={() => onChange(id)}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1C1917] focus-visible:ring-offset-1',
            value === id ? 'bg-[#1C1917] text-white' : 'text-[#57534E] hover:bg-[#FAFAF9]',
          )}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
          {label}
        </button>
      ))}
    </div>
  );
}

function Pill({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={cn('inline-block max-w-full truncate rounded-full border border-[#E5E0DB] bg-[#FAFAF9] px-2.5 py-0.5 text-xs font-medium text-[#57534E]', className)}>
      {children}
    </span>
  );
}

/** Keyboard handler so a clickable row or card behaves like a button. */
/** (rows keep their table semantics; cards add role=button themselves) */
function activate(onOpen: () => void) {
  return {
    tabIndex: 0,
    onClick: onOpen,
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.target !== e.currentTarget) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onOpen();
      }
    },
  };
}

const FOCUS = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1C1917]';
const HEADERS = ['Name', 'Reg No', 'Province / Town', 'Licence', 'Status', 'Expiry'];

function TechnicianTable({ items, onOpen }: { items: Technician[]; onOpen: (t: Technician) => void }) {
  return (
    <div className="max-h-[70vh] overflow-auto">
      <table className="w-full min-w-[820px] border-collapse text-left text-sm">
        <thead>
          <tr>
            {HEADERS.map((h) => (
              <th key={h} scope="col" className="sticky top-0 z-10 border-b border-[#E5E0DB] bg-[#FAFAF9] px-4 py-2.5 text-xs font-semibold text-[#57534E]">
                {h}
              </th>
            ))}
            <th scope="col" className="sticky top-0 z-10 border-b border-[#E5E0DB] bg-[#FAFAF9] px-4 py-2.5 text-right text-xs font-semibold text-[#57534E]">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#E5E0DB]">
          {items.map((t) => (
            <tr
              key={t.id}
              {...activate(() => onOpen(t))}
              className={cn('cursor-pointer transition-colors hover:bg-[#FAFAF9]', FOCUS)}
            >
              <td className="px-4 py-2.5 font-semibold text-[#1C1917]">{t.name}</td>
              <td className="whitespace-nowrap px-4 py-2.5"><Meta>{t.registrationNumber}</Meta></td>
              <td className="px-4 py-2.5 text-[#57534E]">{t.province}<span className="text-[#78716C]"> · {t.district}</span></td>
              <td className="px-4 py-2.5"><Pill>{t.specialization}</Pill></td>
              <td className="px-4 py-2.5"><StatusBadge status={t.status} /></td>
              <td className={cn('whitespace-nowrap px-4 py-2.5 font-mono text-[13px]', expiryTone(t.expiryDate))}>{formatDate(t.expiryDate)}</td>
              <td className="px-4 py-2.5 text-right">
                <span className="inline-flex items-center gap-0.5 text-sm font-semibold text-[#B45309]">
                  View<ChevronRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TechnicianCards({ items, onOpen }: { items: Technician[]; onOpen: (t: Technician) => void }) {
  return (
    <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((t) => (
        <div
          key={t.id}
          {...activate(() => onOpen(t))}
          role="button"
          aria-label={`${t.name}, open details`}
          className="flex cursor-pointer flex-col gap-2 rounded-lg border border-[#E5E0DB] bg-white p-4 transition-colors hover:border-[#D6D3D1] hover:bg-[#FAFAF9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1C1917]"
        >
          <div className="flex items-start justify-between gap-2">
            <h3 className="min-w-0 text-base font-semibold text-[#1C1917]">{t.name}</h3>
            <StatusBadge status={t.status} />
          </div>
          <Meta>{t.registrationNumber}</Meta>
          <p className="text-sm text-[#57534E]">{t.province} · {t.district}</p>
          <div className="flex flex-wrap gap-1.5"><Pill>{t.specialization}</Pill></div>
          <p className="mt-auto pt-1 text-xs text-[#78716C]">
            Expires <span className={cn('font-mono text-[13px]', expiryTone(t.expiryDate))}>{formatDate(t.expiryDate)}</span>
          </p>
        </div>
      ))}
    </div>
  );
}

function SkeletonRows() {
  return (
    <div className="divide-y divide-[#E5E0DB]" aria-busy="true" aria-label="Loading technicians">
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className="flex items-center gap-4 px-4 py-3">
          <div className="h-4 w-40 animate-pulse rounded bg-[#F5F5F4]" />
          <div className="h-4 w-32 animate-pulse rounded bg-[#F5F5F4]" />
          <div className="hidden h-4 w-40 animate-pulse rounded bg-[#F5F5F4] sm:block" />
          <div className="ml-auto h-5 w-16 animate-pulse rounded-full bg-[#F5F5F4]" />
        </div>
      ))}
    </div>
  );
}

function TechnicianDrawer({ technician, onClose }: { technician: Technician | null; onClose: () => void }) {
  const t = technician;
  return (
    <Drawer
      open={!!t}
      onClose={onClose}
      title={t?.name ?? ''}
      description={t && (
        <span className="inline-flex flex-wrap items-center gap-2">
          <StatusBadge status={t.status} />
          <Meta>{t.registrationNumber}</Meta>
        </span>
      )}
      footer={t && (
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-lg border border-[#D6D3D1] bg-white px-4 py-2.5 text-sm font-semibold text-[#1C1917] hover:bg-[#FAFAF9]">
            Close
          </button>
          <Link href={`/technician-registry/${t.id}`} className="rounded-lg bg-[#1C1917] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#44403C]">
            Open Full Profile
          </Link>
        </div>
      )}
    >
      {t && (
        <DetailList
          columns={2}
          items={[
            { label: 'Reg No', value: t.registrationNumber, mono: true },
            { label: 'National ID', value: t.nationalId, mono: true },
            { label: 'Province', value: t.province },
            { label: 'Town', value: t.district },
            { label: 'Employment', value: capitalise(t.employmentStatus) },
            { label: 'Employer', value: t.employer ?? 'Independent' },
            { label: 'Registered', value: formatDate(t.registrationDate), mono: true },
            { label: 'Expiry', value: <span className={expiryTone(t.expiryDate)}>{formatDate(t.expiryDate)}</span>, mono: true },
            { label: 'Phone', value: t.contactNumber ? <a href={`tel:${t.contactNumber.replace(/\s+/g, '')}`} className="text-[#B45309] hover:underline">{t.contactNumber}</a> : '—', mono: true },
            { label: 'Email', value: t.email ? <a href={`mailto:${t.email}`} className="text-[#B45309] hover:underline">{t.email}</a> : '—', mono: true },
            {
              label: 'Licence Categories',
              value: (
                <span className="flex flex-wrap gap-1.5">
                  <Pill>{t.specialization}</Pill>
                  {t.certifications.map((c) => <Pill key={c.id}>{c.name} · {capitalise(c.status)}</Pill>)}
                </span>
              ),
            },
          ]}
        />
      )}
    </Drawer>
  );
}

interface Props {
  items: Technician[];
  loading: boolean;
  error?: Error | null;
}

/** The registry results: view switch, list or cards, states and the detail drawer. */
export function TechnicianRegistryList({ items, loading, error, toolbar, footer }: Props & { toolbar?: React.ReactNode; footer?: React.ReactNode }) {
  const [view, setView] = useRegistryView();
  const [selected, setSelected] = useState<Technician | null>(null);

  let body: React.ReactNode;
  if (error) {
    body = <div role="alert" className="p-8 text-sm text-red-700">Failed to load the registry. {error.message}</div>;
  } else if (loading) {
    body = <SkeletonRows />;
  } else if (items.length === 0) {
    body = (
      <div className="p-12 text-center">
        <Search className="mx-auto mb-4 h-10 w-10 text-[#A8A29E]" aria-hidden="true" />
        <h3 className="mb-1 text-lg font-semibold text-[#1C1917]">No Technicians Found</h3>
        <p className="text-sm text-[#78716C]">Adjust your filters to broaden the registry search.</p>
      </div>
    );
  } else if (view === 'cards') {
    body = <TechnicianCards items={items} onOpen={setSelected} />;
  } else {
    body = (
      <>
        <div className="hidden sm:block"><TechnicianTable items={items} onOpen={setSelected} /></div>
        <div className="sm:hidden"><TechnicianCards items={items} onOpen={setSelected} /></div>
      </>
    );
  }

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        {toolbar ?? <span />}
        <ViewSwitch value={view} onChange={setView} />
      </div>
      <div className="overflow-hidden rounded-lg border border-[#E5E0DB] bg-white">{body}{footer}</div>
      <TechnicianDrawer technician={selected} onClose={() => setSelected(null)} />
    </>
  );
}
