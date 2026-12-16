'use client';

import { useState } from 'react';
import {
  BarChart, Bar, LineChart, Line, LabelList,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import Link from 'next/link';
import { BarChart3 } from 'lucide-react';
import { useRefrigerantAnalytics } from '@/lib/api';
import { COMPACT_BUTTON } from '@/components/ui/compact';
import { WorkKindGasPanel } from '@/components/admin/WorkKindGasPanel';

// One palette, from the app's stone/amber tokens: amber for the measure being ranked, ink for the trend line.
const INK = '#1C1917';
const AMBER = '#D97706';
const GRID = '#E5E0DB';
const MUTED = '#78716C';
const TICK = { fontSize: 11, fill: '#57534E' };
const CHART_HEIGHT = 300;
// Ranked bar charts grow with the number of rows so two gases don't render as two slabs.
const rankedHeight = (rows: number) => Math.min(CHART_HEIGHT, Math.max(120, rows * 44 + 40));

const nf = (maximumFractionDigits: number) => new Intl.NumberFormat('en-GB', { maximumFractionDigits });
const fmt = (value: number, digits = 1) => nf(digits).format(value);

/** "2026-07" -> "Jul 2026" */
const monthLabel = (month: string) =>
  new Date(`${month}-01T00:00:00Z`).toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' });

type Metric = { key: string; unit: string; digits: number };

/** Square-cornered tooltip: name, value and unit, nothing else. */
function ChartTooltip({ active, payload, label, metric, labelFormatter }: {
  active?: boolean;
  payload?: Array<{ value?: number | string }>;
  label?: string | number;
  metric: Metric;
  labelFormatter?: (label: string) => string;
}) {
  if (!active || !payload?.length) return null;
  const value = Number(payload[0].value ?? 0);
  const name = String(label ?? '');
  return (
    <div className="border border-[#E5E0DB] bg-white px-3 py-2 text-xs shadow-sm">
      <p className="font-semibold text-[#1C1917]">{labelFormatter ? labelFormatter(name) : name}</p>
      <p className="mt-0.5 font-mono tabular-nums text-[#44403C]">{fmt(value, metric.digits)} {metric.unit}</p>
    </div>
  );
}

/** Round axis ticks (steps of 1, 2, 2.5 or 5 × 10ⁿ) from zero past the largest value. */
function niceTicks(max: number, integer: boolean): number[] {
  if (!(max > 0)) return [0, 1];
  const raw = max / 4;
  const pow = 10 ** Math.floor(Math.log10(raw));
  let step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw) ?? 10 * pow;
  if (integer) step = Math.max(1, Math.ceil(step));
  const ticks: number[] = [];
  for (let t = 0; t < max + step / 2 && ticks.length < 12; t += step) ticks.push(Math.round(t * 1000) / 1000);
  if (ticks[ticks.length - 1] < max) ticks.push(Math.round((ticks[ticks.length - 1] + step) * 1000) / 1000);
  return ticks;
}

/** Category tick that never overflows into the plot: long gas names end in an ellipsis. */
function CategoryTick({ x, y, payload, maxChars = 16 }: { x?: number; y?: number; payload?: { value: string }; maxChars?: number }) {
  const text = payload?.value ?? '';
  const shown = text.length > maxChars ? `${text.slice(0, maxChars - 1)}…` : text;
  return (
    <text x={x} y={y} dy={4} textAnchor="end" fontSize={11} fill="#57534E"><title>{text}</title>{shown}</text>
  );
}

function ChartCard({ title, unit, children }: { title: string; unit?: string; children: React.ReactNode }) {
  return (
    <div className="border border-[#E5E0DB] bg-white p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-3">
        <h2 className="text-base font-bold text-[#1C1917]">{title}</h2>
        {unit && <span className="font-mono text-xs text-[#78716C]">{unit}</span>}
      </div>
      {children}
    </div>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="flex items-center justify-center text-center text-sm text-[#78716C]" style={{ height: CHART_HEIGHT }}>{children}</p>;
}

/** Horizontal ranked bars: long gas names get room on the left, values sit at the bar ends. */
function RankedBars({ data, categoryKey, valueKey, metric, labelWidth = 96, label }: {
  data: object[];
  categoryKey: string;
  valueKey: string;
  metric: Metric;
  labelWidth?: number;
  label: string;
}) {
  const ticks = niceTicks(Math.max(0, ...data.map((row) => Number((row as Record<string, string | number>)[valueKey]) || 0)), metric.digits === 0);
  return (
    <div role="img" aria-label={`${label}: ${data.slice(0, 5).map((row) => `${(row as Record<string, string | number>)[categoryKey]} ${fmt(Number((row as Record<string, string | number>)[valueKey]), metric.digits)} ${metric.unit}`).join(', ')}`}>
      <ResponsiveContainer width="100%" height={rankedHeight(data.length)}>
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 52, bottom: 4, left: 0 }} barCategoryGap="22%">
          <CartesianGrid stroke={GRID} strokeWidth={1} horizontal={false} />
          <XAxis type="number" tick={TICK} tickFormatter={(v: number) => fmt(v, metric.digits)} tickLine={false} axisLine={{ stroke: GRID }} ticks={ticks} domain={[0, ticks[ticks.length - 1]]} />
          <YAxis type="category" dataKey={categoryKey} width={labelWidth} tick={<CategoryTick maxChars={Math.floor((labelWidth - 8) / 6.2)} />} tickLine={false} axisLine={false} interval={0} />
          <Tooltip cursor={{ fill: '#F5F5F4' }} content={<ChartTooltip metric={metric} />} isAnimationActive={false} />
          <Bar dataKey={valueKey} fill={AMBER} radius={0} maxBarSize={28} isAnimationActive={false}>
            <LabelList dataKey={valueKey} position="right" formatter={(v) => fmt(Number(v), metric.digits)} style={{ fontSize: 11, fill: '#44403C', fontFamily: 'var(--font-mono), monospace' }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function Toggle<T extends string>({ value, options, onChange, label }: { value: T; options: Array<{ id: T; label: string }>; onChange: (id: T) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="mb-3 inline-flex">
      {options.map((option, index) => (
        <button
          key={option.id}
          type="button"
          aria-pressed={value === option.id}
          onClick={() => onChange(option.id)}
          className={`${COMPACT_BUTTON} ${index > 0 ? '-ml-px' : ''} ${value === option.id ? '!border-[#1C1917] !bg-[#1C1917] !text-white' : ''}`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function Stat({ label, value, unit }: { label: string; value: string; unit: string }) {
  return (
    <div className="border border-[#E5E0DB] bg-white p-4">
      <p className="text-xs font-semibold text-[#78716C]">{label}</p>
      <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#1C1917]">{value} <span className="text-sm font-normal text-[#78716C]">{unit}</span></p>
    </div>
  );
}

type TrendKey = 'totalKg' | 'recoveredKg' | 'recoveredTco2e';
const TREND: Record<TrendKey, Metric & { name: string }> = {
  totalKg: { key: 'totalKg', unit: 'kg', digits: 1, name: 'All gas logged' },
  recoveredKg: { key: 'recoveredKg', unit: 'kg', digits: 1, name: 'Recovered' },
  recoveredTco2e: { key: 'recoveredTco2e', unit: 't CO₂e', digits: 1, name: 'CO₂e avoided' },
};

export default function RefrigerantAnalyticsPage() {
  const { data, error, isLoading, mutate } = useRefrigerantAnalytics();
  const [recoveredBy, setRecoveredBy] = useState<'totalKg' | 'tco2e'>('totalKg');
  const [trendBy, setTrendBy] = useState<TrendKey>('totalKg');

  if (error) {
    return (
      <div role="alert" className="space-y-3 border border-red-200 bg-red-50 p-6 text-sm text-red-800">
        <p className="font-semibold">Refrigerant analytics could not be loaded.</p>
        <p>{error instanceof Error ? error.message : 'The server returned an error.'} Nothing on this page should be read as zero until it loads.</p>
        <button type="button" onClick={() => mutate()} className="border border-red-300 bg-white px-3 py-1.5 font-semibold text-red-800 hover:bg-red-100">Try Again</button>
      </div>
    );
  }
  if (isLoading || !data) {
    return <div className="p-8 text-sm text-[#78716C]">Loading analytics…</div>;
  }
  const hasKg = (rows: { totalKg: number }[]) => rows.some((r) => r.totalKg > 0);
  const classes = data.classificationBreakdown.filter((r) => r.totalKg > 0).sort((a, b) => b.totalKg - a.totalKg);
  const mostUsed = [...data.mostUsed].sort((a, b) => b.totalKg - a.totalKg);
  const mostInstalled = [...data.mostInstalled].sort((a, b) => b.count - a.count);
  const recovered = [...data.mostRecovered].sort((a, b) => b[recoveredBy] - a[recoveredBy]);
  const summary = data.recoverySummary;
  const recoveredMetric: Metric = recoveredBy === 'totalKg' ? { key: 'totalKg', unit: 'kg', digits: 1 } : { key: 'tco2e', unit: 't CO₂e', digits: 1 };
  const trend = TREND[trendBy];
  const trendHas = data.monthlyTrend.some((m) => m[trendBy] > 0);
  const trendTicks = niceTicks(Math.max(0, ...data.monthlyTrend.map((m) => m[trendBy] || 0)), trend.digits === 0);
  const unknown = summary.unknownGwpGases.map((g) => `${g.gas} (${fmt(g.kg)} kg)`).join(', ');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-[#1C1917]">
          <BarChart3 className="h-6 w-6 text-[#D97706]" /> Refrigerant Analytics
        </h1>
        <p className="mt-1 text-[#78716C]">Usage, classification, and trend analysis across field gas logs.</p>
      </div>

      <section aria-label="Recovery summary" className="space-y-2">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Stat label="Refrigerant recovered" value={fmt(summary.totalKg)} unit="kg" />
          <Stat label="CO₂e avoided" value={fmt(summary.tco2e)} unit="t CO₂e" />
        </div>
        {summary.unknownGwpGases.length > 0 && (
          <p className="text-xs text-amber-900">Left out of CO₂e because no GWP is on file: {unknown}.</p>
        )}
        <p className="text-xs text-[#78716C]">How CO₂e is calculated: kg recovered × the gas&apos;s GWP from the refrigerant database (the figure on the log is used only when the catalogue has none) ÷ 1,000 = tonnes CO₂e.</p>
      </section>

      <WorkKindGasPanel />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartCard title="Most Charged Refrigerants (Excluding Recovery)" unit="kg">
          {!hasKg(mostUsed) ? <Empty>No charge or leak-repair gas has been logged yet.</Empty> : (
            <RankedBars data={mostUsed} categoryKey="refrigerant" valueKey="totalKg" metric={{ key: 'totalKg', unit: 'kg', digits: 1 }} label="Most charged refrigerants" />
          )}
        </ChartCard>

        <ChartCard title="Most Installed (Planned and Completed Jobs)" unit="jobs">
          {mostInstalled.length === 0 ? <Empty>No jobs with a refrigerant have been planned yet.</Empty> : (
            <RankedBars data={mostInstalled} categoryKey="refrigerant" valueKey="count" metric={{ key: 'count', unit: 'jobs', digits: 0 }} label="Most installed refrigerants" />
          )}
        </ChartCard>

        <ChartCard title="Most Recovered Refrigerants" unit={recoveredMetric.unit}>
          {!hasKg(data.mostRecovered) ? <Empty>No recovery has been logged yet.</Empty> : (
            <>
              <Toggle value={recoveredBy} onChange={setRecoveredBy} label="Show recovered gas as" options={[{ id: 'totalKg', label: 'kg' }, { id: 'tco2e', label: 't CO₂e' }]} />
              <RankedBars data={recovered} categoryKey="refrigerant" valueKey={recoveredBy} metric={recoveredMetric} label="Most recovered refrigerants" />
            </>
          )}
        </ChartCard>

        <ChartCard title="Regulatory Classification (Categories Overlap)" unit="kg">
          <p className="-mt-2 mb-2 text-xs text-[#78716C]">A gas can be in several categories, so these bars add up to more than the total logged.</p>
          {classes.length === 0 ? <Empty>No gas has been logged yet.</Empty> : (
            <RankedBars data={classes} categoryKey="category" valueKey="totalKg" metric={{ key: 'totalKg', unit: 'kg', digits: 1 }} labelWidth={156} label="Gas logged by regulatory classification" />
          )}
          {(data.unlinked?.length ?? 0) > 0 && (
            <div className="mt-3 border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
              <p className="font-semibold">Gas logged under names the catalogue does not recognise:</p>
              <p className="mt-1">{data.unlinked.map((u) => `${u.refrigerant} (${fmt(u.totalKg)} kg, ${u.count} log${u.count === 1 ? '' : 's'})`).join(', ')}</p>
              <Link href="/refrigerants" className="mt-1 inline-block font-semibold underline">Check the Refrigerant Database</Link>
            </div>
          )}
        </ChartCard>

        <div className="lg:col-span-2">
          <ChartCard title="Monthly Trend (Last 6 Months)" unit={trend.unit}>
            <Toggle
              value={trendBy}
              onChange={setTrendBy}
              label="Show monthly trend as"
              options={[{ id: 'totalKg', label: 'All gas (kg)' }, { id: 'recoveredKg', label: 'Recovered (kg)' }, { id: 'recoveredTco2e', label: 'CO₂e avoided (t)' }]}
            />
            {!trendHas ? <Empty>{trendBy === 'totalKg' ? 'No gas has been logged in the last 6 months.' : 'No recovery has been logged in the last 6 months.'}</Empty> : (
              <div role="img" aria-label={`${trend.name} per month: ${data.monthlyTrend.map((m) => `${monthLabel(m.month)} ${fmt(m[trendBy], trend.digits)} ${trend.unit}`).join(', ')}`}>
                <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
                  <LineChart data={data.monthlyTrend} margin={{ top: 8, right: 16, bottom: 4, left: 0 }}>
                    <CartesianGrid stroke={GRID} strokeWidth={1} vertical={false} />
                    <XAxis dataKey="month" tick={TICK} tickFormatter={monthLabel} tickLine={false} axisLine={{ stroke: GRID }} interval="preserveStartEnd" minTickGap={16} />
                    <YAxis tick={TICK} tickFormatter={(v: number) => fmt(v, trend.digits)} tickLine={false} axisLine={false} width={44} ticks={trendTicks} domain={[0, trendTicks[trendTicks.length - 1]]} />
                    <Tooltip cursor={{ stroke: MUTED, strokeDasharray: '3 3' }} content={<ChartTooltip metric={trend} labelFormatter={monthLabel} />} isAnimationActive={false} />
                    <Line type="linear" dataKey={trendBy} name={trend.name} stroke={INK} strokeWidth={2} dot={{ r: 4, fill: INK, stroke: '#FFFFFF', strokeWidth: 2 }} activeDot={{ r: 5 }} isAnimationActive={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </ChartCard>
        </div>
      </div>
    </div>
  );
}
