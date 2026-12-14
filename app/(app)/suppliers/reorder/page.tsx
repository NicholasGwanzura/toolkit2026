'use client';

import { useState } from 'react';
import { useAuth } from '@/lib/auth';
import {
    useReorders,
    createReorder,
} from '@/lib/api';
import { RefrigerantAutocomplete, refrigerantLabel } from '@/components/RefrigerantAutocomplete';
import type { SupplierReorder, ReorderStatus } from '@/lib/platformStore';
import { DashboardHeader, Notice, Panel, PanelEmpty, PanelLoading, StatusPill, type PillTone } from '@/components/dashboard/DashboardCard';
import { BTN_PRIMARY, HINT, INPUT, LABEL } from '@/components/supplier/styles';
import { PackageOpen } from 'lucide-react';
import type { Refrigerant } from '@/types/index';

const STATUS_LABEL: Record<ReorderStatus, string> = {
    pending_hevacraz: 'Pending HEVACRAZ',
    pending_nou: 'Pending NOU',
    approved: 'Approved',
    rejected: 'Rejected',
};

const STATUS_TONE: Record<ReorderStatus, PillTone> = {
    pending_hevacraz: 'warning',
    pending_nou: 'warning',
    approved: 'ok',
    rejected: 'danger',
};

function formatDate(iso: string) {
    return new Intl.DateTimeFormat('en-ZW', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));
}

export default function ReorderPage() {
    const { user: session, isLoading } = useAuth();
    const { data: reorders, error } = useReorders();

    const [refrigerant, setRefrigerant] = useState<Refrigerant | null>(null);
    const [quantityKg, setQuantityKg] = useState<string>('');
    const [purpose, setPurpose] = useState('');
    const [reorderType, setReorderType] = useState<'purchase' | 'recovery'>('purchase');
    const [supplierNotes, setSupplierNotes] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [successMsg, setSuccessMsg] = useState('');
    const [errors, setErrors] = useState<Record<string, string>>({});

    if (isLoading) {
        return <PanelLoading label="Loading reorders" className="h-40" />;
    }

    if (!session || (session.role !== 'vendor' && session.role !== 'org_admin')) {
        return <Notice tone="danger" role="alert">Access restricted. This page is for vendors and admins only.</Notice>;
    }

    if (error) {
        return <Notice tone="danger" role="alert">Failed to load reorders. {error.message}</Notice>;
    }

    function validate() {
        const next: Record<string, string> = {};
        if (!refrigerant) next.gasType = 'Search and select a gas type.';
        const qty = parseFloat(quantityKg);
        if (!quantityKg || isNaN(qty) || qty <= 0) next.quantityKg = 'Enter a valid quantity greater than zero.';
        if (!purpose.trim()) next.purpose = 'Provide a purpose for this reorder.';
        return next;
    }

    async function handleSubmit(event: React.FormEvent) {
        event.preventDefault();
        setSuccessMsg('');
        const errs = validate();
        if (Object.keys(errs).length > 0) {
            setErrors(errs);
            const first = Object.keys(errs)[0];
            document.getElementById(first === 'gasType' ? 'reorder-gas' : `reorder-${first}`)?.focus();
            return;
        }
        setErrors({});
        setSubmitting(true);

        try {
            const created = await createReorder({
                gasType: refrigerant ? refrigerantLabel(refrigerant) : '',
                quantityKg: parseFloat(quantityKg),
                purpose: purpose.trim(),
                reorderType,
                supplierNotes: supplierNotes.trim(),
            });
            setRefrigerant(null);
            setQuantityKg('');
            setPurpose('');
            setSupplierNotes('');
            // Stays on screen until the next submission, so nobody sends it twice.
            setSuccessMsg(`Reorder request submitted: ${created.quantityKg} kg of ${created.gasType}, reference ${created.id.slice(0, 8).toUpperCase()}. Status: Pending HEVACRAZ review.`);
        } catch (err) {
            setErrors({ submit: (err as Error).message });
        } finally {
            setSubmitting(false);
        }
    }

    const myReorders: SupplierReorder[] = reorders ?? [];
    const qty = parseFloat(quantityKg);
    const missing = [
        !refrigerant && 'a gas type',
        !(qty > 0) && 'a quantity above zero',
        !purpose.trim() && 'a purpose',
    ].filter(Boolean) as string[];
    const ready = missing.length === 0;

    return (
        <div className="mx-auto max-w-4xl space-y-6">
            <DashboardHeader
                title="Gas Reorder Requests"
                subtitle="Each request goes through HEVACRAZ review, then NOU approval, before it is cleared."
            />

            <Panel title="Submit a Reorder Request" subtitle="All fields except supplier notes are required.">
                <div className="space-y-4 p-5 sm:p-6">
                    {successMsg && <Notice tone="success" role="status">{successMsg}</Notice>}
                    {errors.submit && <Notice tone="danger" role="alert">{errors.submit}</Notice>}

                    <form onSubmit={handleSubmit} className="grid gap-5 md:grid-cols-2">
                        <fieldset id="reorder-gas" tabIndex={-1} aria-describedby={errors.gasType ? 'reorder-gasType-error' : undefined}>
                            <legend className={LABEL}>Gas type</legend>
                            <div className="mt-1">
                                <RefrigerantAutocomplete
                                    label="Gas Type"
                                    value={refrigerant}
                                    onSelect={setRefrigerant}
                                    placeholder="Search a refrigerant, for example R-410A"
                                />
                            </div>
                            {errors.gasType && <p id="reorder-gasType-error" role="alert" className="mt-1 text-xs text-red-700">{errors.gasType}</p>}
                        </fieldset>

                        <div>
                            <label htmlFor="reorder-quantityKg" className={LABEL}>Quantity (kg)</label>
                            <input
                                id="reorder-quantityKg"
                                aria-invalid={Boolean(errors.quantityKg)}
                                aria-describedby={errors.quantityKg ? 'reorder-quantityKg-error' : 'reorder-quantityKg-hint'}
                                type="number"
                                min="0.1"
                                step="0.1"
                                inputMode="decimal"
                                value={quantityKg}
                                onChange={e => setQuantityKg(e.target.value)}
                                className={`${INPUT} mt-1`}
                            />
                            {errors.quantityKg
                                ? <p id="reorder-quantityKg-error" className="mt-1 text-xs text-red-700">{errors.quantityKg}</p>
                                : <p id="reorder-quantityKg-hint" className={HINT}>For example 50</p>}
                        </div>

                        <div className="md:col-span-2">
                            <label className={LABEL} htmlFor="reorder-type">What is this reorder?</label>
                            <select
                                id="reorder-type"
                                value={reorderType}
                                onChange={e => setReorderType(e.target.value as 'purchase' | 'recovery')}
                                className={`${INPUT} mt-1`}
                            >
                                <option value="purchase">Purchase of new stock</option>
                                <option value="recovery">Return of recovered refrigerant</option>
                            </select>
                        </div>

                        <div className="md:col-span-2">
                            <label htmlFor="reorder-purpose" className={LABEL}>Purpose</label>
                            <input
                                id="reorder-purpose"
                                aria-invalid={Boolean(errors.purpose)}
                                aria-describedby={errors.purpose ? 'reorder-purpose-error' : 'reorder-purpose-hint'}
                                type="text"
                                value={purpose}
                                onChange={e => setPurpose(e.target.value)}
                                className={`${INPUT} mt-1`}
                            />
                            {errors.purpose
                                ? <p id="reorder-purpose-error" className="mt-1 text-xs text-red-700">{errors.purpose}</p>
                                : <p id="reorder-purpose-hint" className={HINT}>A short description of the intended use, for example restocking for commercial installations.</p>}
                        </div>

                        <div className="md:col-span-2">
                            <label htmlFor="reorder-notes" className={LABEL}>
                                Supplier notes <span className="font-normal text-[#57534E]">(optional)</span>
                            </label>
                            <textarea
                                id="reorder-notes"
                                value={supplierNotes}
                                onChange={e => setSupplierNotes(e.target.value)}
                                rows={3}
                                className={`${INPUT} mt-1`}
                            />
                            <p className={HINT}>Anything else the reviewer should know.</p>
                        </div>

                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center md:col-span-2">
                            <button type="submit" disabled={submitting || !ready} className={BTN_PRIMARY}>
                                {submitting ? 'Submitting…' : 'Submit Reorder Request'}
                            </button>
                            {!ready && <p className="text-xs text-[#57534E]">Still needed: {missing.join(', ')}.</p>}
                        </div>
                    </form>
                </div>
            </Panel>

            <Panel
                title="Your Reorder History"
                subtitle={reorders === undefined ? 'Loading your requests' : `${myReorders.length} request${myReorders.length !== 1 ? 's' : ''} linked to your account`}
            >
                {reorders === undefined ? (
                    <div className="p-4"><PanelLoading label="Loading reorder history" className="h-32" /></div>
                ) : myReorders.length === 0 ? (
                    <PanelEmpty icon={PackageOpen}>No reorder requests yet. Submit your first request above.</PanelEmpty>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[640px] text-left text-sm">
                            <thead className="border-b border-[#E5E0DB] bg-[#FAFAF9] text-xs font-semibold text-[#57534E]">
                                <tr>
                                    <th scope="col" className="px-5 py-3">Request</th>
                                    <th scope="col" className="px-3 py-3">Submitted</th>
                                    <th scope="col" className="px-3 py-3">Reviews</th>
                                    <th scope="col" className="px-5 py-3">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#E5E0DB]">
                                {myReorders.map(reorder => (
                                    <tr key={reorder.id} className="align-top">
                                        <td className="px-5 py-3">
                                            <p className="font-semibold text-[#1C1917]">{reorder.gasType} <span className="font-normal text-[#44403C]">· {reorder.quantityKg} kg</span></p>
                                            <p className="text-xs text-[#57534E]">{reorder.purpose}</p>
                                            {reorder.supplierNotes && <p className="text-xs italic text-[#78716C]">Note: {reorder.supplierNotes}</p>}
                                            {reorder.status === 'rejected' && reorder.rejectionReason && (
                                                <p className="mt-1 text-xs font-medium text-red-800">
                                                    Rejected by {reorder.rejectedBy === 'hevacraz' ? 'HEVACRAZ' : 'NOU'}: {reorder.rejectionReason}
                                                </p>
                                            )}
                                        </td>
                                        <td className="whitespace-nowrap px-3 py-3 text-[#44403C]">{formatDate(reorder.createdAt)}</td>
                                        <td className="px-3 py-3 text-xs text-[#57534E]">
                                            {reorder.hevacrazReviewedAt ? <p>HEVACRAZ {formatDate(reorder.hevacrazReviewedAt)}</p> : null}
                                            {reorder.nouReviewedAt ? <p>NOU {formatDate(reorder.nouReviewedAt)}</p> : null}
                                            {!reorder.hevacrazReviewedAt && !reorder.nouReviewedAt && <p>Not reviewed yet</p>}
                                        </td>
                                        <td className="px-5 py-3"><StatusPill tone={STATUS_TONE[reorder.status]}>{STATUS_LABEL[reorder.status]}</StatusPill></td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </Panel>
        </div>
    );
}
