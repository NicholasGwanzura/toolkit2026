'use client';

import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { createReorder, useSupplierApplications, useSupplierLedger } from '@/lib/api';
import { quotaUsage } from '@/lib/supplier-quota';
import { gasFamily } from '@/lib/supplier-gases';
import { co2eTonnes, isHcfcPhaseOut, reorderQuotaCheck, safetyGroupMeaning } from '@/lib/reorder-gas';
import { MAX_REORDER_KG } from '@/lib/server/reorder-validation';
import { RefrigerantAutocomplete, refrigerantLabel } from '@/components/RefrigerantAutocomplete';
import { GasDetailsCard, resolveGasByCode } from '@/components/refrigerant/GasDetailsCard';
import { Modal } from '@/components/ui/Modal';
import { Steps } from '@/components/ui/Steps';
import { DetailList } from '@/components/ui/DetailList';
import { Input, Textarea } from '@/components/ui/Field';
import { Notice } from '@/components/dashboard/DashboardCard';
import { BTN_PRIMARY, BTN_SECONDARY } from '@/components/supplier/styles';
import { cn } from '@/lib/utils';
import type { Refrigerant } from '@/types/index';

const STEPS = [
    { id: 'gas', label: 'Choose Gas', hint: 'What you are ordering' },
    { id: 'quantity', label: 'Quantity And Purpose', hint: 'How much and why' },
    { id: 'review', label: 'Review', hint: 'Check, then submit' },
];

type ReorderType = 'purchase' | 'recovery';
type Errors = { gas?: string; quantity?: string };

/** Purpose is fixed by the type of reorder and cannot be edited. */
export const reorderPurpose = (type: ReorderType) => (type === 'recovery' ? 'Return of recovered refrigerant' : 'Restocking');

const TYPE_OPTIONS: Array<{ value: ReorderType; title: string; detail: string }> = [
    { value: 'purchase', title: 'Purchase Of New Stock', detail: 'Buy refrigerant to sell or use' },
    { value: 'recovery', title: 'Return Of Recovered Refrigerant', detail: 'Send reclaimed gas back' },
];

export interface NewReorderFlowProps {
    onClose: () => void;
    onSubmitted: (message: string) => void;
}

/** The 3-step reorder flow: Choose Gas, Quantity And Purpose, Review. Mount it to open it, unmount to close it. */
export function NewReorderFlow({ onClose, onSubmitted }: NewReorderFlowProps) {
    const { data: applications } = useSupplierApplications();
    const { data: ledger } = useSupplierLedger();
    const approved = useMemo(() => (applications ?? []).find((a) => a.status === 'approved'), [applications]);
    const supplied = useMemo(() => approved?.refrigerantsSupplied ?? [], [approved]);

    const [step, setStep] = useState(0);
    const [gas, setGas] = useState<Refrigerant | null>(null);
    const [quickGases, setQuickGases] = useState<Refrigerant[]>([]);
    const [quickLoading, setQuickLoading] = useState(true);
    const [reorderType, setReorderType] = useState<ReorderType>('purchase');
    const [quantityKg, setQuantityKg] = useState('');
    const [notes, setNotes] = useState('');
    const [errors, setErrors] = useState<Errors>({});
    const [submitError, setSubmitError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    // Resolve each approved gas code to its WhatGas record. A code with no record is skipped.
    useEffect(() => {
        let cancelled = false;
        if (supplied.length === 0) { setQuickGases([]); setQuickLoading(applications === undefined); return; }
        setQuickLoading(true);
        Promise.all(supplied.map((code) => resolveGasByCode(code).catch(() => null))).then((found) => {
            if (cancelled) return;
            setQuickGases(found.filter((g): g is Refrigerant => g !== null));
            setQuickLoading(false);
        });
        return () => { cancelled = true; };
    }, [supplied, applications]);

    const quota = useMemo(
        () => quotaUsage({ sales: (ledger ?? []).filter((e) => e.direction === 'sale'), quotaKg: approved?.importQuotaKg, now: Date.now() }),
        [ledger, approved],
    );
    const qty = Number(quantityKg);
    const qtyValid = quantityKg.trim() !== '' && Number.isFinite(qty) && qty > 0;
    const quotaCheck = reorderQuotaCheck({ quantityKg: qtyValid ? qty : 0, quotaKg: quota.quotaKg, salesKg: quota.salesKg, reorderType });
    const co2e = reorderType === 'purchase' && qtyValid && gas ? co2eTonnes(qty, gas.gwp) : null;
    const hcfc = gas ? isHcfcPhaseOut(gas) : false;

    const validate = (index: number): Errors => {
        const next: Errors = {};
        if (index === 0 && !gas) next.gas = 'Choose a gas to continue.';
        if (index === 1) {
            if (!qtyValid) next.quantity = 'Enter a quantity greater than zero.';
            else if (qty > MAX_REORDER_KG) next.quantity = `A single reorder cannot exceed ${MAX_REORDER_KG.toLocaleString('en-GB')} kg.`;
        }
        return next;
    };

    const goTo = (target: number) => {
        for (let index = step; index < target; index++) {
            const found = validate(index);
            if (Object.keys(found).length > 0) {
                setErrors(found);
                setStep(index);
                const first = Object.keys(found)[0];
                document.getElementById(first === 'gas' ? 'reorder-gas-search' : `reorder-${first}`)?.focus();
                return;
            }
        }
        setErrors({});
        setSubmitError('');
        setStep(target);
    };

    const submit = async () => {
        const problem = [0, 1].find((index) => Object.keys(validate(index)).length > 0);
        if (problem !== undefined) { goTo(problem); return; }
        if (!gas) return;
        setSubmitting(true);
        setSubmitError('');
        try {
            const created = await createReorder({
                gasType: refrigerantLabel(gas),
                quantityKg: qty,
                purpose: reorderPurpose(reorderType),
                reorderType,
                supplierNotes: notes.trim(),
            });
            onSubmitted(`Reorder submitted: ${created.quantityKg} kg of ${created.gasType}, reference ${created.id.slice(0, 8).toUpperCase()}. Status: Pending HEVACRAZ review.`);
        } catch (err) {
            setSubmitError(err instanceof Error ? err.message : 'The reorder could not be submitted. Try again.');
            setSubmitting(false);
        }
    };

    const lastStep = step === 2;
    const meaning = gas ? safetyGroupMeaning(gas.ashraeSafetyGroup) : null;

    return (
        <Modal
            open
            onClose={onClose}
            title="New Gas Reorder"
            description="Choose the gas, say how much you need, then send it for HEVACRAZ review and NOU approval."
            size="lg"
            footer={
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <button type="button" onClick={step === 0 ? onClose : () => goTo(step - 1)} className={BTN_SECONDARY}>
                        {step === 0 ? 'Cancel' : (<><ArrowLeft className="h-4 w-4" aria-hidden="true" />Back</>)}
                    </button>
                    <button type="submit" form="reorder-flow-form" disabled={submitting} className={BTN_PRIMARY}>
                        {lastStep ? (submitting ? 'Submitting…' : 'Submit Reorder') : (<>Continue<ArrowRight className="h-4 w-4" aria-hidden="true" /></>)}
                    </button>
                </div>
            }
        >
            <form
                id="reorder-flow-form"
                noValidate
                onSubmit={(event) => { event.preventDefault(); if (lastStep) void submit(); else goTo(step + 1); }}
                className="space-y-6"
            >
                <Steps steps={STEPS} current={step} onStepClick={(index) => { setSubmitError(''); setStep(index); }} />

                {step === 0 && (
                    <div className="space-y-5">
                        {(quickLoading || quickGases.length > 0) && (
                            <section aria-label="Gases you supply" className="space-y-2">
                                <h3 className="text-sm font-semibold text-[#1C1917]">Gases You Supply</h3>
                                {quickLoading ? (
                                    <p className="text-sm text-[#57534E]">Loading your approved gases</p>
                                ) : (
                                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                        {quickGases.map((g) => {
                                            const selected = gas?.id === g.id;
                                            return (
                                                <button
                                                    key={g.id}
                                                    type="button"
                                                    aria-pressed={selected}
                                                    onClick={() => { setGas(g); setErrors({}); }}
                                                    className={cn(
                                                        'flex flex-col gap-0.5 border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309]',
                                                        selected ? 'border-[#1C1917] bg-[#FAFAF9]' : 'border-[#E5E0DB] bg-white hover:border-[#1C1917]',
                                                    )}
                                                >
                                                    <span className="font-mono text-sm font-semibold text-[#1C1917]">{refrigerantLabel(g)}</span>
                                                    <span className="text-xs text-[#57534E]">{g.odsName ?? g.chemicalNameList[0] ?? ''}</span>
                                                    <span className="font-mono text-xs text-[#78716C]">{gasFamily(g.chemicalType)}{g.ashraeSafetyGroup ? ` / ${g.ashraeSafetyGroup}` : ''}</span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}
                            </section>
                        )}

                        <div className="space-y-1">
                            <label htmlFor="reorder-gas-search" className="block text-sm font-medium text-[#1C1917]">
                                {quickGases.length > 0 ? 'Search For Another Gas' : 'Search For A Gas'}
                            </label>
                            <RefrigerantAutocomplete
                                label="Search Refrigerants"
                                value={gas}
                                onSelect={(g) => { setGas(g); setErrors({}); }}
                                placeholder="Search a refrigerant, for example R-410A"
                            />
                            {errors.gas && <p id="reorder-gas-error" role="alert" className="text-xs text-red-700">{errors.gas}</p>}
                        </div>

                        {gas && <GasDetailsCard refrigerant={gas} />}
                    </div>
                )}

                {step === 1 && gas && (
                    <div className="space-y-5">
                        <fieldset className="space-y-2">
                            <legend className="text-sm font-medium text-[#1C1917]">What Is This Reorder?</legend>
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                {TYPE_OPTIONS.map((option) => (
                                    <button
                                        key={option.value}
                                        type="button"
                                        aria-pressed={reorderType === option.value}
                                        onClick={() => setReorderType(option.value)}
                                        className={cn(
                                            'flex flex-col gap-0.5 border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309]',
                                            reorderType === option.value ? 'border-[#1C1917] bg-[#FAFAF9]' : 'border-[#E5E0DB] bg-white hover:border-[#1C1917]',
                                        )}
                                    >
                                        <span className="text-sm font-semibold text-[#1C1917]">{option.title}</span>
                                        <span className="text-xs text-[#57534E]">{option.detail}</span>
                                    </button>
                                ))}
                            </div>
                        </fieldset>

                        <Input
                            id="reorder-quantity"
                            label="Quantity (kg)"
                            type="number"
                            min="0.1"
                            step="0.1"
                            inputMode="decimal"
                            mono
                            value={quantityKg}
                            onChange={(event) => { setQuantityKg(event.target.value); setErrors((c) => ({ ...c, quantity: undefined })); }}
                            error={errors.quantity}
                            hint="For example 50"
                        />

                        {reorderType === 'purchase' && quotaCheck.hasQuota && (
                            <DetailList
                                columns={2}
                                items={[
                                    { label: 'Annual Import Quota', value: `${quota.quotaKg?.toLocaleString('en-GB')} kg`, mono: true },
                                    { label: 'Remaining This Year', value: `${quotaCheck.remainingKg?.toLocaleString('en-GB')} kg`, mono: true },
                                ]}
                            />
                        )}
                        {quotaCheck.exceeds && (
                            <Notice tone="warning" role="status">
                                This is <span className="font-mono">{quotaCheck.overByKg.toLocaleString('en-GB')} kg</span> more than your remaining import quota. You can still submit it, but HEVACRAZ and NOU will see the difference.
                            </Notice>
                        )}
                        {hcfc && (
                            <Notice tone="warning" role="status">
                                {refrigerantLabel(gas)} is an HCFC and is being phased out. This reorder needs NOU approval.
                            </Notice>
                        )}
                        {co2e !== null && (
                            <p className="text-sm text-[#44403C]">
                                CO₂ equivalent: <span className="font-mono">{co2e.toLocaleString('en-GB')} tonnes</span>
                                <span className="text-[#57534E]"> (quantity x GWP / 1000)</span>
                            </p>
                        )}

                        <DetailList columns={1} items={[{ label: 'Purpose', value: reorderPurpose(reorderType) }]} />
                        <Textarea
                            id="reorder-notes"
                            label="Supplier Notes"
                            optional
                            rows={3}
                            value={notes}
                            onChange={(event) => setNotes(event.target.value)}
                            hint="Anything else the reviewer should know."
                        />
                    </div>
                )}

                {step === 2 && gas && (
                    <div className="space-y-5">
                        {submitError && <Notice tone="danger" role="alert">{submitError}</Notice>}
                        {quotaCheck.exceeds && (
                            <Notice tone="warning">This reorder is above your remaining import quota by <span className="font-mono">{quotaCheck.overByKg.toLocaleString('en-GB')} kg</span>.</Notice>
                        )}
                        {hcfc && <Notice tone="warning">HCFC phase-out gas. NOU approval is required.</Notice>}
                        <DetailList
                            columns={2}
                            items={[
                                { label: 'Gas', value: refrigerantLabel(gas), mono: true },
                                { label: 'Name', value: gas.odsName ?? gas.chemicalNameList[0] ?? '—' },
                                { label: 'Family', value: gasFamily(gas.chemicalType) },
                                { label: 'Safety Group', value: gas.ashraeSafetyGroup ? `${gas.ashraeSafetyGroup}${meaning ? `: ${meaning}` : ''}` : '—' },
                                { label: 'GWP', value: gas.gwp ?? '—', mono: true },
                                { label: 'CO₂ Equivalent', value: co2e !== null ? `${co2e.toLocaleString('en-GB')} tonnes` : '—', mono: true },
                                { label: 'Quantity', value: `${qty.toLocaleString('en-GB')} kg`, mono: true },
                                { label: 'Type', value: reorderType === 'purchase' ? 'Purchase of new stock' : 'Return of recovered refrigerant' },
                                { label: 'Purpose', value: reorderPurpose(reorderType) },
                                { label: 'Supplier Notes', value: notes.trim() || 'None' },
                            ]}
                        />
                        <div className="border border-[#E5E0DB] bg-[#FAFAF9] p-4">
                            <p className="text-sm font-semibold text-[#1C1917]">Approval Path</p>
                            <p className="mt-1 text-sm text-[#44403C]">HEVACRAZ review, then NOU approval. You are notified at each stage.</p>
                        </div>
                    </div>
                )}
            </form>
        </Modal>
    );
}
