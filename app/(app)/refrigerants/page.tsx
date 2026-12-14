'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Search, FlaskConical, Loader2 } from 'lucide-react';
import { useRefrigerantsInfinite } from '@/lib/api';
import { refrigerantLabel } from '@/components/RefrigerantAutocomplete';
import { asSafetyClass, SAFETY_BADGE_STYLES } from '@/lib/common-refrigerants';
import { controlClass } from '@/components/ui/field-styles';

type FilterKey = 'isHFC' | 'isHCFC' | 'isCFC' | 'highGwp' | 'isODP' | 'kigali' | 'montreal';

const FILTER_CHIPS: { key: FilterKey; label: string }[] = [
  { key: 'isHFC', label: 'HFC' },
  { key: 'isHCFC', label: 'HCFC' },
  { key: 'isCFC', label: 'CFC' },
  { key: 'highGwp', label: 'High GWP' },
  { key: 'isODP', label: 'ODP' },
  { key: 'kigali', label: 'Kigali Controlled' },
  { key: 'montreal', label: 'Montreal Controlled' },
];

const PAGE_SIZE = 24;

export default function RefrigerantCataloguePage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState<Partial<Record<FilterKey, boolean>>>({});

  const { data: pages, size, setSize, isLoading } = useRefrigerantsInfinite(
    { q: searchTerm || undefined, ...filters },
    PAGE_SIZE
  );

  const toggleFilter = (key: FilterKey) => {
    setSize(1);
    setFilters((prev) => {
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
        <h1 className="text-2xl font-bold text-[#1C1917]">Refrigerant Catalogue</h1>
        <p className="mt-1 text-[#78716C]">
          Synced from UNEP OzonAction WhatGas — the single source of truth for refrigerant reference data.
        </p>
        <Link href="/whatgas" className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-[#b45309] underline underline-offset-2">
          Need safety controls for a gas on site? Use WhatGas
        </Link>
      </div>

      <div className="rounded-lg border border-[#E5E0DB] bg-white p-5 shadow-sm">
        <div className="relative mb-4">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A8A29E]" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setSize(1);
            }}
            placeholder="Search by name, ASHRAE code, formula, CAS number, or trade name — e.g. R22, Freon 22, HCFC-22"
            className={controlClass('input', { className: 'pl-10 pr-4' })}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {FILTER_CHIPS.map((chip) => (
            <button
              key={chip.key}
              onClick={() => toggleFilter(chip.key)}
              className={`px-3 py-1.5 text-xs font-semibold border transition-colors ${
                filters[chip.key] ? 'border-[#D97706] bg-[#D97706]/10 text-[#D97706]' : 'border-[#E5E0DB] text-[#57534E] hover:border-[#D6D3D1]'
              }`}
            >
              {chip.label}
            </button>
          ))}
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {refrigerants.map((r) => (
          <Link
            key={r.id}
            href={`/refrigerants/${r.id}`}
            className="rounded-lg border border-[#E5E0DB] bg-white p-5 shadow-sm transition-all hover:border-[#D6D3D1] "
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-bold text-[#1C1917] truncate">{refrigerantLabel(r)}</p>
                <p className="text-xs text-[#78716C] truncate">{r.odsName}</p>
              </div>
              {r.ashraeSafetyGroup && (
                <span className={`shrink-0 px-2 py-0.5 text-[11px] font-bold ${SAFETY_BADGE_STYLES[asSafetyClass(r.ashraeSafetyGroup) as keyof typeof SAFETY_BADGE_STYLES] ?? 'bg-[#F5F5F4] text-[#44403C]'}`}>
                  {r.ashraeSafetyGroup}
                </span>
              )}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3 border-t border-[#E5E0DB] pt-3 text-xs">
              <div>
                <p className="font-semibold text-[#78716C]">GWP</p>
                <p className="mt-1 font-medium text-[#1C1917]">{r.gwp || '—'}</p>
              </div>
              <div>
                <p className="font-semibold text-[#78716C]">ODP</p>
                <p className="mt-1 font-medium text-[#1C1917]">{r.odp || '—'}</p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-1">
              {r.isHFC && <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-[#F5F5F4] text-[#44403C]">HFC</span>}
              {r.isHCFC && <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-[#F5F5F4] text-[#44403C]">HCFC</span>}
              {r.isCFC && <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-red-50 text-red-700">CFC</span>}
              {!r.isSingle && <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-[#F5F5F4] text-[#57534E]">Blend</span>}
            </div>
          </Link>
        ))}
      </div>

      {hasMore && (
        <div className="flex justify-center pt-2">
          <button
            onClick={() => setSize((s) => s + 1)}
            disabled={isLoading}
            className="rounded-lg inline-flex items-center gap-2 border border-[#E5E0DB] bg-white px-6 py-2.5 text-sm font-semibold text-[#44403C] transition hover:bg-[#FAFAF9] disabled:opacity-50"
          >
            {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Load More ({refrigerants.length} of {total})
          </button>
        </div>
      )}
    </div>
  );
}
