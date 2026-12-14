// Formatting and labels shared by the supplier ledger table, drawer, filters and the Log a Sale flow.

import type { SupplierLedgerDirection, SupplierLedgerEntry } from '@/types/index';

/** "13 Dec 2026". Ledger dates are stored at noon UTC, so they are read in UTC to keep the day stable. */
export function formatDay(value: string): string {
    return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(value));
}

export function formatCurrency(value: number, digits = 0): string {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: digits, minimumFractionDigits: digits }).format(value);
}

export function directionLabel(value: SupplierLedgerDirection): string {
    return value === 'purchase' ? 'Purchase' : 'Sale';
}

export const COUNTERPARTY_LABELS: Record<SupplierLedgerEntry['counterpartyType'], string> = {
    importer: 'Importer',
    distributor: 'Distributor',
    technician: 'Technician',
    contractor: 'Contractor',
    retailer: 'Retailer',
    'cold-chain-client': 'Cold Chain Client',
};

export type ReportStatusFilter = 'all' | 'pending-nou' | 'pending-client' | 'fully-reported';

export function matchesReportStatus(entry: SupplierLedgerEntry, filter: ReportStatusFilter): boolean {
    if (filter === 'all') return true;
    if (filter === 'pending-nou') return !entry.reportedToNou;
    if (filter === 'pending-client') return !entry.clientReported;
    return entry.reportedToNou && entry.clientReported;
}
