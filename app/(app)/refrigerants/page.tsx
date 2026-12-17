'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Search, FlaskConical, Loader2 } from 'lucide-react';
import { useRefrigerantsInfinite, type RefrigerantFilterParams } from '@/lib/api';
import { refrigerantLabel } from '@/components/RefrigerantAutocomplete';
import { asSafetyClass, SAFETY_BADGE_STYLES } from '@/lib/common-refrigerants';
import { controlClass } from '@/components/ui/field-styles';
import { BADGE_SIZE } from '@/components/ui/compact';
import type { Refrigerant } from '@/types/index';

type FlagKey = 'highGwp' | 'isODP' | 'kigali' | 'montreal';
type CategoryKey = 'HFC' | 'HCFC' | 'CFC' | 'HFO' | 'HC' | 'Natural' | 'Blend';

const SAFETY_CLASSES = ['A1', 'A2L', 'A2', 'A3', 'B1', 'B2L', 'B2'] as const;
const CATEGORIES: CategoryKey[] = ['HFC', 'HCFC', 'CFC', 'HFO', 'HC', 'Natural', 'Blend'];
const FLAGS: { key: FlagKey; label: string }[] = [
  { key: 'highGwp', label: 'High GWP' },
  { key: 'isODP', label: 'ODP' },
  { key: 'kigali', label: 'Kigali Controlled' },
  { key: 'montreal', label: 'Montreal Controlled' },
];

const PAGE_SIZE = 24;

const chip = (active: boolean) =>
  `${BADGE_SIZE} transition-colors ${
    active ? 'border-[#1C1917] bg-[#1C1917] text-white' : 'border-[#E5E0DB] bg-white text-[#57534E] hover:border-[#1C1917]'
  }`;

function categoryParams(category: CategoryKey | undefined): Partial<RefrigerantFilterParams> {
  switch (category) {
    case 'HFC': return { isHFC: true };
    case 'HCFC': return { isHCFC: true };
    case 'CFC': return { isCFC: true };
    case 'Blend': return { isSingle: false };
    case 'HFO':
    case 'HC':
    case 'Natural': return { category };
    default: return {};
  }
}

function Metric({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="min-w-0">
      <p className="text-xs font-medium text-[#78716C]">{label}</p>
      <p className="mt-0.5 font-mono text-[13px] text-[#1C1917]">{value || '—'}</p>
    </div>
  );
}

function Tag({ children, tone = 'plain' }: { children: React.ReactNode; tone?: 'plain' | 'olive' | 'amber' }) {
  const tones = {
    plain: 'border-[#E5E0DB] bg-[#FAFAF9] text-[#57534E]',
    olive: 'border-[#5A7D5A]/30 bg-[#EEF3EE] text-[#2F4A2F]',
    amber: 'border-[#B45309]/30 bg-amber-50 text-[#B45309]',
  };
  return <span className={`${BADGE_SIZE} ${tones[tone]}`}>{children}</span>;
}

function RefrigerantRow({ r }: { r: Refrigerant }) {
  const safety = asSafetyClass(r.ashraeSafetyGroup);
  const kigali = !!r.kigaliGwpValue && r.kigaliGwpValue !== '0';
  return (
    <Link
      href={`/refrigerants/${r.id}`}
      className="block border border-[#E5E0DB] bg-white p-4 transition-colors hover:border-[#1C1917]"
    >
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <p className="font-mono text-base font-semibold text-[#1C1917]">{refrigerantLabel(r)}</p>
          <p className="mt-0.5 truncate text-xs text-[#78716C]">{r.chemicalType || r.odsName || '—'}</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {safety && <span className={`${BADGE_SIZE} border-transparent ${SAFETY_BADGE_STYLES[safety]}`}>{safety}</span>}
          {kigali && <Tag tone="olive">Kigali</Tag>}
          {r.isCtrlMontrealProtocol && <Tag tone="amber">Montreal</Tag>}
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3 border-t border-[#E5E0DB] pt-3">
        <Metric label="GWP" value={r.gwp} />
        <Metric label="ODP" value={r.odp} />
      </div>
    </Link>
  );
}

export default function RefrigerantCataloguePage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [flags, setFlags] = useState<Partial<Record<FlagKey, boolean>>>({});
  const [safetyClass, setSafetyClass] = useState<string | undefined>();
  const [category, setCategory] = useState<CategoryKey | undefined>();

  const { data: pages, size, setSize, isLoading } = useRefrigerantsInfinite(
    { q: searchTerm || undefined, ...flags, ...(safetyClass ? { safetyClass } : {}), ...categoryParams(category) },
    PAGE_SIZE
  );

  const toggleFlag = (key: FlagKey) => {
    setSize(1);
    setFlags((prev) => {
      const next = { ...prev };
      if (next[key]) delete next[key];
      else next[key] = true;
      return next;
    });
  };

  const refrigerants = pages ? pages.flatMap((p) => p.data) : [];
  const total = pages?.[0]?.total ?? 0;
  const hasMore = refrigerants.length < total;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1C1917]">Refrigerant Database</h1>
        <p className="mt-1 text-[#78716C]">Reference data for refrigerants and blends, from UNEP OzonAction.</p>
      </div>

      <div className="space-y-4 border border-[#E5E0DB] bg-white p-4 sm:p-5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A8A29E]" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setSize(1);
            }}
            placeholder="Search by name, ASHRAE code, formula, CAS number, or trade name"
            aria-label="Search refrigerants"
            className={controlClass('input', { className: 'pl-10 pr-4' })}
          />
        </div>

        <div className="space-y-3">
          <div>
            <p className="mb-1.5 text-xs font-medium text-[#78716C]">Category</p>
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-pressed={category === c}
                  onClick={() => { setSize(1); setCategory(category === c ? undefined : c); }}
                  className={chip(category === c)}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-1.5 text-xs font-medium text-[#78716C]">Safety Class</p>
            <div className="flex flex-wrap gap-1.5">
              {SAFETY_CLASSES.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-pressed={safetyClass === c}
                  onClick={() => { setSize(1); setSafetyClass(safetyClass === c ? undefined : c); }}
                  className={`${chip(safetyClass === c)} font-mono`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-1.5 text-xs font-medium text-[#78716C]">Regulation</p>
            <div className="flex flex-wrap gap-1.5">
              {FLAGS.map((f) => (
                <button key={f.key} type="button" aria-pressed={!!flags[f.key]} onClick={() => toggleFlag(f.key)} className={chip(!!flags[f.key])}>
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {isLoading && size === 1 && (
        <div className="flex items-center justify-center gap-2 py-16 text-[#78716C]">
          <Loader2 className="h-5 w-5 animate-spin" /> Loading refrigerants…
        </div>
      )}

      {!isLoading && refrigerants.length === 0 && (
        <div className="border border-dashed border-[#E5E0DB] bg-white p-12 text-center">
          <FlaskConical className="mx-auto mb-3 h-8 w-8 text-[#E7E5E4]" />
          <p className="text-sm font-semibold text-[#78716C]">No refrigerants match your search</p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {refrigerants.map((r) => <RefrigerantRow key={r.id} r={r} />)}
      </div>

      {hasMore && (
        <div className="flex justify-center pt-2">
          <button
            onClick={() => setSize((s) => s + 1)}
            disabled={isLoading}
            className="inline-flex h-11 items-center gap-2 border border-[#E5E0DB] bg-white px-6 text-sm font-semibold text-[#44403C] transition hover:border-[#1C1917] disabled:opacity-50"
          >
            {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Load More ({refrigerants.length} of {total})
          </button>
        </div>
      )}
    </div>
  );
}
