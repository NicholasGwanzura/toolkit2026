'use client';

import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { createLedgerEntry, useTechnicians } from '@/lib/api';
import { ZIMBABWE_PROVINCES } from '@/constants/registry';
import { ledgerFormErrors, type LedgerFormErrors } from '@/lib/ledger-form';
import type { SupplierLedgerDirection, SupplierRegistration } from '@/types/index';
import type { UserSession } from '@/lib/auth';
import { Modal } from '@/components/ui/Modal';
import { Steps } from '@/components/ui/Steps';
import { DetailList } from '@/components/ui/DetailList';
import { Checkbox, Input, Radio, Select, Textarea, FieldGrid } from '@/components/ui/Field';
import { Notice } from '@/components/dashboard/DashboardCard';
import { BTN_PRIMARY, BTN_SECONDARY } from '@/components/supplier/styles';
import { directionLabel, formatCurrency, formatDay } from './ledgerFormat';

type SaleFormState = {
    direction: SupplierLedgerDirection;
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

type FormErrorKey = keyof LedgerFormErrors;

const STEP_FIELDS: Record<'sale' | 'purchase', FormErrorKey[][]> = {
    sale: [['technicianId'], ['refrigerant', 'quantityKg', 'unitPriceUsd', 'transactionDate', 'invoiceNumber'], []],
    purchase: [['sourceName'], ['refrigerant', 'quantityKg', 'unitPriceUsd', 'transactionDate', 'invoiceNumber'], []],
};

const SOURCE_TYPE_LABELS = { importer: 'Importer', distributor: 'Distributor', retailer: 'Retailer' } as const;

export interface LogSaleFlowProps {
    session: UserSession;
    application?: SupplierRegistration;
    supplierName: string;
    refrigerantOptions: string[];
    /** Registration number passed from Verify Buyer. The buyer step is pre-filled when it is an active registration. */
    initialBuyer?: string | null;
    onClose: () => void;
    onSaved: (message: string) => void;
}

/**
 * The 3-step ledger entry flow: Buyer, Sale Details, Review And Save. Mount it to open it and unmount it to close it,
 * so the form always starts fresh. The checks, the buyer rule (a sale needs an active registered technician) and the
 * API call are the same as the old inline form.
 */
export default function LogSaleFlow({ session, application, supplierName, refrigerantOptions, initialBuyer, onClose, onSaved }: LogSaleFlowProps) {
    const { data: techniciansData, isLoading: techniciansLoading } = useTechnicians();
    const activeTechnicians = useMemo(
        () => (techniciansData ?? []).filter(technician => technician.status === 'active'),
        [techniciansData],
    );

    const [step, setStep] = useState(0);
    const [fieldErrors, setFieldErrors] = useState<LedgerFormErrors>({});
    const [message, setMessage] = useState('');
    const [saving, setSaving] = useState(false);
    const [technicianSearch, setTechnicianSearch] = useState('');
    // null means "nothing chosen by hand yet", so a pre-filled buyer applies. '' means the user cleared it.
    const [pickedTechnicianId, setPickedTechnicianId] = useState<string | null>(null);
    const [form, setForm] = useState<SaleFormState>({
        direction: 'sale',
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

    const buyerRef = initialBuyer?.trim().toLowerCase() ?? '';
    const prefillTechnician = buyerRef
        ? activeTechnicians.find(technician => technician.registrationNumber.toLowerCase() === buyerRef)
        : undefined;
    const prefillMissing = Boolean(buyerRef) && !techniciansLoading && !prefillTechnician;
    const technicianId = pickedTechnicianId ?? prefillTechnician?.id ?? '';
    const selectedTechnician = activeTechnicians.find(technician => technician.id === technicianId);

    const isSale = form.direction === 'sale';
    const kind = isSale ? 'sale' : 'purchase';
    const matchingTechnicians = useMemo(() => {
        const term = technicianSearch.trim().toLowerCase();
        if (!term) return activeTechnicians;
        return activeTechnicians.filter(technician =>
            technician.id === technicianId ||
            [technician.name, technician.registrationNumber, technician.employer ?? ''].join(' ').toLowerCase().includes(term),
        );
    }, [activeTechnicians, technicianId, technicianSearch]);

    const steps = [
        { id: 'buyer', label: isSale ? 'Buyer' : 'Source', hint: isSale ? 'Who bought the refrigerant' : 'Who you bought it from' },
        { id: 'details', label: isSale ? 'Sale Details' : 'Purchase Details', hint: 'Quantity, price and invoice' },
        { id: 'review', label: 'Review And Save', hint: 'Check, then save' },
    ];

    const update = <K extends keyof SaleFormState>(key: K, value: SaleFormState[K]) => {
        setForm(current => ({ ...current, [key]: value }));
        setFieldErrors(current => ({ ...current, [key]: undefined }));
    };

    const errorsNow = (): LedgerFormErrors => ledgerFormErrors({ ...form, technicianId: isSale ? selectedTechnician?.id ?? '' : '' });

    /** Returns true when every field on the given step passes. Shows and focuses the first problem otherwise. */
    const stepIsValid = (index: number): boolean => {
        const all = errorsNow();
        const keys = STEP_FIELDS[kind][index];
        const mine: LedgerFormErrors = {};
        for (const key of keys) if (all[key]) mine[key] = all[key];
        setFieldErrors(current => ({ ...current, ...mine }));
        const first = keys.find(key => mine[key]);
        if (first) {
            setMessage('');
            document.getElementById(first === 'technicianId' ? 'ledger-technicianId' : `ledger-${first}`)?.focus();
            return false;
        }
        return true;
    };

    const goTo = (target: number) => {
        // Moving forward checks every step on the way, so a step cannot be skipped by clicking ahead.
        for (let index = step; index < target; index++) {
            if (!stepIsValid(index)) { setStep(index); return; }
        }
        setMessage('');
        setStep(target);
    };

    const save = async () => {
        const errors = errorsNow();
        const firstStep = [0, 1].find(index => STEP_FIELDS[kind][index].some(key => errors[key]));
        if (firstStep !== undefined) {
            setFieldErrors(errors);
            setStep(firstStep);
            setMessage('Nothing was saved. Fix the highlighted fields.');
            return;
        }

        const technician = isSale ? selectedTechnician : undefined;
        const quantityKg = Number(form.quantityKg);
        const unitPriceUsd = Number(form.unitPriceUsd);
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
                counterpartyName: form.sourceName.trim(),
                counterpartyType: form.sourceType,
                province: form.sourceProvince,
            };

        setSaving(true);
        setMessage('');
        try {
            await createLedgerEntry({
                supplierEmail: session.email,
                supplierName,
                direction: form.direction,
                ...counterparty,
                refrigerant: form.refrigerant,
                quantityKg,
                unitPriceUsd,
                totalValueUsd: quantityKg * unitPriceUsd,
                invoiceNumber: form.invoiceNumber.trim(),
                transactionDate: new Date(`${form.transactionDate}T12:00:00.000Z`).toISOString(),
                referenceMonth: form.transactionDate.slice(0, 7),
                reportedToNou: form.reportedToNou,
                clientReported: isSale ? form.clientReported : true,
                notes: form.notes.trim() || (technician ? `Sold to registered technician ${technician.registrationNumber}.` : undefined),
            });
        } catch (err) {
            setMessage(err instanceof Error ? err.message : 'The entry could not be saved. Check the details and try again.');
            setSaving(false);
            return;
        }
        setSaving(false);
        onSaved(
            technician
                ? `Sale of ${quantityKg} kg logged for ${technician.name} (${technician.registrationNumber}), invoice ${form.invoiceNumber.trim()}.`
                : `Purchase of ${quantityKg} kg from ${form.sourceName.trim()} logged, invoice ${form.invoiceNumber.trim()}.`,
        );
    };

    const total = Number(form.quantityKg) * Number(form.unitPriceUsd);
    const lastStep = step === 2;

    const reviewItems = [
        isSale
            ? { label: 'Buyer', value: selectedTechnician?.name ?? '' }
            : { label: 'Bought From', value: form.sourceName.trim() },
        isSale
            ? { label: 'Registration Number', value: selectedTechnician?.registrationNumber ?? '', mono: true }
            : { label: 'Business Type', value: SOURCE_TYPE_LABELS[form.sourceType] },
        isSale
            ? { label: 'Company', value: selectedTechnician?.employer ?? 'Independent technician' }
            : { label: 'Province', value: form.sourceProvince || 'Not stated' },
        ...(isSale ? [{ label: 'Province', value: selectedTechnician?.province ?? '' }] : []),
        { label: 'Refrigerant', value: form.refrigerant, mono: true },
        { label: 'Quantity', value: `${Number(form.quantityKg)} kg`, mono: true },
        { label: 'Unit Price', value: `${formatCurrency(Number(form.unitPriceUsd), 2)} per kg`, mono: true },
        { label: 'Total Value', value: formatCurrency(total, 2), mono: true },
        { label: isSale ? 'Sale Date' : 'Purchase Date', value: form.transactionDate ? formatDay(`${form.transactionDate}T12:00:00.000Z`) : '', mono: true },
        { label: 'Invoice Number', value: form.invoiceNumber.trim(), mono: true },
        { label: 'Filed To NOU', value: form.reportedToNou ? 'Already filed' : 'Not yet filed' },
        ...(isSale ? [{ label: 'Shared With Technician', value: form.clientReported ? 'Yes' : 'Not yet' }] : []),
        { label: 'Notes', value: form.notes.trim() || 'None' },
    ];

    return (
        <Modal
            open
            onClose={onClose}
            title={isSale ? 'Log a Sale' : 'Log a Purchase'}
            description={isSale
                ? 'Sales go only to registered technicians with an active registration.'
                : 'Record who you bought the stock from, so your balance stays correct.'}
            size="md"
            footer={
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <button type="button" onClick={step === 0 ? onClose : () => goTo(step - 1)} className={BTN_SECONDARY}>
                        {step === 0 ? 'Cancel' : (<><ArrowLeft className="h-4 w-4" aria-hidden="true" />Back</>)}
                    </button>
                    <button type="submit" form="ledger-flow-form" disabled={saving} className={BTN_PRIMARY}>
                        {lastStep ? (saving ? 'Saving…' : isSale ? 'Save Sale' : 'Save Purchase') : (<>Continue<ArrowRight className="h-4 w-4" aria-hidden="true" /></>)}
                    </button>
                </div>
            }
        >
            <form
                id="ledger-flow-form"
                noValidate
                onSubmit={(event) => {
                    event.preventDefault();
                    if (lastStep) void save();
                    else goTo(step + 1);
                }}
                className="space-y-6"
            >
                <Steps steps={steps} current={step} onStepClick={(index) => { setMessage(''); setStep(index); }} />

                {step === 0 && (
                    <div className="space-y-5">
                        <fieldset className="space-y-2">
                            <legend className="text-sm font-medium text-[#1C1917]">Type Of Entry</legend>
                            <div className="flex gap-6">
                                {(['sale', 'purchase'] as const).map(direction => (
                                    <Radio
                                        key={direction}
                                        name="ledger-direction"
                                        label={directionLabel(direction)}
                                        checked={form.direction === direction}
                                        onChange={() => {
                                            update('direction', direction);
                                            setFieldErrors({});
                                            setMessage('');
                                        }}
                                    />
                                ))}
                            </div>
                        </fieldset>

                        {isSale ? (
                            <div className="space-y-4">
                                {prefillMissing && (
                                    <Notice tone="danger" role="alert">
                                        <span className="font-mono">{initialBuyer}</span> is not an active registration, so you cannot sell to this buyer. Check the number with Verify Buyer.
                                    </Notice>
                                )}
                                {selectedTechnician && prefillTechnician?.id === selectedTechnician.id && pickedTechnicianId === null && (
                                    <Notice tone="success" role="status">
                                        Buyer filled in from Verify Buyer: registration is active.
                                    </Notice>
                                )}
                                <Input
                                    id="ledger-technician-search"
                                    type="search"
                                    label="Find A Technician"
                                    value={technicianSearch}
                                    onChange={(event) => setTechnicianSearch(event.target.value)}
                                    placeholder="Name, registration number or company"
                                    autoComplete="off"
                                />
                                <Select
                                    id="ledger-technicianId"
                                    label="Registered Technician"
                                    value={technicianId}
                                    onChange={(event) => {
                                        setPickedTechnicianId(event.target.value);
                                        setFieldErrors(current => ({ ...current, technicianId: undefined }));
                                    }}
                                    error={fieldErrors.technicianId}
                                >
                                    <option value="">
                                        {techniciansLoading
                                            ? 'Loading technicians…'
                                            : technicianSearch.trim()
                                                ? `Select from ${matchingTechnicians.length} match${matchingTechnicians.length === 1 ? '' : 'es'}`
                                                : 'Select a technician'}
                                    </option>
                                    {matchingTechnicians.map(technician => (
                                        <option key={technician.id} value={technician.id}>
                                            {technician.name} · {technician.registrationNumber} · {technician.employer ?? 'Independent'}
                                        </option>
                                    ))}
                                </Select>
                                {selectedTechnician ? (
                                    <div className="rounded-lg border border-[#E5E0DB] bg-[#FAFAF9] p-4">
                                        <DetailList
                                            columns={2}
                                            items={[
                                                { label: 'Name', value: selectedTechnician.name },
                                                { label: 'Registration Number', value: selectedTechnician.registrationNumber, mono: true },
                                                { label: 'Company', value: selectedTechnician.employer ?? 'Independent technician' },
                                                { label: 'Province', value: selectedTechnician.province },
                                            ]}
                                        />
                                    </div>
                                ) : (
                                    <p className="text-sm text-[#57534E]">No registered technician is selected yet. Buyers come from the technician registry and their company is attached automatically.</p>
                                )}
                            </div>
                        ) : (
                            <FieldGrid>
                                <Input
                                    id="ledger-sourceName"
                                    label="Bought From"
                                    value={form.sourceName}
                                    onChange={(event) => update('sourceName', event.target.value)}
                                    error={fieldErrors.sourceName}
                                    wrapperClassName="sm:col-span-2"
                                    autoComplete="off"
                                />
                                <Select
                                    id="ledger-sourceType"
                                    label="Their Business Type"
                                    value={form.sourceType}
                                    onChange={(event) => update('sourceType', event.target.value as SaleFormState['sourceType'])}
                                >
                                    <option value="importer">Importer</option>
                                    <option value="distributor">Distributor</option>
                                    <option value="retailer">Retailer</option>
                                </Select>
                                <Select
                                    id="ledger-sourceProvince"
                                    label="Their Province"
                                    optional
                                    value={form.sourceProvince}
                                    onChange={(event) => update('sourceProvince', event.target.value)}
                                >
                                    <option value="">Not stated or outside Zimbabwe</option>
                                    {ZIMBABWE_PROVINCES.map(province => <option key={province.name} value={province.name}>{province.name}</option>)}
                                </Select>
                            </FieldGrid>
                        )}
                    </div>
                )}

                {step === 1 && (
                    <div className="space-y-5">
                        <FieldGrid>
                            <Select
                                id="ledger-refrigerant"
                                label="Refrigerant"
                                value={form.refrigerant}
                                onChange={(event) => update('refrigerant', event.target.value)}
                                error={fieldErrors.refrigerant}
                            >
                                {refrigerantOptions.map(refrigerant => <option key={refrigerant} value={refrigerant}>{refrigerant}</option>)}
                            </Select>
                            <Input
                                id="ledger-quantityKg"
                                label="Quantity (kg)"
                                type="number"
                                min="0"
                                step="0.1"
                                inputMode="decimal"
                                mono
                                value={form.quantityKg}
                                onChange={(event) => update('quantityKg', event.target.value)}
                                error={fieldErrors.quantityKg}
                                autoFocus
                            />
                            <Input
                                id="ledger-unitPriceUsd"
                                label="Unit Price per kg (USD)"
                                type="number"
                                min="0"
                                step="0.01"
                                inputMode="decimal"
                                mono
                                value={form.unitPriceUsd}
                                onChange={(event) => update('unitPriceUsd', event.target.value)}
                                error={fieldErrors.unitPriceUsd}
                            />
                            <Input
                                id="ledger-transactionDate"
                                label={isSale ? 'Sale Date' : 'Purchase Date'}
                                type="date"
                                mono
                                value={form.transactionDate}
                                onChange={(event) => update('transactionDate', event.target.value)}
                                error={fieldErrors.transactionDate}
                            />
                            <Input
                                id="ledger-invoiceNumber"
                                label="Invoice Number"
                                mono
                                value={form.invoiceNumber}
                                onChange={(event) => update('invoiceNumber', event.target.value)}
                                error={fieldErrors.invoiceNumber}
                                wrapperClassName="sm:col-span-2"
                                autoComplete="off"
                            />
                        </FieldGrid>
                        <Textarea
                            id="ledger-notes"
                            label="Notes"
                            optional
                            rows={3}
                            value={form.notes}
                            onChange={(event) => update('notes', event.target.value)}
                            placeholder="Delivery or compliance note"
                        />
                        <div className="space-y-3">
                            <Checkbox
                                label="Report already filed to NOU"
                                checked={form.reportedToNou}
                                onChange={(event) => update('reportedToNou', event.target.checked)}
                            />
                            {isSale && (
                                <Checkbox
                                    label="Shared with technician or client"
                                    checked={form.clientReported}
                                    onChange={(event) => update('clientReported', event.target.checked)}
                                />
                            )}
                        </div>
                    </div>
                )}

                {step === 2 && (
                    <div className="space-y-4">
                        <p className="text-sm text-[#57534E]">Check the figures. Once saved, this entry feeds your quota and NOU reporting.</p>
                        <div className="rounded-lg border border-[#E5E0DB] bg-[#FAFAF9] p-4">
                            <DetailList items={reviewItems} />
                        </div>
                    </div>
                )}

                {message && <Notice tone="danger" role="alert">{message}</Notice>}
            </form>
        </Modal>
    );
}
