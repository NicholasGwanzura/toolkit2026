'use client';

import {
  BarChart, Bar, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import Link from 'next/link';
import { BarChart3, TrendingUp } from 'lucide-react';
import { useRefrigerantAnalytics } from '@/lib/api';

/** "2026-07" -> "Jul 2026" */
const monthLabel = (month: string) =>
  new Date(`${month}-01T00:00:00Z`).toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' });

const yUnit = (value: string) => ({ value, angle: -90, position: 'insideLeft' as const, fontSize: 11, style: { textAnchor: 'middle' as const } });
const xUnit = (value: string) => ({ value, position: 'insideBottom' as const, offset: -2, fontSize: 11 });

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-[#E5E0DB] bg-white p-6 shadow-sm">
      <h2 className="mb-4 text-lg font-bold text-[#1C1917]">{title}</h2>
      {children}
    </div>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="flex h-[280px] items-center justify-center text-center text-sm text-[#78716C]">{children}</p>;
}

export default function RefrigerantAnalyticsPage() {
  const { data, error, isLoading, mutate } = useRefrigerantAnalytics();

  if (error) {
    return (
      <div role="alert" className="space-y-3 rounded-lg border border-red-200 bg-red-50 p-6 text-sm text-red-800">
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
  const classes = data.classificationBreakdown.filter((r) => r.totalKg > 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-[#1C1917]">
          <BarChart3 className="h-6 w-6 text-[#D97706]" /> Refrigerant Analytics
        </h1>
        <p className="mt-1 text-[#78716C]">Usage, classification, and trend analysis across field gas logs.</p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartCard title="Most Charged Refrigerants (kg, Excluding Recovery)">
          {!hasKg(data.mostUsed) ? <Empty>No charge or leak-repair gas has been logged yet.</Empty> : <ResponsiveContainer width="100%" height={280}>
            <BarChart data={data.mostUsed}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="refrigerant" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} label={yUnit('kg')} />
              <Tooltip />
              <Bar dataKey="totalKg" name="kg" fill="#D97706" />
            </BarChart>
          </ResponsiveContainer>}
        </ChartCard>

        <ChartCard title="Most Installed (Planned and Completed Jobs, Cancelled Excluded)">
          {data.mostInstalled.length === 0 ? <Empty>No jobs with a refrigerant have been planned yet.</Empty> : <ResponsiveContainer width="100%" height={280}>
            <BarChart data={data.mostInstalled}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="refrigerant" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} allowDecimals={false} label={yUnit('Jobs')} />
              <Tooltip />
              <Bar dataKey="count" name="Jobs" fill="#1C1917" />
            </BarChart>
          </ResponsiveContainer>}
        </ChartCard>

        <ChartCard title="Most Recovered Refrigerants (kg)">
          {!hasKg(data.mostRecovered) ? <Empty>No recovery has been logged yet.</Empty> : <ResponsiveContainer width="100%" height={280}>
            <BarChart data={data.mostRecovered} layout="vertical" margin={{ left: 8, bottom: 12 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 11 }} label={xUnit('kg recovered')} />
              <YAxis type="category" dataKey="refrigerant" tick={{ fontSize: 11 }} width={90} />
              <Tooltip />
              <Bar dataKey="totalKg" name="kg" fill="#5A7D5A" />
            </BarChart>
          </ResponsiveContainer>}
        </ChartCard>

        <ChartCard title="Regulatory Classification (kg, Categories Overlap)">
          <p className="-mt-2 mb-2 text-xs text-[#78716C]">A gas can be in several categories, so these bars add up to more than the total logged.</p>
          {classes.length === 0 ? <Empty>No gas has been logged yet.</Empty> : <ResponsiveContainer width="100%" height={280}>
            <BarChart data={classes} layout="vertical" margin={{ left: 40, bottom: 12 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 11 }} label={xUnit('kg')} />
              <YAxis type="category" dataKey="category" tick={{ fontSize: 11 }} width={140} />
              <Tooltip />
              <Bar dataKey="totalKg" name="kg" fill="#B45309" />
            </BarChart>
          </ResponsiveContainer>}
          {(data.unlinked?.length ?? 0) > 0 && (
            <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
              <p className="font-semibold">Gas logged under names the catalogue does not recognise:</p>
              <p className="mt-1">{data.unlinked.map((u) => `${u.refrigerant} (${u.totalKg} kg, ${u.count} log${u.count === 1 ? '' : 's'})`).join(', ')}</p>
              <Link href="/refrigerants" className="mt-1 inline-block font-semibold underline">Check the Refrigerant Catalogue</Link>
            </div>
          )}
        </ChartCard>

        <div className="lg:col-span-2">
          <ChartCard title="Monthly Usage Trend (Last 6 Months)">
            <div className="mb-2 flex items-center gap-1.5 text-xs text-[#78716C]">
              <TrendingUp className="h-3.5 w-3.5" /> Total kg logged per month across all refrigerants and actions, including recovery
            </div>
            {!hasKg(data.monthlyTrend) ? <Empty>No gas has been logged in the last 6 months.</Empty> : <ResponsiveContainer width="100%" height={280}>
              <LineChart data={data.monthlyTrend}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} tickFormatter={monthLabel} />
                <YAxis tick={{ fontSize: 11 }} label={yUnit('kg')} />
                <Tooltip labelFormatter={(label) => monthLabel(String(label))} />
                <Line type="linear" dataKey="totalKg" name="kg" stroke="#D97706" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>}
          </ChartCard>
        </div>
      </div>
    </div>
  );
}
