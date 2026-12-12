'use client';

import { useState } from 'react';
import { useAuth } from '@/lib/auth';
import {
    useReorders,
    createReorder,
} from '@/lib/api';
import { RefrigerantAutocomplete, refrigerantLabel } from '@/components/RefrigerantAutocomplete';
import type { SupplierReorder, ReorderStatus } from '@/lib/platformStore';
import type { Refrigerant } from '@/types/index';

const STATUS_LABEL: Record<ReorderStatus, string> = {
    pending_hevacraz: 'Pending HEVACRAZ',
    pending_nou: 'Pending NOU',
    approved: 'Approved',
    rejected: 'Rejected',
};

const STATUS_STYLE: Record<ReorderStatus, string> = {
    pending_hevacraz: 'bg-amber-50 text-amber-700 border-amber-200',
    pending_nou: 'bg-blue-50 text-blue-700 border-blue-200',
    approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    rejected: 'bg-rose-50 text-rose-700 border-rose-200',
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
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <div className="h-8 w-8 border-2 border-gray-300 border-t-blue-500 rounded-full animate-spin" />
            </div>
        );
    }

    if (!session || (session.role !== 'vendor' && session.role !== 'org_admin')) {
        return (
            <div className="rounded-lg border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
                Access restricted. This page is for vendors and admins only.
            </div>
        );
    }

    if (error) {
        return <div className="p-8 text-sm text-red-600">Failed to load. {error.message}</div>;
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

    return (
        <div className="space-y-8">
            <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
                <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gray-400">Vendor workspace</p>
                    <h1 className="text-2xl font-bold text-gray-900">Gas Reorder Requests</h1>
                    <p className="max-w-2xl text-sm leading-6 text-gray-600">
                        Submit a refrigerant reorder request. Each request goes through HEVACRAZ review, then NOU approval before it is cleared.
                    </p>
                </div>
            </div>

            <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
                <h2 className="text-base font-semibold text-gray-900">Submit reorder request</h2>
                <p className="mt-1 text-sm text-gray-500">All fields except supplier notes are required.</p>

                {successMsg && (
                    <div role="status" className="mt-4 border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">
                        {successMsg}
                    </div>
                )}

                {errors.submit && (
                    <div role="alert" className="mt-4 border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                        {errors.submit}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="mt-6 grid gap-5 md:grid-cols-2">
                    <fieldset id="reorder-gas" tabIndex={-1} aria-describedby={errors.gasType ? 'reorder-gasType-error' : undefined}>
                        <legend className="block text-xs font-semibold uppercase tracking-[0.18em] text-gray-500">
                            Gas type
                        </legend>
                        <div className="mt-2">
                            <RefrigerantAutocomplete
                                label="Gas type"
                                value={refrigerant}
                                onSelect={setRefrigerant}
                                placeholder="Search refrigerant — e.g. R-410A, R-32…"
                            />
                        </div>
                        {errors.gasType && <p id="reorder-gasType-error" role="alert" className="mt-1 text-xs text-rose-600">{errors.gasType}</p>}
                    </fieldset>

                    <div>
                        <label htmlFor="reorder-quantityKg" className="block text-xs font-semibold uppercase tracking-[0.18em] text-gray-500">
                            Quantity (kg)
                        </label>
                        <input
                            id="reorder-quantityKg"
                            aria-invalid={Boolean(errors.quantityKg)}
                            aria-describedby={errors.quantityKg ? 'reorder-quantityKg-error' : undefined}
                            type="number"
                            min="0.1"
                            step="0.1"
                            value={quantityKg}
                            onChange={e => setQuantityKg(e.target.value)}
                            placeholder="e.g. 50"
                            className="mt-2 w-full border border-gray-300 px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                        />
                        {errors.quantityKg && <p id="reorder-quantityKg-error" className="mt-1 text-xs text-rose-600">{errors.quantityKg}</p>}
                    </div>

                    <div className="md:col-span-2">
                        <label className="block text-xs font-semibold uppercase tracking-[0.18em] text-gray-500" htmlFor="reorder-type">
                            What is this reorder?
                        </label>
                        <select
                            id="reorder-type"
                            value={reorderType}
                            onChange={e => setReorderType(e.target.value as 'purchase' | 'recovery')}
                            className="mt-2 w-full border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                        >
                            <option value="purchase">Purchase of new stock</option>
                            <option value="recovery">Return of recovered refrigerant</option>
                        </select>
                    </div>

                    <div className="md:col-span-2">
                        <label htmlFor="reorder-purpose" className="block text-xs font-semibold uppercase tracking-[0.18em] text-gray-500">
                            Purpose
                        </label>
                        <input
                            id="reorder-purpose"
                            aria-invalid={Boolean(errors.purpose)}
                            aria-describedby={errors.purpose ? 'reorder-purpose-error' : undefined}
                            type="text"
                            value={purpose}
                            onChange={e => setPurpose(e.target.value)}
                            placeholder="Brief description of intended use"
                            className="mt-2 w-full border border-gray-300 px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                        />
                        {errors.purpose && <p id="reorder-purpose-error" className="mt-1 text-xs text-rose-600">{errors.purpose}</p>}
                    </div>

                    <div className="md:col-span-2">
                        <label htmlFor="reorder-notes" className="block text-xs font-semibold uppercase tracking-[0.18em] text-gray-500">
                            Supplier notes <span className="normal-case font-normal text-gray-500">(optional)</span>
                        </label>
                        <textarea
                            id="reorder-notes"
                            value={supplierNotes}
                            onChange={e => setSupplierNotes(e.target.value)}
                            rows={3}
                            placeholder="Any additional notes for the reviewer"
                            className="mt-2 w-full border border-gray-300 px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                        />
                    </div>

                    <div className="md:col-span-2">
                        <button
                            type="submit"
                            disabled={submitting}
                            className="inline-flex items-center gap-2 bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
                        >
                            {submitting ? 'Submitting...' : 'Submit reorder request'}
                        </button>
                    </div>
                </form>
            </div>

            <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
                <h2 className="text-base font-semibold text-gray-900">Your reorder history</h2>
                <p className="mt-1 text-sm text-gray-500">{myReorders.length} request{myReorders.length !== 1 ? 's' : ''} linked to your account.</p>

                {myReorders === undefined ? (
                    <div className="p-8 text-sm text-slate-500">Loading...</div>
                ) : myReorders.length === 0 ? (
                    <div className="mt-6 rounded-lg border border-dashed border-gray-200 bg-gray-50 p-6 text-sm text-gray-500">
                        No reorder requests yet. Submit your first request above.
                    </div>
                ) : (
                    <div className="mt-6 space-y-4">
                        {myReorders.map(reorder => (
                            <div key={reorder.id} className="rounded-lg border border-gray-200 bg-gray-50 p-5">
                                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                    <div className="space-y-1">
                                        <div className="flex flex-wrap items-center gap-3">
                                            <span className="text-sm font-bold text-gray-900">{reorder.gasType}</span>
                                            <span className="text-sm text-gray-600">{reorder.quantityKg} kg</span>
                                            <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] ${STATUS_STYLE[reorder.status]}`}>
                                                {STATUS_LABEL[reorder.status]}
                                            </span>
                                        </div>
                                        <p className="text-sm text-gray-600">{reorder.purpose}</p>
                                        {reorder.supplierNotes && (
                                            <p className="text-xs text-gray-400 italic">Note: {reorder.supplierNotes}</p>
                                        )}
                                    </div>
                                </div>

                                <div className="mt-4 flex flex-wrap gap-4 text-xs text-gray-500">
                                    <span>
                                        <span className="font-semibold text-gray-700">Submitted:</span> {formatDate(reorder.createdAt)}
                                    </span>
                                    {reorder.hevacrazReviewedAt && (
                                        <span>
                                            <span className="font-semibold text-gray-700">HEVACRAZ reviewed:</span> {formatDate(reorder.hevacrazReviewedAt)}
                                        </span>
                                    )}
                                    {reorder.nouReviewedAt && (
                                        <span>
                                            <span className="font-semibold text-gray-700">NOU reviewed:</span> {formatDate(reorder.nouReviewedAt)}
                                        </span>
                                    )}
                                </div>

                                {reorder.status === 'rejected' && reorder.rejectionReason && (
                                    <div className="mt-4 border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                                        <span className="font-semibold">Rejection reason</span>
                                        {reorder.rejectedBy && (
                                            <span className="ml-1 text-xs text-rose-500">({reorder.rejectedBy === 'hevacraz' ? 'HEVACRAZ' : 'NOU'})</span>
                                        )}
                                        : {reorder.rejectionReason}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
