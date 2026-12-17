'use client';

import { MapPin } from 'lucide-react';
import type { CoolingLoadResults } from '@/lib/sizing-calculations';
import { kwToBtuh, kwToHp, kwToTr, tradeCompressorHp } from '@/lib/unit-conversion';
import { BigNumber } from './fields';

interface Props {
  valid: boolean;
  results: CoolingLoadResults;
  /** Capacity to ask a supplier for, after run-time allowance, or null when no selection is possible. */
  equipmentKw: number | null;
  equipmentRuntimeH?: number;
  /** Compressor motor input, for the trade size in hp. */
  compressorElectricalKw?: number | null;
  siteText: string;
  title: string;
  /** compact is the sticky strip on phones; full is the result card. */
  variant: 'compact' | 'full';
  /** Before the Result step: show 0.00 instead of a load that is still being entered. */
  pending?: boolean;
}

/** The design load in kW, with BTU/h, TR and the suggested equipment capacity beside it. */
export function ResultSummary({ valid, results, equipmentKw, equipmentRuntimeH, compressorElectricalKw, siteText, title, variant, pending = false }: Props) {
  if (pending) {
    return (
      <div className={`border border-[#1C1917] bg-[#1C1917] text-white ${variant === 'compact' ? 'flex items-center justify-between gap-3 px-4 py-2.5' : 'p-5 sm:p-6'}`} aria-live="polite">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-white/70">{variant === 'full' ? `${title} · ` : ''}Design Load</p>
          <p className="text-2xl font-bold tabular-nums">0.00 <span className="text-base font-medium text-white/70">kW</span></p>
        </div>
        <p className="shrink-0 text-right text-xs leading-5 text-white/80">0 BTU/h<br />0.00 TR</p>
        {variant === 'full' && <p className="mt-3 border-t border-white/20 pt-3 text-xs text-white/70">Calculated at Step 3, Result.</p>}
      </div>
    );
  }
  if (variant === 'compact') {
    return (
      <div className="flex items-center justify-between gap-3 rounded-lg border border-[#1C1917] bg-[#1C1917] px-4 py-2.5 text-white" aria-live="polite">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-white/70">Design Load</p>
          {valid ? (
            <p className="text-2xl font-bold tabular-nums">{results.totalKw.toFixed(2)} <span className="text-base font-medium text-white/70">kW</span></p>
          ) : (
            <p className="text-sm font-semibold">Fix the highlighted fields</p>
          )}
        </div>
        {valid && (
          <p className="shrink-0 text-right text-xs leading-5 text-white/80">
            {Math.round(kwToBtuh(results.totalKw)).toLocaleString('en-US')} BTU/h<br />{kwToTr(results.totalKw).toFixed(2)} TR
          </p>
        )}
      </div>
    );
  }

  return (
    <section aria-labelledby="result-title" className="rounded-lg border border-[#1C1917] bg-[#1C1917] p-5 text-white sm:p-6" aria-live="polite">
      <p id="result-title" className="text-sm font-semibold text-white/70">{title} · Total Design Load</p>
      <div className="mt-2"><BigNumber value={valid ? results.totalKw.toFixed(2) : '—'} unit="kW" tone="dark" /></div>
      {valid ? (
        <>
          <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-white/20 pt-4 text-sm sm:grid-cols-3">
            <div><dt className="text-white/70">In Horsepower</dt><dd className="text-lg font-semibold tabular-nums">{kwToHp(results.totalKw).toFixed(2)} hp</dd></div>
            <div><dt className="text-white/70">In BTU/h</dt><dd className="text-lg font-semibold tabular-nums">{Math.round(kwToBtuh(results.totalKw)).toLocaleString('en-US')}</dd></div>
            <div><dt className="text-white/70">In Tons Of Refrigeration</dt><dd className="text-lg font-semibold tabular-nums">{kwToTr(results.totalKw).toFixed(2)} TR</dd></div>
            {compressorElectricalKw ? (
              <div className="col-span-2 sm:col-span-3">
                <dt className="text-white/70">Compressor Size</dt>
                <dd className="text-2xl font-bold tabular-nums">{tradeCompressorHp(compressorElectricalKw)}</dd>
                <dd className="text-sm text-white/70">Motor input about {kwToHp(compressorElectricalKw).toFixed(2)} hp. Rounded up to the next size sold.</dd>
              </div>
            ) : null}
            <div className="col-span-2 sm:col-span-3">
              <dt className="text-white/70">Suggested Equipment Capacity</dt>
              <dd className="text-lg font-semibold tabular-nums">
                {equipmentKw !== null ? `${equipmentKw.toFixed(1)} kW (${kwToTr(equipmentKw).toFixed(2)} TR)` : 'Enter a valid load to see this'}
              </dd>
              {equipmentKw !== null && equipmentRuntimeH && (
                <dd className="text-sm text-white/70">The average load spread over a {equipmentRuntimeH} h running day. Ask suppliers for this at the design evaporating and condensing temperatures.</dd>
              )}
            </div>
          </dl>
          <p className="mt-4 flex items-start gap-2 border-t border-white/20 pt-3 text-sm text-white/80">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Outdoor conditions: {siteText}</span>
          </p>
        </>
      ) : (
        <p className="mt-3 text-sm text-white/80">The estimate is hidden until every input is valid.</p>
      )}
    </section>
  );
}
