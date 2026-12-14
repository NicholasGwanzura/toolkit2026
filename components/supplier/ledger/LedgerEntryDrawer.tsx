'use client';

import { Drawer } from '@/components/ui/Drawer';
import { DetailList } from '@/components/ui/DetailList';
import { Notice } from '@/components/dashboard/DashboardCard';
import { BTN_PRIMARY } from '@/components/supplier/styles';
import type { SupplierLedgerEntry } from '@/types/index';
import { LedgerStatus } from './LedgerTable';
import { COUNTERPARTY_LABELS, directionLabel, formatCurrency, formatDay } from './ledgerFormat';

export interface LedgerEntryDrawerProps {
    entry: SupplierLedgerEntry | null;
    onClose: () => void;
    onMarkFiled: (entry: SupplierLedgerEntry) => void;
    filing: boolean;
    filingError: string;
}

export default function LedgerEntryDrawer({ entry, onClose, onMarkFiled, filing, filingError }: LedgerEntryDrawerProps) {
    return (
        <Drawer
            open={entry !== null}
            onClose={onClose}
            title={entry ? `${directionLabel(entry.direction)} ${entry.invoiceNumber}` : 'Ledger Entry'}
            description={entry ? <LedgerStatus entry={entry} /> : undefined}
            size="md"
            footer={entry && (
                <div className="space-y-3">
                    {filingError && <Notice tone="danger" role="alert">{filingError}</Notice>}
                    {entry.reportedToNou ? (
                        <p className="text-sm text-[#57534E]">This entry is filed with the NOU. It can no longer be changed here.</p>
                    ) : (
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <p className="text-sm text-[#57534E]">Mark it as filed once you have sent the report.</p>
                            <button
                                type="button"
                                onClick={() => onMarkFiled(entry)}
                                disabled={filing}
                                aria-label={`Mark invoice ${entry.invoiceNumber} as filed`}
                                className={BTN_PRIMARY}
                            >
                                {filing ? 'Saving…' : 'Mark As Filed'}
                            </button>
                        </div>
                    )}
                </div>
            )}
        >
            {entry && (
                <DetailList
                    items={[
                        { label: 'Date', value: formatDay(entry.transactionDate), mono: true },
                        { label: 'Reference Month', value: entry.referenceMonth, mono: true },
                        { label: 'Type', value: directionLabel(entry.direction) },
                        { label: 'Invoice Number', value: entry.invoiceNumber, mono: true },
                        { label: entry.direction === 'sale' ? 'Buyer' : 'Bought From', value: entry.counterpartyName },
                        { label: 'Registration Number', value: entry.technicianRegistrationNumber ?? 'Not applicable', mono: Boolean(entry.technicianRegistrationNumber) },
                        { label: 'Company', value: entry.counterpartyCompany ?? 'Not stated' },
                        { label: 'Counterparty Type', value: COUNTERPARTY_LABELS[entry.counterpartyType] },
                        { label: 'Province', value: entry.province || 'Not stated' },
                        { label: 'Refrigerant', value: entry.refrigerant, mono: true },
                        { label: 'Quantity', value: `${entry.quantityKg} kg`, mono: true },
                        { label: 'Unit Price', value: `${formatCurrency(entry.unitPriceUsd, 2)} per kg`, mono: true },
                        { label: 'Total Value', value: formatCurrency(entry.totalValueUsd, 2), mono: true },
                        { label: 'Filed To NOU', value: entry.reportedToNou ? 'Filed' : 'Pending' },
                        { label: 'Shared With Client', value: entry.direction === 'sale' ? (entry.clientReported ? 'Shared' : 'Pending') : 'Not applicable' },
                        { label: 'Notes', value: entry.notes ?? 'None' },
                        { label: 'Entry ID', value: entry.id, mono: true },
                    ]}
                />
            )}
        </Drawer>
    );
}
