'use client';

import { useMemo, useState } from 'react';
import {
    ArrowDownLeft,
    ArrowUpRight,
    Building2,
    Download,
    FileText,
    Filter,
    PackageCheck,
    Search,
    Truck,
} from 'lucide-react';
import { useSupplierLedger, createLedgerEntry, markLedgerEntryFiled, useTechnicians } from '@/lib/api';
import { ZIMBABWE_PROVINCES } from '@/constants/registry';
import { ledgerFormErrors, ledgerTotals, type LedgerFormErrors } from '@/lib/ledger-form';
import type { SupplierLedgerDirection, SupplierLedgerEntry, SupplierRegistration } from '@/types/index';
import type { UserSession } from '@/lib/auth';

type ReportStatusFilter = 'all' | 'pending-nou' | 'pending-client' | 'fully-reported';
type SaleFormState = {
    direction: SupplierLedgerDirection;
    technicianId: string;
    sourceName: string;
    sourceType: 'importer' | 'distributor' | 'retailer';
    sourceProvince: string;
    refrigerant: string;
    quantityKg: string;
    unitPriceUsd: string;
    transactionDate: string;
    invoiceNumber: string;
    reportedToNou: boolean;
    clientReported: boolean;
    notes: string;
};

function formatDate(value: string) {
    return new Intl.DateTimeFormat('en-ZW', {
        dateStyle: 'medium',
    }).format(new Date(value));
}

function formatMonth(value: string) {
    return new Intl.DateTimeFormat('en-ZW', {
        month: 'long',
        year: 'numeric',
    }).format(new Date(`${value}-01T00:00:00.000Z`));
}

function formatCurrency(value: number) {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        maximumFractionDigits: 0,
    }).format(value);
}

function directionLabel(value: SupplierLedgerDirection) {
    return value === 'purchase' ? 'Purchase' : 'Sale';
}

function getStatusMatch(entry: SupplierLedgerEntry, filter: ReportStatusFilter) {
    if (filter === 'all') return true;
    if (filter === 'pending-nou') return !entry.reportedToNou;
    if (filter === 'pending-client') return !entry.clientReported;
    return entry.reportedToNou && entry.clientReported;
}

const INPUT = 'w-full rounded-xl border border-gray-200 bg-white px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500 aria-[invalid=true]:border-rose-500';

const COUNTERPARTY_LABELS: Record<SupplierLedgerEntry['counterpartyType'], string> = {
    importer: 'Importer',
    distributor: 'Distributor',
    technician: 'Technician',
    contractor: 'Contractor',
    retailer: 'Retailer',
    'cold-chain-client': 'Cold chain client',
};

function invalid(name: keyof LedgerFormErrors, errors: LedgerFormErrors) {
    return errors[name] ? { 'aria-invalid': true, 'aria-describedby': `ledger-${name}-error` } : {};
}

function FieldError({ name, errors }: { name: keyof LedgerFormErrors; errors: LedgerFormErrors }) {
    return errors[name] ? <p id={`ledger-${name}-error`} className="text-xs text-rose-700">{errors[name]}</p> : null;
}

function Field({ name, label, errors, children }: { name: string; label: string; errors: LedgerFormErrors; children: React.ReactNode }) {
    return (
        <div className="space-y-2 text-sm">
            <label htmlFor={`ledger-${name}`} className="block font-semibold text-gray-700">{label}</label>
            {children}
            <FieldError name={name as keyof LedgerFormErrors} errors={errors} />
        </div>
    );
}

export default function VendorReportingPanel({
    session,
    application,
}: {
    session: UserSession;
    application?: SupplierRegistration;
}) {
    const [search, setSearch] = useState('');
    const [directionFilter, setDirectionFilter] = useState<'all' | SupplierLedgerDirection>('all');
    const [monthFilter, setMonthFilter] = useState('all');
    const [refrigerantFilter, setRefrigerantFilter] = useState('all');
    const [statusFilter, setStatusFilter] = useState<ReportStatusFilter>('all');
    const [formMessage, setFormMessage] = useState<{ kind: 'error' | 'success'; text: string } | null>(null);
    const [fieldErrors, setFieldErrors] = useState<LedgerFormErrors>({});
    const [saving, setSaving] = useState(false);
    const [technicianSearch, setTechnicianSearch] = useState('');
    const [filingId, setFilingId] = useState<string | null>(null);
    const [filingError, setFilingError] = useState('');
    const { data: techniciansData } = useTechnicians();
    const activeTechnicians = useMemo(
        () => (techniciansData ?? []).filter(technician => technician.status === 'active'),
        [techniciansData]
    );
    const [saleForm, setSaleForm] = useState<SaleFormState>({
        direction: 'sale',
        technicianId: '',
        sourceName: '',
        sourceType: 'importer',
        sourceProvince: '',
        refrigerant: application?.refrigerantsSupplied[0] ?? 'R-290',
        // Left empty on purpose: a prefilled figure can be saved by accident as a regulatory record.
        quantityKg: '',
        unitPriceUsd: '',
        transactionDate: new Date().toISOString().slice(0, 10),
        invoiceNumber: '',
        reportedToNou: false,
        clientReported: true,
        notes: '',
    });

    const { data: allEntries = [] } = useSupplierLedger();

    const supplierEntries = useMemo(() => {
        return allEntries.filter(entry => entry.supplierEmail === session.email);
    }, [allEntries, session.email]);

    const filteredEntries = useMemo(() => {
        const searchValue = search.trim().toLowerCase();

        return supplierEntries.filter((entry) => {
            const matchesSearch =
                !searchValue ||
                [
                    entry.counterpartyName,
                    entry.refrigerant,
                    entry.invoiceNumber,
                    entry.province,
                    entry.notes ?? '',
                ]
                    .join(' ')
                    .toLowerCase()
                    .includes(searchValue);

            const matchesDirection = directionFilter === 'all' || entry.direction === directionFilter;
            const matchesMonth = monthFilter === 'all' || entry.referenceMonth === monthFilter;
            const matchesRefrigerant = refrigerantFilter === 'all' || entry.refrigerant === refrigerantFilter;
            const matchesStatus = getStatusMatch(entry, statusFilter);

            return matchesSearch && matchesDirection && matchesMonth && matchesRefrigerant && matchesStatus;
        });
    }, [directionFilter, monthFilter, refrigerantFilter, search, statusFilter, supplierEntries]);

    const uniqueMonths = useMemo(
        () => Array.from(new Set(supplierEntries.map(entry => entry.referenceMonth))).sort().reverse(),
        [supplierEntries]
    );

    const uniqueRefrigerants = useMemo(
        () => Array.from(new Set(supplierEntries.map(entry => entry.refrigerant))).sort(),
        [supplierEntries]
    );

    const totals = useMemo(() => ledgerTotals(filteredEntries), [filteredEntries]);

    const supplierName =
        application?.tradingName ||
        application?.companyName ||
        supplierEntries[0]?.supplierName ||
        session.name;
    const selectedTechnician = activeTechnicians.find(technician => technician.id === saleForm.technicianId);
    const isSale = saleForm.direction === 'sale';
    const matchingTechnicians = useMemo(() => {
        const term = technicianSearch.trim().toLowerCase();
        if (!term) return activeTechnicians;
        return activeTechnicians.filter(technician =>
            technician.id === saleForm.technicianId ||
            [technician.name, technician.registrationNumber, technician.employer ?? ''].join(' ').toLowerCase().includes(term)
        );
    }, [activeTechnicians, saleForm.technicianId, technicianSearch]);

    const updateSaleForm = <K extends keyof SaleFormState>(key: K, value: SaleFormState[K]) => {
        setSaleForm((current) => ({ ...current, [key]: value }));
        setFieldErrors((current) => ({ ...current, [key]: undefined }));
    };

    const handleSaleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        const technician = isSale ? selectedTechnician : undefined;
        const errors = ledgerFormErrors({ ...saleForm, technicianId: technician?.id ?? '' });
        setFieldErrors(errors);
        const firstError = Object.keys(errors)[0];
        if (firstError) {
            setFormMessage({ kind: 'error', text: 'Nothing was saved. Fix the highlighted fields.' });
            document.getElementById(`ledger-${firstError}`)?.focus();
            return;
        }

        const quantityKg = Number(saleForm.quantityKg);
        const unitPriceUsd = Number(saleForm.unitPriceUsd);
        const counterparty = technician
            ? {
                technicianId: technician.id,
                technicianRegistrationNumber: technician.registrationNumber,
                counterpartyName: technician.name,
                counterpartyCompany: technician.employer ?? 'Independent technician',
                counterpartyType: 'technician' as const,
                province: technician.province,
            }
            : {
                counterpartyName: saleForm.sourceName.trim(),
                counterpartyType: saleForm.sourceType,
                province: saleForm.sourceProvince,
            };

        setSaving(true);
        setFormMessage(null);
        try {
            await createLedgerEntry({
                supplierEmail: session.email,
                supplierName,
                direction: saleForm.direction,
                ...counterparty,
                refrigerant: saleForm.refrigerant,
                quantityKg,
                unitPriceUsd,
                totalValueUsd: quantityKg * unitPriceUsd,
                invoiceNumber: saleForm.invoiceNumber.trim(),
                transactionDate: new Date(`${saleForm.transactionDate}T12:00:00.000Z`).toISOString(),
                referenceMonth: saleForm.transactionDate.slice(0, 7),
                reportedToNou: saleForm.reportedToNou,
                clientReported: isSale ? saleForm.clientReported : true,
                notes: saleForm.notes.trim() || (technician ? `Sold to registered technician ${technician.registrationNumber}.` : undefined),
            });
        } catch (err) {
            setFormMessage({ kind: 'error', text: err instanceof Error ? err.message : 'The entry could not be saved. Check the details and try again.' });
            return;
        } finally {
            setSaving(false);
        }

        setFormMessage({
            kind: 'success',
            text: technician
                ? `Sale of ${quantityKg} kg logged for ${technician.name} (${technician.registrationNumber}), invoice ${saleForm.invoiceNumber.trim()}.`
                : `Purchase of ${quantityKg} kg from ${saleForm.sourceName.trim()} logged, invoice ${saleForm.invoiceNumber.trim()}.`,
        });
        setSaleForm((current) => ({
            ...current,
            technicianId: '',
            sourceName: '',
            quantityKg: '',
            unitPriceUsd: '',
            transactionDate: new Date().toISOString().slice(0, 10),
            invoiceNumber: '',
            reportedToNou: false,
            clientReported: true,
            notes: '',
        }));
        setTechnicianSearch('');
    };

    const markFiled = async (entry: SupplierLedgerEntry) => {
        if (!window.confirm(`Mark invoice ${entry.invoiceNumber} as filed with the NOU? Only do this once you have sent it. It cannot be undone here.`)) return;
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
        doc.text(`Filters: ${monthFilter === 'all' ? 'All months' : formatMonth(monthFilter)} | ${directionFilter === 'all' ? 'All directions' : directionLabel(directionFilter)} | ${refrigerantFilter === 'all' ? 'All refrigerants' : refrigerantFilter}`, 14, 32);
        doc.text(`Reporting: ${statusFilter.replace('-', ' ')} | Generated: ${new Date().toLocaleString('en-ZW')}`, 14, 38);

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
                formatDate(entry.transactionDate),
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

        doc.save(`vendor-ledger-${monthFilter === 'all' ? 'all-periods' : monthFilter}.pdf`);
    };

    const kpis = [
        {
            label: 'Purchased Kg',
            value: totals.purchasedKg.toLocaleString(),
            hint: 'Inbound stock from suppliers',
            icon: ArrowDownLeft,
            tone: 'bg-emerald-50 text-emerald-700',
        },
        {
            label: 'Sold Kg',
            value: totals.soldKg.toLocaleString(),
            hint: 'Outbound sales to clients',
            icon: ArrowUpRight,
            tone: 'bg-blue-50 text-blue-700',
        },
        {
            label: 'Pending NOU',
            value: String(totals.pendingNou),
            hint: 'Ledger lines not yet filed',
            icon: FileText,
            tone: 'bg-amber-50 text-amber-700',
        },
        {
            label: 'Active Clients',
            value: String(totals.activeClients),
            hint: 'Filtered sales counterparties',
            icon: Building2,
            tone: 'bg-slate-50 text-slate-700',
        },
    ] as const;

    return (
        <section className="space-y-5 rounded-2xl rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                <div className="max-w-3xl">
                    <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gray-400">Vendor reporting</p>
                    <h3 className="mt-2 text-2xl font-bold text-gray-900">Refrigerant purchase, sales, and NOU reporting</h3>
                    <p className="mt-2 text-sm leading-6 text-gray-600">
                        Track what you buy, what you sell to clients, and what still needs to be filed to the NOU.
                        Every filter below also controls the exported PDF report.
                    </p>
                </div>

                <div className="flex flex-wrap gap-3">
                    <div className="rounded-2xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm">
                        <p className="font-semibold text-gray-900">Inventory balance</p>
                        <p className="mt-1 text-2xl font-bold text-gray-900">{totals.balanceKg.toLocaleString()} kg</p>
                    </div>
                    <div className="rounded-2xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm">
                        <p className="font-semibold text-gray-900">Sales value</p>
                        <p className="mt-1 text-2xl font-bold text-gray-900">{formatCurrency(totals.salesValue)}</p>
                    </div>
                    <div className="rounded-2xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm">
                        <p className="font-semibold text-gray-900">Purchases value</p>
                        <p className="mt-1 text-2xl font-bold text-gray-900">{formatCurrency(totals.purchaseValue)}</p>
                    </div>
                    <button
                        type="button"
                        onClick={exportPdf}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#2C2420] px-4 py-3 text-sm font-semibold text-white transition hover:opacity-90"
                    >
                        <Download className="h-4 w-4" />
                        Export Filtered PDF
                    </button>
                </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                {kpis.map((kpi) => {
                    const Icon = kpi.icon;

                    return (
                        <article key={kpi.label} className="rounded-2xl rounded-lg border border-gray-200 bg-gray-50 p-5">
                            <div className="flex items-center justify-between">
                                <div className={`rounded-xl p-3 ${kpi.tone}`}>
                                    <Icon className="h-5 w-5" />
                                </div>
                                <PackageCheck className="h-4 w-4 text-gray-300" />
                            </div>
                            <p className="mt-4 text-3xl font-bold text-gray-900">{kpi.value}</p>
                            <p className="mt-1 text-sm font-semibold text-gray-700">{kpi.label}</p>
                            <p className="mt-1 text-xs text-gray-500">{kpi.hint}</p>
                        </article>
                    );
                })}
            </div>

            <section className="grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
                <form onSubmit={handleSaleSubmit} noValidate className="rounded-2xl rounded-lg border border-gray-200 bg-gray-50 p-5">
                    <div className="flex items-start justify-between gap-4">
                        <div>
                            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gray-400">New ledger entry</p>
                            <h4 className="mt-2 text-lg font-semibold text-gray-900">
                                {isSale ? 'Log refrigerant sold to a registered technician' : 'Log refrigerant you bought'}
                            </h4>
                            <p className="mt-1 text-sm text-gray-600">
                                {isSale
                                    ? 'Buyers are selected from the technician registry, and their company is attached automatically.'
                                    : 'Record who you bought the stock from, so your balance stays correct.'}
                            </p>
                        </div>
                        <PackageCheck className="h-5 w-5 text-gray-300" aria-hidden="true" />
                    </div>

                    <fieldset className="mt-4 flex gap-5 text-sm">
                        <legend className="mb-2 font-semibold text-gray-700">Type of entry</legend>
                        {(['sale', 'purchase'] as const).map(direction => (
                            <label key={direction} className="inline-flex items-center gap-2">
                                <input
                                    type="radio"
                                    name="ledger-direction"
                                    checked={saleForm.direction === direction}
                                    onChange={() => {
                                        updateSaleForm('direction', direction);
                                        setFieldErrors({});
                                        setFormMessage(null);
                                    }}
                                />
                                {directionLabel(direction)}
                            </label>
                        ))}
                    </fieldset>

                    <div className="mt-5 grid gap-4 md:grid-cols-2">
                        {isSale ? (
                            <div className="space-y-2 text-sm md:col-span-2">
                                <label htmlFor="ledger-technician-search" className="block font-semibold text-gray-700">Find a technician</label>
                                <input
                                    id="ledger-technician-search"
                                    type="search"
                                    value={technicianSearch}
                                    onChange={(event) => setTechnicianSearch(event.target.value)}
                                    placeholder="Name, registration number or company"
                                    className={INPUT}
                                />
                                <label htmlFor="ledger-technicianId" className="block font-semibold text-gray-700">Registered technician</label>
                                <select
                                    id="ledger-technicianId"
                                    value={saleForm.technicianId}
                                    onChange={(event) => updateSaleForm('technicianId', event.target.value)}
                                    {...invalid('technicianId', fieldErrors)}
                                    className={INPUT}
                                >
                                    <option value="">
                                        {technicianSearch.trim() ? `Select from ${matchingTechnicians.length} match${matchingTechnicians.length === 1 ? '' : 'es'}` : 'Select a technician'}
                                    </option>
                                    {matchingTechnicians.map((technician) => (
                                        <option key={technician.id} value={technician.id}>
                                            {technician.name} · {technician.registrationNumber} · {technician.employer ?? 'Independent'}
                                        </option>
                                    ))}
                                </select>
                                <FieldError name="technicianId" errors={fieldErrors} />
                            </div>
                        ) : (
                            <>
                                <Field name="sourceName" label="Bought from" errors={fieldErrors}>
                                    <input
                                        id="ledger-sourceName"
                                        value={saleForm.sourceName}
                                        onChange={(event) => updateSaleForm('sourceName', event.target.value)}
                                        {...invalid('sourceName', fieldErrors)}
                                        className={INPUT}
                                    />
                                </Field>
                                <Field name="sourceType" label="Their business type" errors={fieldErrors}>
                                    <select
                                        id="ledger-sourceType"
                                        value={saleForm.sourceType}
                                        onChange={(event) => updateSaleForm('sourceType', event.target.value as SaleFormState['sourceType'])}
                                        className={INPUT}
                                    >
                                        <option value="importer">Importer</option>
                                        <option value="distributor">Distributor</option>
                                        <option value="retailer">Retailer</option>
                                    </select>
                                </Field>
                                <Field name="sourceProvince" label="Their province (optional)" errors={fieldErrors}>
                                    <select
                                        id="ledger-sourceProvince"
                                        value={saleForm.sourceProvince}
                                        onChange={(event) => updateSaleForm('sourceProvince', event.target.value)}
                                        className={INPUT}
                                    >
                                        <option value="">Not stated or outside Zimbabwe</option>
                                        {ZIMBABWE_PROVINCES.map(province => <option key={province.name} value={province.name}>{province.name}</option>)}
                                    </select>
                                </Field>
                            </>
                        )}
                        <Field name="refrigerant" label="Refrigerant" errors={fieldErrors}>
                            <select
                                id="ledger-refrigerant"
                                value={saleForm.refrigerant}
                                onChange={(event) => updateSaleForm('refrigerant', event.target.value)}
                                {...invalid('refrigerant', fieldErrors)}
                                className={INPUT}
                            >
                                {Array.from(new Set([...(application?.refrigerantsSupplied ?? []), ...uniqueRefrigerants, 'R-290']))
                                    .filter(Boolean)
                                    .map((refrigerant) => (
                                        <option key={refrigerant} value={refrigerant}>
                                            {refrigerant}
                                        </option>
                                    ))}
                            </select>
                        </Field>
                        <Field name="quantityKg" label="Quantity (kg)" errors={fieldErrors}>
                            <input
                                id="ledger-quantityKg"
                                type="number"
                                min="0"
                                step="0.1"
                                inputMode="decimal"
                                value={saleForm.quantityKg}
                                onChange={(event) => updateSaleForm('quantityKg', event.target.value)}
                                {...invalid('quantityKg', fieldErrors)}
                                className={INPUT}
                            />
                        </Field>
                        <Field name="unitPriceUsd" label="Unit price per kg (USD)" errors={fieldErrors}>
                            <input
                                id="ledger-unitPriceUsd"
                                type="number"
                                min="0"
                                step="0.01"
                                inputMode="decimal"
                                value={saleForm.unitPriceUsd}
                                onChange={(event) => updateSaleForm('unitPriceUsd', event.target.value)}
                                {...invalid('unitPriceUsd', fieldErrors)}
                                className={INPUT}
                            />
                        </Field>
                        <Field name="transactionDate" label={isSale ? 'Sale date' : 'Purchase date'} errors={fieldErrors}>
                            <input
                                id="ledger-transactionDate"
                                type="date"
                                value={saleForm.transactionDate}
                                onChange={(event) => updateSaleForm('transactionDate', event.target.value)}
                                {...invalid('transactionDate', fieldErrors)}
                                className={INPUT}
                            />
                        </Field>
                        <Field name="invoiceNumber" label="Invoice number" errors={fieldErrors}>
                            <input
                                id="ledger-invoiceNumber"
                                value={saleForm.invoiceNumber}
                                onChange={(event) => updateSaleForm('invoiceNumber', event.target.value)}
                                {...invalid('invoiceNumber', fieldErrors)}
                                className={INPUT}
                            />
                        </Field>
                        <div className="md:col-span-2">
                            <Field name="notes" label="Notes (optional)" errors={fieldErrors}>
                                <textarea
                                    id="ledger-notes"
                                    value={saleForm.notes}
                                    onChange={(event) => updateSaleForm('notes', event.target.value)}
                                    placeholder="Delivery or compliance note"
                                    rows={3}
                                    className={INPUT}
                                />
                            </Field>
                        </div>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-4 text-sm text-gray-600">
                        <label className="inline-flex items-center gap-2">
                            <input
                                type="checkbox"
                                checked={saleForm.reportedToNou}
                                onChange={(event) => updateSaleForm('reportedToNou', event.target.checked)}
                                className="h-4 w-4 rounded border-gray-300"
                            />
                            Report already filed to NOU
                        </label>
                        {isSale && (
                            <label className="inline-flex items-center gap-2">
                                <input
                                    type="checkbox"
                                    checked={saleForm.clientReported}
                                    onChange={(event) => updateSaleForm('clientReported', event.target.checked)}
                                    className="h-4 w-4 rounded border-gray-300"
                                />
                                Shared with technician/client
                            </label>
                        )}
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                        <div className="text-sm text-gray-600">
                            {isSale && selectedTechnician && (
                                <span>
                                    Selling to <span className="font-semibold text-gray-900">{selectedTechnician.name}</span>
                                    {' '}under <span className="font-semibold text-gray-900">{selectedTechnician.employer ?? 'Independent technician'}</span>.
                                </span>
                            )}
                        </div>
                        <button
                            type="submit"
                            disabled={saving}
                            className="inline-flex items-center gap-2 rounded-xl bg-[#B45309] px-4 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-60"
                        >
                            {isSale ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownLeft className="h-4 w-4" />}
                            {saving ? 'Saving…' : isSale ? 'Save sale' : 'Save purchase'}
                        </button>
                    </div>

                    {formMessage && (
                        <div
                            role={formMessage.kind === 'error' ? 'alert' : 'status'}
                            className={`mt-4 rounded-lg border px-4 py-3 text-sm ${formMessage.kind === 'error' ? 'border-rose-300 bg-rose-50 text-rose-800' : 'border-emerald-300 bg-emerald-50 text-emerald-800'}`}
                        >
                            {formMessage.text}
                        </div>
                    )}
                </form>

                <div className="rounded-2xl rounded-lg border border-gray-200 bg-gray-50 p-5">
                    <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gray-400">Selected technician</p>
                    {isSale && selectedTechnician ? (
                        <div className="mt-4 space-y-4">
                            <div>
                                <h4 className="text-lg font-semibold text-gray-900">{selectedTechnician.name}</h4>
                                <p className="text-sm text-gray-600">{selectedTechnician.registrationNumber}</p>
                            </div>
                            <div className="grid gap-3 sm:grid-cols-2">
                                <div className="rounded-xl rounded-lg border border-gray-200 bg-white p-4">
                                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-400">Company</p>
                                    <p className="mt-2 text-sm font-semibold text-gray-900">{selectedTechnician.employer ?? 'Independent technician'}</p>
                                </div>
                                <div className="rounded-xl rounded-lg border border-gray-200 bg-white p-4">
                                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-400">Province</p>
                                    <p className="mt-2 text-sm font-semibold text-gray-900">{selectedTechnician.province}</p>
                                </div>
                                <div className="rounded-xl rounded-lg border border-gray-200 bg-white p-4">
                                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-400">RAC Sub-sector</p>
                                    <p className="mt-2 text-sm font-semibold text-gray-900">{selectedTechnician.specialization}</p>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="mt-4 rounded-xl border border-dashed border-gray-200 bg-white p-4 text-sm text-gray-500">
                            No registered technician is selected yet.
                        </div>
                    )}
                </div>
            </section>

            <div className="grid gap-3 xl:grid-cols-[1.2fr_0.8fr_0.8fr_0.8fr_0.9fr]">
                <label className="flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-3 py-3 text-sm text-gray-600">
                    <Search className="h-4 w-4" />
                    <input
                        aria-label="Search the ledger"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search counterparty, invoice, refrigerant..."
                        className="w-full bg-transparent outline-none placeholder:text-gray-400"
                    />
                </label>
                <label className="flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-3 py-3 text-sm text-gray-600">
                    <Filter className="h-4 w-4" />
                    <select
                        aria-label="Filter by month"
                        value={monthFilter}
                        onChange={(event) => setMonthFilter(event.target.value)}
                        className="w-full bg-transparent outline-none"
                    >
                        <option value="all">All months</option>
                        {uniqueMonths.map((month) => (
                            <option key={month} value={month}>
                                {formatMonth(month)}
                            </option>
                        ))}
                    </select>
                </label>
                <label className="flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-3 py-3 text-sm text-gray-600">
                    <Truck className="h-4 w-4" />
                    <select
                        aria-label="Filter by refrigerant"
                        value={refrigerantFilter}
                        onChange={(event) => setRefrigerantFilter(event.target.value)}
                        className="w-full bg-transparent outline-none"
                    >
                        <option value="all">All refrigerants</option>
                        {uniqueRefrigerants.map((refrigerant) => (
                            <option key={refrigerant} value={refrigerant}>
                                {refrigerant}
                            </option>
                        ))}
                    </select>
                </label>
                <label className="flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-3 py-3 text-sm text-gray-600">
                    <ArrowUpRight className="h-4 w-4" />
                    <select
                        aria-label="Filter by type"
                        value={directionFilter}
                        onChange={(event) => setDirectionFilter(event.target.value as 'all' | SupplierLedgerDirection)}
                        className="w-full bg-transparent outline-none"
                    >
                        <option value="all">All directions</option>
                        <option value="purchase">Purchases</option>
                        <option value="sale">Sales</option>
                    </select>
                </label>
                <label className="flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-3 py-3 text-sm text-gray-600">
                    <FileText className="h-4 w-4" />
                    <select
                        aria-label="Filter by reporting status"
                        value={statusFilter}
                        onChange={(event) => setStatusFilter(event.target.value as ReportStatusFilter)}
                        className="w-full bg-transparent outline-none"
                    >
                        <option value="all">All reporting</option>
                        <option value="pending-nou">Pending NOU</option>
                        <option value="pending-client">Pending client</option>
                        <option value="fully-reported">Fully reported</option>
                    </select>
                </label>
            </div>

            {filingError && <p role="alert" className="text-sm text-rose-700">{filingError}</p>}

            <div className="overflow-x-auto rounded-2xl border border-gray-200">
                <table className="w-full min-w-[820px] text-left text-sm">
                    <caption className="sr-only">Ledger entries matching the filters</caption>
                    <thead className="border-b border-gray-200 bg-gray-50 text-[11px] font-semibold uppercase tracking-[0.18em] text-gray-500">
                        <tr>
                            {['Date', 'Type', 'Counterparty', 'Refrigerant', 'Kg', 'Value', 'NOU', 'Client'].map(heading => (
                                <th key={heading} scope="col" className="px-3 py-3 font-semibold">{heading}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 bg-white">
                        {filteredEntries.length === 0 ? (
                            <tr>
                                <td colSpan={8} className="p-6 text-gray-500">No ledger entries match the current filters.</td>
                            </tr>
                        ) : (
                            filteredEntries.map((entry) => (
                                <tr key={entry.id} className="align-top">
                                    <td className="px-3 py-4">
                                        <p className="font-semibold text-gray-900">{formatDate(entry.transactionDate)}</p>
                                        <p className="text-xs text-gray-500">{entry.invoiceNumber}</p>
                                    </td>
                                    <td className="px-3 py-4">
                                        <span
                                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                                                entry.direction === 'purchase'
                                                    ? 'bg-emerald-50 text-emerald-700'
                                                    : 'bg-blue-50 text-blue-700'
                                            }`}
                                        >
                                            {directionLabel(entry.direction)}
                                        </span>
                                    </td>
                                    <th scope="row" className="px-3 py-4 font-normal">
                                        <p className="font-semibold text-gray-900">{entry.counterpartyName}</p>
                                        <p className="text-xs text-gray-500">
                                            {[
                                                entry.counterpartyCompany,
                                                COUNTERPARTY_LABELS[entry.counterpartyType],
                                                entry.province,
                                                entry.technicianRegistrationNumber,
                                            ].filter(Boolean).join(' · ')}
                                        </p>
                                    </th>
                                    <td className="px-3 py-4 text-gray-700">{entry.refrigerant}</td>
                                    <td className="whitespace-nowrap px-3 py-4 font-semibold text-gray-900">{entry.quantityKg} kg</td>
                                    <td className="px-3 py-4 font-semibold text-gray-900">{formatCurrency(entry.totalValueUsd)}</td>
                                    <td className="px-3 py-4">
                                        <span
                                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                                                entry.reportedToNou
                                                    ? 'bg-emerald-50 text-emerald-700'
                                                    : 'bg-amber-50 text-amber-700'
                                            }`}
                                        >
                                            {entry.reportedToNou ? 'Filed' : 'Pending'}
                                        </span>
                                        {!entry.reportedToNou && (
                                            <button
                                                type="button"
                                                onClick={() => markFiled(entry)}
                                                disabled={filingId === entry.id}
                                                aria-label={`Mark invoice ${entry.invoiceNumber} as filed`}
                                                className="mt-2 block text-xs font-semibold text-blue-700 underline disabled:opacity-50"
                                            >
                                                {filingId === entry.id ? 'Saving…' : 'Mark as filed'}
                                            </button>
                                        )}
                                    </td>
                                    <td className="px-3 py-4">
                                        <span
                                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                                                entry.clientReported
                                                    ? 'bg-sky-50 text-sky-700'
                                                    : 'bg-rose-50 text-rose-700'
                                            }`}
                                        >
                                            {entry.clientReported ? 'Shared' : 'Pending'}
                                        </span>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </section>
    );
}
