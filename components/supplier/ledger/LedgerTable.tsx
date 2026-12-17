'use client';

import { SearchX } from 'lucide-react';
import { Notice, PanelEmpty, PanelLoading, StatusPill } from '@/components/dashboard/DashboardCard';
import { Pager } from '@/components/ui/Pager';
import { Meta } from '@/components/ui/DetailList';
import { BTN_SECONDARY } from '@/components/supplier/styles';
import type { SupplierLedgerEntry } from '@/types/index';
import { COUNTERPARTY_LABELS, directionLabel, formatCurrency, formatDay } from './ledgerFormat';

export const LEDGER_PAGE_SIZE = 20;

export interface LedgerTableProps {
    entries: SupplierLedgerEntry[];
    total: number;
    loading: boolean;
    error: boolean;
    filtered: boolean;
    page: number;
    onPage: (page: number) => void;
    onOpen: (entry: SupplierLedgerEntry) => void;
    onClearFilters: () => void;
    onLogSale: () => void;
}

export function LedgerStatus({ entry }: { entry: SupplierLedgerEntry }) {
    return (
        <div className="flex flex-wrap gap-1.5">
            <StatusPill tone={entry.reportedToNou ? 'ok' : 'warning'}>NOU {entry.reportedToNou ? 'Filed' : 'Pending'}</StatusPill>
            {entry.direction === 'sale' && (
                <StatusPill tone={entry.clientReported ? 'neutral' : 'danger'}>Client {entry.clientReported ? 'Shared' : 'Pending'}</StatusPill>
            )}
        </div>
    );
}

export default function LedgerTable({ entries, total, loading, error, filtered, page, onPage, onOpen, onClearFilters, onLogSale }: LedgerTableProps) {
    if (loading) return <div className="p-4"><PanelLoading label="Loading the ledger" className="h-40" /></div>;
    if (error) return <div className="p-4"><Notice tone="danger" role="alert">Could not load the ledger. Reload the page to try again.</Notice></div>;
    if (total === 0) {
        return (
            <>
                <PanelEmpty icon={SearchX}>
                    {filtered ? 'No ledger entries match the current filters.' : 'No ledger entries yet. Log your first sale or purchase to start your record.'}
                </PanelEmpty>
                <div className="flex justify-center pb-6">
                    {filtered
                        ? <button type="button" onClick={onClearFilters} className={BTN_SECONDARY}>Clear Filters</button>
                        : <button type="button" onClick={onLogSale} className={BTN_SECONDARY}>Log a Sale</button>}
                </div>
            </>
        );
    }

    return (
        <>
            <div className="overflow-x-auto">
                <table className="w-full min-w-[860px] text-left text-sm">
                    <caption className="sr-only">Ledger entries matching the filters. Select a row to see every field.</caption>
                    <thead className="border-b border-[#E5E0DB] bg-[#FAFAF9] text-xs font-semibold text-[#57534E]">
                        <tr>
                            <th scope="col" className="px-5 py-2.5">Date</th>
                            <th scope="col" className="px-3 py-2.5">Type</th>
                            <th scope="col" className="px-3 py-2.5">Buyer Or Source</th>
                            <th scope="col" className="px-3 py-2.5">Refrigerant</th>
                            <th scope="col" className="px-3 py-2.5 text-right">Quantity</th>
                            <th scope="col" className="px-3 py-2.5 text-right">Value</th>
                            <th scope="col" className="px-5 py-2.5">Status</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5E0DB]">
                        {entries.map((entry) => (
                            <tr key={entry.id} onClick={() => onOpen(entry)} className="cursor-pointer align-middle hover:bg-[#FAFAF9]">
                                <td className="whitespace-nowrap px-5 py-2.5">
                                    <button
                                        type="button"
                                        onClick={(event) => { event.stopPropagation(); onOpen(entry); }}
                                        aria-label={`Open entry for invoice ${entry.invoiceNumber}`}
                                        className="min-h-9 rounded-sm font-mono text-[13px] text-[#1C1917] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309]"
                                    >
                                        {formatDay(entry.transactionDate)}
                                    </button>
                                </td>
                                <td className="px-3 py-2.5 text-[#44403C]">{directionLabel(entry.direction)}</td>
                                <td className="px-3 py-2.5">
                                    <p className="font-semibold text-[#1C1917]">{entry.counterpartyName}</p>
                                    {entry.technicianRegistrationNumber
                                        ? <Meta>{entry.technicianRegistrationNumber}</Meta>
                                        : <p className="text-xs text-[#57534E]">{COUNTERPARTY_LABELS[entry.counterpartyType]}</p>}
                                </td>
                                <td className="px-3 py-2.5 font-mono text-[13px] text-[#44403C]">{entry.refrigerant}</td>
                                <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono text-[13px] tabular-nums text-[#1C1917]">{entry.quantityKg} kg</td>
                                <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono text-[13px] tabular-nums text-[#1C1917]">{formatCurrency(entry.totalValueUsd)}</td>
                                <td className="px-5 py-2.5"><LedgerStatus entry={entry} /></td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <Pager page={page} pageSize={LEDGER_PAGE_SIZE} total={total} onPage={onPage} />
        </>
    );
}
