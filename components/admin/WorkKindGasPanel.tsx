'use client';

import { useState } from 'react';
import useSWR from 'swr';
import { COMPACT_BUTTON } from '@/components/ui/compact';
import { NOT_RECORDED, type WorkKind, type WorkKindAnalytics, type WorkKindTotals } from '@/lib/work-kind-analytics';

const URL = '/api/admin/refrigerant-analytics/work-kind';

async function load(url: string): Promise<WorkKindAnalytics> {
  const res = await fetch(url);
  if (!res.ok) {
    const body = await res.json().catch(() => null) as { error?: string } | null;
    throw new Error(body?.error ?? `The server returned ${res.status}.`);
  }
  return res.json();
}

const nf = (digits: number) => new Intl.NumberFormat('en-GB', { maximumFractionDigits: digits });
const fmt = (value: number, digits = 1) => nf(digits).format(value);

type Measure = 'usedKg' | 'usedTco2e' | 'recoveredKg';
const MEASURES: Array<{ id: Measure; label: string; unit: string; digits: number }> = [
  { id: 'usedKg', label: 'Gas used (kg)', unit: 'kg', digits: 1 },
  { id: 'usedTco2e', label: 'Gas used (t CO₂e)', unit: 't CO₂e', digits: 2 },
  { id: 'recoveredKg', label: 'Recovered (kg)', unit: 'kg', digits: 1 },
];

const KINDS: Array<{ id: WorkKind; label: string; bar: string }> = [
  { id: 'installation', label: 'Installation', bar: 'bg-[#B45309]' },
  { id: 'servicing', label: 'Servicing', bar: 'bg-[#1C1917]' },
];

function KindCard({ label, totals }: { label: string; totals: WorkKindTotals }) {
  return (
    <div className="border border-[#E5E0DB] bg-white p-4">
      <p className="text-sm font-bold text-[#1C1917]">{label}</p>
      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3">
        <div>
          <dt className="text-xs font-medium text-[#78716C]">Gas used</dt>
          <dd className="mt-1 font-mono text-xl font-bold tabular-nums text-[#1C1917]">{fmt(totals.usedKg)} <span className="text-sm font-normal text-[#78716C]">kg</span></dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-[#78716C]">CO₂e of gas used</dt>
          <dd className="mt-1 font-mono text-xl font-bold tabular-nums text-[#1C1917]">{fmt(totals.usedTco2e, 2)} <span className="text-sm font-normal text-[#78716C]">t</span></dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-[#78716C]">Recovered</dt>
          <dd className="mt-1 font-mono text-sm tabular-nums text-[#1C1917]">{fmt(totals.recoveredKg)} kg</dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-[#78716C]">Logs</dt>
          <dd className="mt-1 font-mono text-sm tabular-nums text-[#1C1917]">{totals.logs}</dd>
        </div>
      </dl>
    </div>
  );
}

/** Gas use split into installation and servicing, nationally and per province. Loads its own data. */
export function WorkKindGasPanel() {
  const { data, error, isLoading, mutate } = useSWR<WorkKindAnalytics>(URL, load);
  const [measure, setMeasure] = useState<Measure>('usedKg');
  const m = MEASURES.find((x) => x.id === measure)!;

  return (
    <section aria-labelledby="work-kind-title" className="border border-[#E5E0DB] bg-white p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-3">
        <h2 id="work-kind-title" className="text-base font-bold text-[#1C1917]">Installation And Servicing</h2>
        <span className="font-mono text-xs text-[#78716C]">all time</span>
      </div>

      {error ? (
        <div role="alert" className="space-y-2 border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <p className="font-semibold">The installation and servicing split could not be loaded.</p>
          <p>{error instanceof Error ? error.message : 'The server returned an error.'}</p>
          <button type="button" onClick={() => mutate()} className={COMPACT_BUTTON}>Try Again</button>
        </div>
      ) : isLoading || !data ? (
        <p className="py-8 text-center text-sm text-[#78716C]">Loading…</p>
      ) : (
        <WorkKindBody data={data} measure={m} onMeasure={setMeasure} />
      )}
    </section>
  );
}

function WorkKindBody({ data, measure, onMeasure }: { data: WorkKindAnalytics; measure: (typeof MEASURES)[number]; onMeasure: (m: Measure) => void }) {
  const total = data.basis.fromJob + data.basis.fromLog;
  const rows = data.provinces.map((p) => ({ ...p, sum: p.installation[measure.id] + p.servicing[measure.id] }));
  const max = Math.max(0, ...rows.map((r) => r.sum));
  const national = { installation: data.national.installation[measure.id], servicing: data.national.servicing[measure.id] };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <KindCard label="Installation" totals={data.national.installation} />
        <KindCard label="Servicing" totals={data.national.servicing} />
      </div>

      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-[#1C1917]">By Province</h3>
          <div role="group" aria-label="Show provinces by" className="inline-flex">
            {MEASURES.map((option, index) => (
              <button
                key={option.id}
                type="button"
                aria-pressed={measure.id === option.id}
                onClick={() => onMeasure(option.id)}
                className={`${COMPACT_BUTTON} ${index > 0 ? '-ml-px' : ''} ${measure.id === option.id ? '!border-[#1C1917] !bg-[#1C1917] !text-white' : ''}`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mb-2 flex flex-wrap gap-4 text-xs text-[#57534E]">
          {KINDS.map((k) => (
            <span key={k.id} className="inline-flex items-center gap-1.5"><span className={`h-2.5 w-2.5 ${k.bar}`} aria-hidden="true" />{k.label}</span>
          ))}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="border-b border-[#E5E0DB] text-left text-xs font-semibold text-[#78716C]">
                <th scope="col" className="py-2 pr-3 font-semibold">Province</th>
                <th scope="col" className="py-2 pr-3 text-right font-semibold">Installation</th>
                <th scope="col" className="py-2 pr-3 text-right font-semibold">Servicing</th>
                <th scope="col" className="py-2 pr-3 text-right font-semibold">Total</th>
                <th scope="col" className="w-[30%] py-2"><span className="sr-only">Share</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const zero = r.sum === 0;
                return (
                  <tr key={r.province} className={`border-b border-[#F5F5F4] ${zero ? 'text-[#A8A29E]' : 'text-[#1C1917]'}`}>
                    <th scope="row" className={`py-2 pr-3 text-left font-medium ${r.province === NOT_RECORDED ? 'italic' : ''}`}>{r.province}</th>
                    <td className="py-2 pr-3 text-right font-mono tabular-nums">{fmt(r.installation[measure.id], measure.digits)}</td>
                    <td className="py-2 pr-3 text-right font-mono tabular-nums">{fmt(r.servicing[measure.id], measure.digits)}</td>
                    <td className="py-2 pr-3 text-right font-mono font-semibold tabular-nums">{fmt(r.sum, measure.digits)}</td>
                    <td className="py-2">
                      {max > 0 && !zero && (
                        <div className="flex h-2.5 w-full bg-[#F5F5F4]" role="img" aria-label={`${r.province}: installation ${fmt(r.installation[measure.id], measure.digits)} ${measure.unit}, servicing ${fmt(r.servicing[measure.id], measure.digits)} ${measure.unit}`}>
                          <div className="bg-[#B45309]" style={{ width: `${(r.installation[measure.id] / max) * 100}%` }} />
                          <div className="bg-[#1C1917]" style={{ width: `${(r.servicing[measure.id] / max) * 100}%` }} />
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="text-[#1C1917]">
                <th scope="row" className="py-2 pr-3 text-left font-bold">National</th>
                <td className="py-2 pr-3 text-right font-mono font-bold tabular-nums">{fmt(national.installation, measure.digits)}</td>
                <td className="py-2 pr-3 text-right font-mono font-bold tabular-nums">{fmt(national.servicing, measure.digits)}</td>
                <td className="py-2 pr-3 text-right font-mono font-bold tabular-nums">{fmt(national.installation + national.servicing, measure.digits)}</td>
                <td className="py-2 font-mono text-xs text-[#78716C]">{measure.unit}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      <div className="space-y-1 text-xs text-[#78716C]">
        <p>
          How work is decided: a log linked to a planner job takes the job&apos;s Installation or Servicing choice
          (<span className="font-mono">{data.basis.fromJob}</span> of <span className="font-mono">{total}</span> logs).
          The rest are read from the log: a first charge into a new system counts as installation; top-ups, leak repairs and recoveries count as servicing.
        </p>
        <p>
          Province is the job&apos;s site where there is a job (<span className="font-mono">{data.basis.provinceFromJob}</span> logs),
          otherwise the technician&apos;s own province (<span className="font-mono">{data.basis.provinceFromTechnician}</span>)
          {data.basis.provinceNotRecorded > 0 && <>; <span className="font-mono">{data.basis.provinceNotRecorded}</span> have none and are listed as {NOT_RECORDED}</>}.
          Gas used is every log except recovery. CO₂e uses the catalogue GWP, or the log&apos;s own figure when the catalogue has none.
        </p>
      </div>
    </div>
  );
}
