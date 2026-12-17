'use client';

import { useState } from 'react';
import {
  RefreshCcw,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  Database,
  Search,
  Loader2,
} from 'lucide-react';
import { useWhatGasSyncStatus, triggerWhatGasSync, useRefrigerants } from '@/lib/api';
import { whatGasCatalogueStale } from '@/lib/whatgas/freshness';
import { refrigerantLabel } from '@/components/RefrigerantAutocomplete';
import type { WhatGasSyncLog } from '@/types/index';
import { controlClass } from '@/components/ui/field-styles';
import { BADGE_SIZE } from '@/components/ui/compact';

const STATUS_STYLES: Record<WhatGasSyncLog['status'], string> = {
  running: 'bg-[#F5F5F4] text-[#44403C] border-[#E5E0DB]',
  success: 'bg-[#EEF3EE] text-[#2F4A2F] border-[#5A7D5A]/30',
  partial: 'bg-amber-50 text-amber-700 border-amber-200',
  failed: 'bg-red-50 text-red-700 border-red-200',
};

const STATUS_ICONS: Record<WhatGasSyncLog['status'], typeof CheckCircle2> = {
  running: Clock,
  success: CheckCircle2,
  partial: AlertTriangle,
  failed: XCircle,
};

function formatDateTime(value: string | null) {
  if (!value) return '—';
  return new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}

type FilterKey = 'isHFC' | 'isHCFC' | 'isCFC' | 'isSingle' | 'highGwp' | 'isODP' | 'kigali' | 'montreal';

const FILTER_CHIPS: { key: FilterKey; label: string; value: boolean }[] = [
  { key: 'isHFC', label: 'HFC', value: true },
  { key: 'isHCFC', label: 'HCFC', value: true },
  { key: 'isCFC', label: 'CFC', value: true },
  { key: 'isSingle', label: 'Blend', value: false },
  { key: 'isSingle', label: 'Single Component', value: true },
  { key: 'highGwp', label: 'High GWP', value: true },
  { key: 'isODP', label: 'ODP', value: true },
  { key: 'kigali', label: 'Kigali Controlled', value: true },
  { key: 'montreal', label: 'Montreal Controlled', value: true },
];

export default function AdminRefrigerantsPage() {
  const { data: syncStatus, isLoading: syncLoading } = useWhatGasSyncStatus();
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeFilters, setActiveFilters] = useState<Partial<Record<FilterKey, boolean>>>({});
  const [page, setPage] = useState(1);

  const { data: refrigerantsData, isLoading: refrigerantsLoading } = useRefrigerants({
    q: searchTerm || undefined,
    page,
    pageSize: 25,
    ...activeFilters,
  });

  const handleSyncNow = async () => {
    setSyncing(true);
    setSyncMessage(null);
    try {
      const result = await triggerWhatGasSync();
      setSyncMessage(`Sync ${result.status}. Statistics updated below.`);
    } catch (err) {
      setSyncMessage(err instanceof Error ? err.message : 'Sync failed to start.');
    } finally {
      setSyncing(false);
    }
  };

  const toggleFilter = (chip: { key: FilterKey; value: boolean }) => {
    setPage(1);
    setActiveFilters((prev) => {
      const isActive = prev[chip.key] === chip.value;
      const next = { ...prev };
      delete next[chip.key];
      if (!isActive) next[chip.key] = chip.value;
      return next;
    });
  };

  const lastSync = syncStatus?.lastSuccessfulSync ?? null;
  const logs = syncStatus?.logs ?? [];
  const failedImports = logs.flatMap((l) => l.failures.map((f) => ({ ...f, logId: l.id, startedAt: l.startedAt })));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#1C1917]">Refrigerant Sync</h1>
          <p className="mt-1 text-[#78716C]">
            UNEP OzonAction (WhatGas and the Gas Card) is the authoritative source for refrigerant reference data.
          </p>
        </div>
        <div className="flex gap-3">
          <a
            href="/admin/refrigerant-analytics"
            className="rounded-lg inline-flex items-center gap-2 border border-[#E5E0DB] bg-white px-4 py-2.5 text-sm font-semibold text-[#44403C] transition hover:bg-[#FAFAF9]"
          >
            View Analytics
          </a>
          <button
            onClick={handleSyncNow}
            disabled={syncing}
            className="inline-flex items-center gap-2 bg-[#B45309] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#92400E] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {syncing ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCcw className="h-4 w-4" />}
            {syncing ? 'Syncing…' : 'Sync Now'}
          </button>
        </div>
      </div>

      {syncMessage && (
        <div className="border border-[#E5E0DB] bg-[#F5F5F4] px-4 py-3 text-sm font-medium text-[#44403C]">
          {syncMessage}
        </div>
      )}

      {!syncLoading && whatGasCatalogueStale(lastSync?.finishedAt, new Date()) && (
        <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900">
          The catalogue has not updated from UNEP OzonAction in over a day. It updates itself daily and retries hourly. Choose Sync Now to try straight away, and check Sync History below if it fails.
        </p>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-lg border border-[#E5E0DB] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-[#78716C]">Total Refrigerants</p>
            <span className="bg-[#F5F5F4] p-2 text-[#5A7D5A]"><Database className="h-4 w-4" /></span>
          </div>
          <p className="mt-3 text-3xl font-bold text-[#1C1917]">{syncStatus?.totalRefrigerants ?? '—'}</p>
        </div>
        <div className="rounded-lg border border-[#E5E0DB] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-[#78716C]">Last Successful Sync</p>
            <span className="bg-[#EEF3EE] p-2 text-[#5A7D5A]"><CheckCircle2 className="h-4 w-4" /></span>
          </div>
          <p className="mt-3 text-base font-bold text-[#1C1917]">{formatDateTime(lastSync?.finishedAt ?? null)}</p>
          <p className="text-xs text-[#78716C]">{lastSync?.syncType ?? 'No sync yet'}</p>
        </div>
        <div className="rounded-lg border border-[#E5E0DB] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-[#78716C]">Last Sync Created / Updated</p>
            <span className="bg-amber-50 p-2 text-amber-600"><RefreshCcw className="h-4 w-4" /></span>
          </div>
          <p className="mt-3 text-base font-bold text-[#1C1917]">
            {lastSync ? `${lastSync.createdRecords} new / ${lastSync.updatedRecords} updated` : '—'}
          </p>
        </div>
        <div className="rounded-lg border border-[#E5E0DB] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-[#78716C]">Failed Imports (last sync)</p>
            <span className="bg-red-50 p-2 text-red-600"><AlertTriangle className="h-4 w-4" /></span>
          </div>
          <p className="mt-3 text-3xl font-bold text-[#1C1917]">{logs[0]?.failedRecords ?? 0}</p>
        </div>
      </div>

      {/* Sync history */}
      <div className="rounded-lg border border-[#E5E0DB] bg-white shadow-sm">
        <div className="border-b border-[#E5E0DB] px-5 py-4">
          <h2 className="text-lg font-bold text-[#1C1917]">Sync History</h2>
          <p className="text-sm text-[#78716C]">Manual, daily-incremental, and weekly-full sync runs.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[#E5E0DB]">
            <thead className="bg-[#FAFAF9]">
              <tr>
                <th className="px-5 py-3 text-left text-xs font-semibold text-[#78716C]">Status</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-[#78716C]">Type</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-[#78716C]">Started</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-[#78716C]">Duration</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-[#78716C]">Total / Created / Updated / Failed</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-[#78716C]">Triggered By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E0DB] bg-white">
              {syncLoading && (
                <tr><td colSpan={6} className="px-5 py-8 text-center text-sm text-[#78716C]">Loading sync history…</td></tr>
              )}
              {!syncLoading && logs.length === 0 && (
                <tr><td colSpan={6} className="px-5 py-8 text-center text-sm text-[#78716C]">No syncs have run yet. Click &ldquo;Sync Now&rdquo; to populate the registry.</td></tr>
              )}
              {logs.map((log) => {
                const Icon = STATUS_ICONS[log.status];
                return (
                  <tr key={log.id} className="hover:bg-[#FAFAF9]/80">
                    <td className="px-5 py-3">
                      <span className={`${BADGE_SIZE} gap-1.5 ${STATUS_STYLES[log.status]}`}>
                        <Icon className="h-3.5 w-3.5" /> {log.status}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-sm text-[#44403C]">{log.syncType}</td>
                    <td className="px-5 py-3 text-sm text-[#78716C]">{formatDateTime(log.startedAt)}</td>
                    <td className="px-5 py-3 text-sm text-[#78716C]">{log.durationMs ? `${(log.durationMs / 1000).toFixed(1)}s` : '—'}</td>
                    <td className="px-5 py-3 text-sm text-[#44403C]">
                      {log.totalRecords} / {log.createdRecords} / {log.updatedRecords} / {log.failedRecords}
                    </td>
                    <td className="px-5 py-3 text-sm text-[#78716C]">{log.triggeredBy ?? '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Failed imports */}
      {failedImports.length > 0 && (
        <div className="border border-red-200 bg-white shadow-sm">
          <div className="border-b border-red-100 bg-red-50 px-5 py-4">
            <h2 className="text-lg font-bold text-red-900">Failed Imports</h2>
            <p className="text-sm text-red-700">Records that failed Zod validation during the most recent syncs.</p>
          </div>
          <ul className="divide-y divide-[#E5E0DB]">
            {failedImports.slice(0, 25).map((f, i) => (
              <li key={`${f.logId}-${i}`} className="px-5 py-3 text-sm">
                <span className="font-mono text-xs text-[#78716C]">id: {String(f.id ?? 'unknown')}</span>
                <p className="text-[#44403C]">{f.error}</p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Search & filter registry */}
      <div className="rounded-lg border border-[#E5E0DB] bg-white p-5 shadow-sm">
        <div className="relative mb-4">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A8A29E]" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setPage(1);
            }}
            placeholder="Search synced refrigerants…"
            aria-label="Search synced refrigerants"
            className={controlClass('input', { className: 'pl-10 pr-4' })}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {FILTER_CHIPS.map((chip) => {
            const active = activeFilters[chip.key] === chip.value;
            return (
              <button
                key={`${chip.key}-${chip.label}`}
                onClick={() => toggleFilter(chip)}
                aria-pressed={active}
                className={`px-3 py-1.5 text-xs font-semibold border transition-colors ${
                  active ? 'border-[#D97706] bg-[#D97706]/10 text-[#D97706]' : 'border-[#E5E0DB] text-[#57534E] hover:border-[#D6D3D1]'
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-[#E5E0DB] bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[#E5E0DB]">
            <thead className="bg-[#FAFAF9]">
              <tr>
                <th className="px-5 py-3 text-left text-xs font-semibold text-[#78716C]">Refrigerant</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-[#78716C]">Chemical Type</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-[#78716C]">GWP</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-[#78716C]">ODP</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-[#78716C]">Classification</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E0DB] bg-white">
              {refrigerantsLoading && (
                <tr><td colSpan={5} className="px-5 py-8 text-center text-sm text-[#78716C]">Loading…</td></tr>
              )}
              {!refrigerantsLoading && (refrigerantsData?.data.length ?? 0) === 0 && (
                <tr><td colSpan={5} className="px-5 py-8 text-center text-sm text-[#78716C]">No refrigerants match the current filters.</td></tr>
              )}
              {refrigerantsData?.data.map((r) => (
                <tr key={r.id} className="hover:bg-[#FAFAF9]/80">
                  <td className="px-5 py-3">
                    <a href={`/refrigerants/${r.id}`} className="font-semibold text-[#1C1917] hover:text-[#D97706]">
                      {refrigerantLabel(r)}
                    </a>
                    <p className="text-xs text-[#78716C]">{r.odsName}</p>
                  </td>
                  <td className="px-5 py-3 text-sm text-[#57534E]">{r.chemicalType || '—'}</td>
                  <td className="px-5 py-3 text-sm text-[#57534E]">{r.gwp || '—'}</td>
                  <td className="px-5 py-3 text-sm text-[#57534E]">{r.odp || '—'}</td>
                  <td className="px-5 py-3">
                    <div className="flex flex-wrap gap-1">
                      {r.isHFC && <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-[#F5F5F4] text-[#44403C]">HFC</span>}
                      {r.isHCFC && <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-[#F5F5F4] text-[#44403C]">HCFC</span>}
                      {r.isCFC && <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-red-50 text-red-700">CFC</span>}
                      {!r.isSingle && <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-[#F5F5F4] text-[#57534E]">Blend</span>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {refrigerantsData && refrigerantsData.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-[#E5E0DB] px-5 py-3 text-sm text-[#78716C]">
            <span>Page {refrigerantsData.page} of {refrigerantsData.totalPages} ({refrigerantsData.total} total)</span>
            <div className="flex gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="rounded-lg border border-[#E5E0DB] px-3 py-1.5 text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <button
                onClick={() => setPage((p) => Math.min(refrigerantsData.totalPages, p + 1))}
                disabled={page >= refrigerantsData.totalPages}
                className="rounded-lg border border-[#E5E0DB] px-3 py-1.5 text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
