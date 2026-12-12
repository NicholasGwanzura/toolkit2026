'use client';

import React, { useState } from 'react';
import { XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { Download, ShieldCheck, AlertTriangle } from 'lucide-react';
import { AccidentSummary } from './admin/AccidentSummary';
import { useComplianceSummary, useOccupationalAccidents } from '@/lib/api';
import { describeUnknownGwp } from '@/lib/gwp-catalogue';
import { formatDay } from '@/lib/format-date';
import { Drilldown } from '@/components/ui/Drilldown';
import { FOCUS_RING, Notice, PANEL, StatTile } from '@/components/dashboard/DashboardCard';
import { PERIOD_LABEL, type CompliancePeriod } from '@/lib/compliance-stats';

interface KpiCardProps {
  label: string;
  value: string;
  unit: string;
  note: string;
  description: string;
}

const KpiCard: React.FC<KpiCardProps> = ({ label, value, unit, note, description }) => (
  <StatTile label={label} value={`${value}${unit === '%' ? '%' : ''}`} note={unit === '%' ? note : `${unit} · ${note}`}>
    <Drilldown label="Calculation and Scope" className="border-t border-[#E5E0DB] pt-1">
      <p>{description}</p>
    </Drilldown>
  </StatTile>
);

const ComplianceDashboard: React.FC = () => {
  const [period, setPeriod] = useState<CompliancePeriod>('ytd');
  const { data, error, isLoading, isValidating, mutate } = useComplianceSummary(period);

  const { data: accidents } = useOccupationalAccidents();

  const exportPdf = async () => {
    if (!data) return;
    const { jsPDF } = await import('jspdf');
    const { default: autoTable } = await import('jspdf-autotable');
    const doc = new jsPDF();

    doc.setFontSize(18);
    doc.text('HEVACRAZ Compliance Report', 14, 18);
    doc.setFontSize(10);
    doc.text(`Generated: ${new Date().toLocaleString('en-ZW')}  |  Period: ${PERIOD_LABEL[data.period]}`, 14, 26);

    const { unknownGwp } = data.kpis;
    const section = (head: string[], body: string[][], startY?: number) =>
      autoTable(doc, {
        startY: startY ?? (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8,
        head: [head],
        body,
        headStyles: { fillColor: [28, 25, 23] },
      });

    section(['Metric', 'Value'], [
      [`GWP Impact (${PERIOD_LABEL[data.period]})`, `${data.kpis.gwpImpactTonnes.toLocaleString()} tCO2e`],
      ...(unknownGwp.length > 0 ? [['Not included in GWP Impact (GWP unknown)', describeUnknownGwp(unknownGwp)]] : []),
      [`Approved Refrigerant Volume (${PERIOD_LABEL[data.period]})`, `${data.kpis.approvedKg.toLocaleString()} kg`],
      ['Active Technicians', `${data.kpis.activeTechnicians}`],
      ['Valid certificates held by active technicians', `${data.kpis.validCertificates}`],
      [`Natural Gas Share (${PERIOD_LABEL[data.period]})`, `${data.kpis.naturalSharePct}%`],
      ['Pending Reorder Reviews (Now)', `${data.kpis.pendingReviewCount}`],
    ], 34);
    section(['Month', 'Approved reorders (kg)'], data.monthlyVolume.map((row) => [row.month, row.kg.toLocaleString()]));
    section(
      [`Leak repairs, last 30 days (${data.leakRepairs.total}; latest ${data.leakRepairs.alerts.length})`, 'Client', 'Refrigerant', 'Date'],
      data.leakRepairs.alerts.map((log) => [log.technicianName, log.clientName, `${log.amountKg} kg ${log.refrigerantType}`, formatDay(log.timestamp)]),
    );
    section(
      ['Certificates expiring within 90 days or expired', 'Certificate', 'Expiry'],
      data.expiringCertificates.map((row) => [row.technicianName, row.certificate, formatDay(row.expiryDate)]),
    );
    section(['Occupational accidents', 'Count'], accidents
      ? [['Reported in Total', String(accidents.length)], ['Still Open', String(accidents.filter((a) => a.status !== 'Closed').length)]]
      : [['Not loaded when this report was exported', '—']]);

    doc.save(`hevacraz-compliance-${new Date().toISOString().slice(0, 10)}.pdf`);
  };

  if (error) {
    return (
      <div role="alert" className="space-y-3 rounded-lg border border-red-300 bg-red-50 p-6 text-sm text-red-900">
        <p className="font-semibold">The compliance report could not be loaded.</p>
        <p>{error instanceof Error ? error.message : 'The server returned an error.'} Nothing on this page should be read as zero until it loads.</p>
        <button type="button" onClick={() => void mutate()} className={`inline-flex min-h-11 items-center rounded-lg border border-red-300 bg-white px-4 font-semibold text-red-800 hover:bg-red-100 ${FOCUS_RING}`}>
          Try Again
        </button>
      </div>
    );
  }

  if (isLoading || !data) {
    return (
      <div role="status" aria-label="Loading the compliance report" className="flex min-h-[300px] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#E5E0DB] border-t-[#B45309]" />
      </div>
    );
  }

  const { kpis, monthlyVolume, expiringCertificates: expiring, leakRepairs } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#57534E]">
          Figures for <span className="font-semibold text-[#1C1917]">{PERIOD_LABEL[period].toLowerCase()}</span>, unless a card says it is current.
          {isValidating && <span className="ml-2 text-xs text-[#57534E]">Updating…</span>}
        </p>
        <div className="flex flex-wrap items-center gap-3">
        <div className="flex divide-x divide-[#E7E5E4] rounded-lg border border-[#E5E0DB] bg-white" role="group" aria-label="Reporting period">
          {(Object.keys(PERIOD_LABEL) as CompliancePeriod[]).map(option => (
            <button
              key={option}
              type="button"
              onClick={() => setPeriod(option)}
              aria-pressed={period === option}
              className={`min-h-11 px-3 text-xs font-semibold transition-colors ${FOCUS_RING} ${period === option ? 'bg-[#1C1917] text-white' : 'text-[#44403C] hover:bg-[#FAFAF9]'}`}
            >
              {PERIOD_LABEL[option]}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={exportPdf}
          className={`inline-flex min-h-11 items-center gap-2 rounded-lg border border-[#E5E0DB] bg-white px-4 text-sm font-semibold text-[#1C1917] transition-colors hover:border-[#1C1917] ${FOCUS_RING}`}
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          Export PDF Report
        </button>
        </div>
      </div>

      {kpis.unknownGwp.length > 0 && (
        <Notice tone="warning" role="status" icon={AlertTriangle}>
          GWP unknown for {describeUnknownGwp(kpis.unknownGwp)}. This gas is not in the GWP impact figure, so the real total is higher.
          Check the refrigerant catalogue under Refrigerant Sync.
        </Notice>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="GWP of Approved Reorders"
          value={kpis.gwpImpactTonnes.toLocaleString()}
          unit="tCO2e"
          note={kpis.unknownGwp.length > 0 ? `${PERIOD_LABEL[period]}, excludes gas with unknown GWP` : PERIOD_LABEL[period]}
          description="Approved reorders in the selected period, each weighted by the global warming potential in the refrigerant catalogue. This is the potential impact of what was bought."
        />
        <KpiCard
          label="Approved Volume"
          value={kpis.approvedKg.toLocaleString()}
          unit="kg"
          note={`${kpis.pendingReviewCount} pending now`}
          description="Refrigerant reorders approved in the selected period. The pending count is the review backlog right now, whatever the period."
        />
        <KpiCard
          label="Active Technicians"
          value={String(kpis.activeTechnicians)}
          unit="active"
          note={`${kpis.validCertificates} valid certificates held by them`}
          description="Technicians marked active in the registry right now, and the valid certificates they hold. Not affected by the period."
        />
        <KpiCard
          label="Natural Gas Share"
          value={String(kpis.naturalSharePct)}
          unit="%"
          note={PERIOD_LABEL[period]}
          description="Share of the approved volume in the selected period that is a natural refrigerant (R-290, R-600a, R-744, R-717, R-1270)."
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section aria-labelledby="purchased-title" className={`${PANEL} p-6 lg:col-span-2`}>
          <div className="mb-6">
            <div>
              <h2 id="purchased-title" className="text-base font-semibold text-[#1C1917]">Refrigerant Purchased</h2>
              <p className="text-sm text-[#57534E]">Approved reorder volume per month, in kg. Rejected and pending reorders are not included.</p>
            </div>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyVolume} margin={{ left: 8 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E0DB" />
                <XAxis dataKey="month" interval={0} axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#57534E' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#57534E' }} label={{ value: 'kg', angle: -90, position: 'insideLeft', fontSize: 12, fill: '#57534E' }} />
                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #E5E0DB', boxShadow: 'none' }} />
                <Bar dataKey="kg" name="Approved kg" fill="#5A7D5A" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <div className="space-y-6">
          <section aria-labelledby="leaks-title" className={`${PANEL} p-6`}>
            <h2 id="leaks-title" className="mb-1 text-base font-semibold text-[#1C1917]">Leak Repairs, Last 30 Days</h2>
            <p className="mb-4 text-xs text-[#57534E]">
              {leakRepairs.total} reported. Showing the latest {leakRepairs.alerts.length}.
            </p>
            {leakRepairs.alerts.length === 0 ? (
              <div className="flex items-start gap-3 rounded-lg border border-[#E5E0DB] bg-[#FAFAF9] p-4 text-sm text-[#44403C]">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#5A7D5A]" aria-hidden="true" />
                <p>No leak repairs were reported in the last 30 days. They appear here when technicians log them in the Field Toolkit.</p>
              </div>
            ) : (
              <ul className="space-y-2">
                {leakRepairs.alerts.map((log) => (
                  <li key={log.id} className="flex items-start gap-3 rounded-lg border border-[#E5E0DB] bg-[#FAFAF9] p-4 text-sm">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" aria-hidden="true" />
                    <div>
                      <p className="font-semibold text-[#1C1917]">{log.technicianName} · {log.amountKg} kg {log.refrigerantType}</p>
                      <p className="mt-0.5 text-xs text-[#57534E]">{log.clientName} · {new Date(log.timestamp).toLocaleDateString('en-ZW')}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="expiring-title" className={`${PANEL} p-6`}>
            <h2 id="expiring-title" className="mb-1 text-base font-semibold text-[#1C1917]">Certificates Expiring Soon</h2>
            <p className="mb-4 text-xs text-[#57534E]">Active technicians, within 90 days or already expired.</p>
            {expiring.length === 0 ? (
              <p className="rounded-lg border border-[#E5E0DB] bg-[#FAFAF9] p-3 text-sm text-[#44403C]">
                No certificates are due for renewal in the next 90 days.
              </p>
            ) : (
              <ul className="space-y-2">
                {expiring.map((row) => (
                  <li key={`${row.technicianId}-${row.certificate}`} className="flex items-center justify-between gap-3 rounded-lg border border-[#E5E0DB] bg-[#FAFAF9] p-3">
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-[#1C1917]">{row.technicianName}</span>
                      <span className="block truncate text-xs text-[#57534E]">{row.certificate}</span>
                    </span>
                    <span className={`shrink-0 rounded-full px-2 py-1 text-xs font-bold text-white ${row.daysLeft < 0 ? 'bg-red-700' : 'bg-[#B45309]'}`}>
                      {row.daysLeft < 0 ? `${Math.abs(row.daysLeft)} d overdue` : `${row.daysLeft} d left`}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      <AccidentSummary />
    </div>
  );
};

export default ComplianceDashboard;
