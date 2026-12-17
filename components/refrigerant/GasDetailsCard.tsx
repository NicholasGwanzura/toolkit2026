'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Loader2 } from 'lucide-react';
import { getRefrigerantById, searchRefrigerantsOnce } from '@/lib/api';
import { gasFamily } from '@/lib/supplier-gases';
import { isHcfcPhaseOut, matchGasByCode, safetyGroupMeaning } from '@/lib/reorder-gas';
import { DetailList, type DetailItem } from '@/components/ui/DetailList';
import { Notice } from '@/components/dashboard/DashboardCard';
import { cn } from '@/lib/utils';
import type { Refrigerant } from '@/types/index';

// Cached per id and per code for the life of the page, so lists of reorders never fetch the same gas twice.
const byId = new Map<number, Promise<Refrigerant>>();
const byCode = new Map<string, Promise<Refrigerant | null>>();

export function loadRefrigerant(id: number): Promise<Refrigerant> {
  let hit = byId.get(id);
  if (!hit) {
    hit = getRefrigerantById(id);
    byId.set(id, hit);
    hit.catch(() => byId.delete(id));
  }
  return hit;
}

/** Finds the registry record for a stored gas code such as "R-410A" (exact ASHRAE code match). Null when there is none. */
export function resolveGasByCode(code: string): Promise<Refrigerant | null> {
  const key = code.trim().toLowerCase();
  let hit = byCode.get(key);
  if (!hit) {
    hit = searchRefrigerantsOnce({ q: code.trim(), pageSize: 20 }).then(async (res) => {
      const match = matchGasByCode(res.data, code);
      if (!match) return null;
      // The search row may be thinner than the full record, so take the full one.
      return loadRefrigerant(match.id).catch(() => match);
    });
    byCode.set(key, hit);
    hit.catch(() => byCode.delete(key));
  }
  return hit;
}

interface GasState {
  gas: Refrigerant | null;
  loading: boolean;
  error: string | null;
}

/** Loads a gas from a record, an id or a stored code. A record shows at once and is enriched with the full one. */
export function useGas(source: { refrigerant?: Refrigerant | null; refrigerantId?: number | null; code?: string | null }): GasState {
  const { refrigerant, refrigerantId, code } = source;
  const id = refrigerant?.id ?? refrigerantId ?? null;
  const [state, setState] = useState<GasState>({ gas: refrigerant ?? null, loading: true, error: null });

  useEffect(() => {
    let cancelled = false;
    const finish = (gas: Refrigerant | null, error: string | null = null) => {
      if (!cancelled) setState({ gas, loading: false, error });
    };
    if (id !== null) {
      setState((prev) => ({ gas: refrigerant ?? (prev.gas?.id === id ? prev.gas : null), loading: true, error: null }));
      loadRefrigerant(id).then((full) => finish(full), () => finish(refrigerant ?? null, refrigerant ? null : 'The gas details could not be loaded.'));
    } else if (code && code.trim()) {
      setState({ gas: null, loading: true, error: null });
      resolveGasByCode(code).then((found) => finish(found), () => finish(null, 'The gas details could not be loaded.'));
    } else {
      setState({ gas: null, loading: false, error: null });
    }
    return () => { cancelled = true; };
  }, [id, code, refrigerant]);

  return state;
}

function list(values: readonly string[] | null | undefined): string | null {
  const clean = (values ?? []).map((v) => v.trim()).filter(Boolean);
  return clean.length ? clean.join(', ') : null;
}

/** WhatGas stores some sources as HTML ("6<sup>th</sup> Assessment Report"); show them as plain text. */
export function plainText(value: string | null): string | null {
  if (!value) return null;
  const text = value.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  return text || null;
}

function withSource(value: string | null, source: string | null): string | null {
  const v = plainText(value);
  if (!v) return null;
  const src = plainText(source);
  return src ? `${v} (${src})` : v;
}

/** The facts a supplier needs to know what they are buying or returning. Empty fields are left out. */
export function gasDetailItems(gas: Refrigerant): DetailItem[] {
  const family = gasFamily(gas.chemicalType);
  const meaning = safetyGroupMeaning(gas.ashraeSafetyGroup);
  const items: Array<DetailItem | null> = [];
  const add = (label: string, value: string | null | undefined, mono = false) => {
    if (value && value.trim()) items.push({ label, value, mono });
  };

  add('Chemical Name', list(gas.chemicalNameList) ?? gas.odsName);
  add('Formula', list(gas.formulaList), true);
  add('Family', family === 'Other' ? null : family);
  add('Chemical Type', gas.chemicalType);
  add('Common Trade Names', list(gas.commonTradeNameList));
  add('Typical Applications', list(gas.realApplications));
  add('GWP', withSource(gas.gwp, gas.gwpSource), true);
  add('Kigali GWP', gas.kigaliGwpValue, true);
  add('ODP', gas.odp, true);
  if (gas.ashraeSafetyGroup) {
    items.push({
      label: 'ASHRAE Safety Group',
      value: (
        <span className="flex flex-col gap-0.5">
          <span className="font-mono text-[13px]">{gas.ashraeSafetyGroup}</span>
          {meaning && <span className="text-xs text-[#57534E]">{meaning}</span>}
        </span>
      ),
    });
  }
  add('Flammability', gas.flammability);
  add('Toxicity', gas.toxicity);
  if (gas.isCtrlMontrealProtocol !== null && gas.isCtrlMontrealProtocol !== undefined) {
    items.push({
      label: 'Montreal Protocol Controlled',
      value: gas.isCtrlMontrealProtocol ? `Yes${gas.annexGroupName ? `, ${gas.annexGroupName}` : ''}` : 'No',
    });
  }
  add('HS Code', gas.hsCode, true);
  add('CAS Number', gas.casCode, true);
  return items.filter((item): item is DetailItem => item !== null);
}

export interface GasDetailsCardProps {
  refrigerantId?: number | null;
  refrigerant?: Refrigerant | null;
  /** A stored gas code, resolved through WhatGas search. Used for reorders, which keep only the code. */
  code?: string | null;
  className?: string;
  /** Hide the heading block when the card sits under a heading of its own. */
  hideTitle?: boolean;
}

export function GasDetailsCard({ refrigerantId, refrigerant, code, className, hideTitle }: GasDetailsCardProps) {
  const { gas, loading, error } = useGas({ refrigerant, refrigerantId, code });

  if (!gas) {
    return (
      <div className={cn('border border-[#E5E0DB] bg-[#FAFAF9] p-4 text-sm', className)} aria-live="polite">
        {loading ? (
          <p className="flex items-center gap-2 text-[#57534E]"><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Loading gas details</p>
        ) : error ? (
          <p role="alert" className="text-red-800">{error}</p>
        ) : (
          <p className="text-[#57534E]">{code ? `No refrigerant record was found for ${code}.` : 'No gas selected.'}</p>
        )}
      </div>
    );
  }

  const hcfc = isHcfcPhaseOut(gas);
  const highlyFlammable = (gas.ashraeSafetyGroup ?? '').toUpperCase().endsWith('3') && (gas.ashraeSafetyGroup ?? '').toUpperCase().startsWith('A');
  const title = gas.ashraeCode || gas.odsName || `#${gas.id}`;

  return (
    <div className={cn('border border-[#E5E0DB] bg-white', className)}>
      {!hideTitle && (
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-[#E5E0DB] px-4 py-3">
          <div className="min-w-0">
            <p className="font-mono text-base font-semibold text-[#1C1917]">{title}</p>
            {gas.odsName && gas.odsName !== title && <p className="text-xs text-[#57534E]">{gas.odsName}</p>}
          </div>
          <Link href={gas.id > 0 ? `/refrigerants/${gas.id}` : '/refrigerants'} className="inline-flex items-center gap-1 text-xs font-semibold text-[#1C1917] underline underline-offset-2">
            Full Gas Record <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
          </Link>
        </div>
      )}
      <div className="space-y-4 p-4">
        {hcfc && (
          <Notice tone="warning">This gas is an HCFC, being phased out under the Montreal Protocol. Reorders need NOU approval.</Notice>
        )}
        {highlyFlammable && (
          <Notice tone="warning">This gas is highly flammable (group {gas.ashraeSafetyGroup}). Check storage and transport rules before ordering.</Notice>
        )}
        <DetailList items={gasDetailItems(gas)} columns={2} />
        {hideTitle && (
          <Link href={gas.id > 0 ? `/refrigerants/${gas.id}` : '/refrigerants'} className="inline-flex items-center gap-1 text-xs font-semibold text-[#1C1917] underline underline-offset-2">
            Full Gas Record <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
          </Link>
        )}
      </div>
    </div>
  );
}
