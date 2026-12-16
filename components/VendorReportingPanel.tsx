'use client';

import { useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Download, Plus } from 'lucide-react';
import { useSupplierLedger, markLedgerEntryFiled } from '@/lib/api';
import { ledgerTotals } from '@/lib/ledger-form';
import type { SupplierLedgerDirection, SupplierLedgerEntry, SupplierRegistration } from '@/types/index';
import type { UserSession } from '@/lib/auth';
import { Panel, StatTile } from '@/components/dashboard/DashboardCard';
import { Input, Select, SearchInput } from '@/components/ui/Field';
import { useToast } from '@/components/ui/Toast';
import { useConfirm } from '@/components/admin/useConfirm';
import { BTN_PRIMARY, BTN_SECONDARY } from '@/components/supplier/styles';
import LogSaleFlow from '@/components/supplier/ledger/LogSaleFlow';
import LedgerTable, { LEDGER_PAGE_SIZE } from '@/components/supplier/ledger/LedgerTable';
import LedgerEntryDrawer from '@/components/supplier/ledger/LedgerEntryDrawer';
import {
    directionLabel,
    formatCurrency,
    formatDay,
    matchesReportStatus,
    type ReportStatusFilter,
} from '@/components/supplier/ledger/ledgerFormat';

export default function VendorReportingPanel({
    session,
    application,
}: {
    session: UserSession;
    application?: SupplierRegistration;
}) {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { success } = useToast();
    const { confirm, dialog: confirmDialog } = useConfirm();

    const [search, setSearch] = useState('');
    const [directionFilter, setDirectionFilter] = useState<'all' | SupplierLedgerDirection>('all');
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');
    const [refrigerantFilter, setRefrigerantFilter] = useState('all');
    const [statusFilter, setStatusFilter] = useState<ReportStatusFilter>('all');
    const [page, setPage] = useState(1);
    const [openId, setOpenId] = useState<string | null>(null);
    const [filingId, setFilingId] = useState<string | null>(null);
    const [filingError, setFilingError] = useState('');
    const [flowOpen, setFlowOpen] = useState(false);

    // The flow opens from the URL (?logSale=1), which is how the page header button and Verify Buyer reach it.
    const flowFromUrl = searchParams.get('logSale') === '1';
    const buyerFromUrl = searchParams.get('buyer');
    const showFlow = flowOpen || flowFromUrl;
    const closeFlow = () => {
        setFlowOpen(false);
        if (flowFromUrl) router.replace('/suppliers', { scroll: false });
    };

    const { data: allEntries = [], isLoading, error: loadError } = useSupplierLedger();

    const supplierEntries = useMemo(
        () => allEntries
            .filter(entry => entry.supplierEmail === session.email)
            .sort((a, b) => b.transactionDate.localeCompare(a.transactionDate)),
        [allEntries, session.email],
    );

    const filteredEntries = useMemo(() => {
        const searchValue = search.trim().toLowerCase();
        return supplierEntries.filter((entry) => {
            const day = entry.transactionDate.slice(0, 10);
            const matchesSearch =
                !searchValue ||
                [
                    entry.counterpartyName,
                    entry.counterpartyCompany ?? '',
                    entry.technicianRegistrationNumber ?? '',
                    entry.refrigerant,
                    entry.invoiceNumber,
                    entry.province,
                    entry.notes ?? '',
                ]
                    .join(' ')
                    .toLowerCase()
                    .includes(searchValue);
            return (
                matchesSearch &&
                (directionFilter === 'all' || entry.direction === directionFilter) &&
                (!dateFrom || day >= dateFrom) &&
                (!dateTo || day <= dateTo) &&
                (refrigerantFilter === 'all' || entry.refrigerant === refrigerantFilter) &&
                matchesReportStatus(entry, statusFilter)
            );
        });
    }, [dateFrom, dateTo, directionFilter, refrigerantFilter, search, statusFilter, supplierEntries]);

    const uniqueRefrigerants = useMemo(
        () => Array.from(new Set(supplierEntries.map(entry => entry.refrigerant))).sort(),
        [supplierEntries],
    );
    const refrigerantOptions = useMemo(
        () => Array.from(new Set([...(application?.refrigerantsSupplied ?? []), ...uniqueRefrigerants, 'R-290'])).filter(Boolean),
        [application, uniqueRefrigerants],
    );

    const totals = useMemo(() => ledgerTotals(filteredEntries), [filteredEntries]);
    const hasFilters = Boolean(search.trim()) || directionFilter !== 'all' || Boolean(dateFrom) || Boolean(dateTo) || refrigerantFilter !== 'all' || statusFilter !== 'all';
    const rangeLabel = dateFrom || dateTo
        ? `${dateFrom ? formatDay(`${dateFrom}T12:00:00.000Z`) : 'Start'} to ${dateTo ? formatDay(`${dateTo}T12:00:00.000Z`) : 'today'}`
        : 'All dates';

    const lastPage = Math.max(1, Math.ceil(filteredEntries.length / LEDGER_PAGE_SIZE));
    const currentPage = Math.min(page, lastPage);
    const pageEntries = filteredEntries.slice((currentPage - 1) * LEDGER_PAGE_SIZE, currentPage * LEDGER_PAGE_SIZE);
    const openEntry = supplierEntries.find(entry => entry.id === openId) ?? null;

    /** Wrap a filter setter so changing a filter returns to page 1. */
    const filter = <T,>(setter: (value: T) => void) => (value: T) => { setter(value); setPage(1); };
    const clearFilters = () => {
        setSearch('');
        setDirectionFilter('all');
        setDateFrom('');
        setDateTo('');
        setRefrigerantFilter('all');
        setStatusFilter('all');
        setPage(1);
    };

    const supplierName =
        application?.tradingName ||
        application?.companyName ||
        supplierEntries[0]?.supplierName ||
        session.name;

    const markFiled = async (entry: SupplierLedgerEntry) => {
        const ok = await confirm({
            title: 'Mark This Invoice As Filed?',
            description: `Invoice ${entry.invoiceNumber} will be marked as filed with the NOU. Only do this once you have sent it. It cannot be undone here.`,
            confirmLabel: 'Mark As Filed',
        });
        if (!ok) return;
        setFilingId(entry.id);
        setFilingError('');
        try {
            await markLedgerEntryFiled(entry.id);
        } catch (err) {
            setFilingError(`Invoice ${entry.invoiceNumber} was not marked as filed. ${err instanceof Error ? err.message : ''}`);
        } finally {
            setFilingId(null);
        }
    };

    const exportPdf = async () => {
        const { jsPDF } = await import('jspdf');
        const { default: autoTable } = await import('jspdf-autotable');
        const doc = new jsPDF({ orientation: 'landscape' });

        doc.setFontSize(18);
        doc.text(`${supplierName} Refrigerant Ledger`, 14, 18);
        doc.setFontSize(10);
        doc.text(`Region: ${session.region}`, 14, 26);
        doc.text(`Filters: ${rangeLabel} | ${directionFilter === 'all' ? 'All directions' : directionLabel(directionFilter)} | ${refrigerantFilter === 'all' ? 'All refrigerants' : refrigerantFilter}`, 14, 32);
        doc.text(`Reporting: ${statusFilter.replace('-', ' ')} | Generated: ${new Date().toLocaleString('en-GB')}`, 14, 38);

        doc.setFontSize(11);
        doc.text(
            `Purchased ${totals.purchasedKg} kg | Sold ${totals.soldKg} kg | Pending NOU ${totals.pendingNou} | Pending Client ${totals.pendingClient} | Sales ${formatCurrency(totals.salesValue)} | Purchases ${formatCurrency(totals.purchaseValue)}`,
            14,
            47
        );

        autoTable(doc, {
            startY: 54,
            head: [['Date', 'Type', 'Counterparty', 'Province', 'Refrigerant', 'Kg', 'Value', 'NOU', 'Client', 'Invoice']],
            body: filteredEntries.map(entry => [
                formatDay(entry.transactionDate),
                directionLabel(entry.direction),
                entry.counterpartyCompany
                    ? `${entry.counterpartyName} / ${entry.counterpartyCompany}`
                    : entry.counterpartyName,
                entry.province,
                entry.refrigerant,
                entry.quantityKg,
                formatCurrency(entry.totalValueUsd),
                entry.reportedToNou ? 'Filed' : 'Pending',
                entry.clientReported ? 'Shared' : 'Pending',
                entry.invoiceNumber,
            ]),
            styles: { fontSize: 9, cellPadding: 2.5 },
            headStyles: { fillColor: [44, 36, 32] },
        });

        doc.save(`vendor-ledger-${dateFrom || 'start'}-to-${dateTo || 'today'}.pdf`);
    };

    const tiles = [
        { label: 'Inventory Balance', value: `${totals.balanceKg.toLocaleString()} kg`, note: 'Purchased minus sold' },
        { label: 'Purchased', value: `${totals.purchasedKg.toLocaleString()} kg`, note: 'Inbound stock from suppliers' },
        { label: 'Sold', value: `${totals.soldKg.toLocaleString()} kg`, note: 'Outbound sales to clients' },
        { label: 'Active Clients', value: String(totals.activeClients), note: 'Distinct buyers in these entries' },
        { label: 'Sales Value', value: formatCurrency(totals.salesValue), note: 'Money in from sales' },
        { label: 'Purchases Value', value: formatCurrency(totals.purchaseValue), note: 'Money out on stock' },
        { label: 'Pending NOU', value: String(totals.pendingNou), note: 'Entries not yet filed', attention: totals.pendingNou > 0 },
        { label: 'Pending Client', value: String(totals.pendingClient), note: 'Not yet shared with the buyer', attention: totals.pendingClient > 0 },
    ];

    return (
        <div className="space-y-6">
            {confirmDialog}

            <section aria-label="Ledger figures" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {tiles.map(tile => <StatTile key={tile.label} label={tile.label} value={tile.value} note={tile.note} attention={tile.attention} />)}
            </section>

            <Panel
                title="Refrigerant Ledger"
                subtitle="What you buy, what you sell and what is still to be filed to the NOU. The filters also control the exported PDF."
                headingLevel={3}
            >
                <div className="space-y-3 border-b border-[#E5E0DB] p-4 sm:px-6">
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                        <div className="sm:col-span-2 lg:col-span-5">
                            <SearchInput
                                label="Search the ledger"
                                value={search}
                                onChange={filter(setSearch)}
                                placeholder="Search buyer, registration number, invoice or refrigerant"
                            />
                        </div>
                        <Select label="Refrigerant" value={refrigerantFilter} onChange={(event) => filter(setRefrigerantFilter)(event.target.value)}>
                            <option value="all">All Refrigerants</option>
                            {uniqueRefrigerants.map(refrigerant => <option key={refrigerant} value={refrigerant}>{refrigerant}</option>)}
                        </Select>
                        <Select label="Type" value={directionFilter} onChange={(event) => filter(setDirectionFilter)(event.target.value as 'all' | SupplierLedgerDirection)}>
                            <option value="all">Sales And Purchases</option>
                            <option value="sale">Sales</option>
                            <option value="purchase">Purchases</option>
                        </Select>
                        <Select label="Reporting" value={statusFilter} onChange={(event) => filter(setStatusFilter)(event.target.value as ReportStatusFilter)}>
                            <option value="all">All Reporting</option>
                            <option value="pending-nou">Pending NOU</option>
                            <option value="pending-client">Pending Client</option>
                            <option value="fully-reported">Fully Reported</option>
                        </Select>
                        <div className="grid grid-cols-2 gap-3 sm:col-span-2">
                            <Input label="From" type="date" mono value={dateFrom} max={dateTo || undefined} onChange={(event) => filter(setDateFrom)(event.target.value)} />
                            <Input label="To" type="date" mono value={dateTo} min={dateFrom || undefined} onChange={(event) => filter(setDateTo)(event.target.value)} />
                        </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <p className="text-sm text-[#57534E]" role="status">
                            <span className="font-mono">{filteredEntries.length}</span> of <span className="font-mono">{supplierEntries.length}</span> entries
                            {hasFilters && (
                                <> · <button type="button" onClick={clearFilters} className="font-semibold text-[#B45309] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309]">Clear Filters</button></>
                            )}
                        </p>
                        <div className="flex flex-wrap gap-3">
                            <button type="button" onClick={exportPdf} disabled={filteredEntries.length === 0} className={BTN_SECONDARY}>
                                <Download className="h-4 w-4" aria-hidden="true" />
                                Export Filtered PDF
                            </button>
                            <button type="button" onClick={() => setFlowOpen(true)} className={BTN_PRIMARY}>
                                <Plus className="h-4 w-4" aria-hidden="true" />
                                Log a Sale
                            </button>
                        </div>
                    </div>
                </div>

                <LedgerTable
                    entries={pageEntries}
                    total={filteredEntries.length}
                    loading={isLoading}
                    error={Boolean(loadError)}
                    filtered={hasFilters}
                    page={currentPage}
                    onPage={setPage}
                    onOpen={(entry) => { setFilingError(''); setOpenId(entry.id); }}
                    onClearFilters={clearFilters}
                    onLogSale={() => setFlowOpen(true)}
                />
            </Panel>

            <LedgerEntryDrawer
                entry={openEntry}
                onClose={() => setOpenId(null)}
                onMarkFiled={markFiled}
                filing={filingId === openEntry?.id}
                filingError={filingError}
            />

            {showFlow && (
                <LogSaleFlow
                    session={session}
                    application={application}
                    supplierName={supplierName}
                    refrigerantOptions={refrigerantOptions}
                    initialBuyer={buyerFromUrl}
                    onClose={closeFlow}
                    onSaved={(message) => { closeFlow(); success(message); }}
                />
            )}
        </div>
    );
}
