'use client';

import { useState } from 'react';
import { Check, X, FileText, Clock, AlertCircle, ChevronDown, Image as ImageIcon, ListChecks } from 'lucide-react';
import { useCocRequests, reviewCocRequest } from '@/lib/api';
import type { CocRequest } from '@/types/index';
import { CocPdfButton } from '@/components/CocPdfButton';
import { useConfirm } from '@/components/admin/useConfirm';
import { useToast } from '@/components/ui/Toast';
import { Modal } from '@/components/ui/Modal';
import { Pager } from '@/components/ui/Pager';
import { controlClass } from '@/components/ui/field-styles';

const REVIEWED_PAGE_SIZE = 20;

/** "COLD_ROOM" -> "Cold room". Anything already written for people is left alone. */
function plainLabel(value: string) {
    if (!/^[A-Z0-9_]+$/.test(value) || !value.includes('_')) return value;
    const words = value.replace(/_/g, ' ').toLowerCase();
    return words.charAt(0).toUpperCase() + words.slice(1);
}

const STATUS_STYLE: Record<string, string> = {
    submitted: 'bg-amber-50 text-amber-700 border-amber-200',
    approved: 'bg-[#EEF3EE] text-[#2F4A2F] border-[#5A7D5A]/30',
    rejected: 'bg-red-50 text-red-700 border-red-200',
};

function formatDate(iso: string) {
    return new Intl.DateTimeFormat('en-ZW', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));
}

export default function AdminCocRequestsPage() {
    const { data: requests, isLoading } = useCocRequests();
    const [busyId, setBusyId] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [expandedId, setExpandedId] = useState<string | null>(null);
    const [rejectingId, setRejectingId] = useState<string | null>(null);
    const [rejectNote, setRejectNote] = useState('');
    const [noteError, setNoteError] = useState(false);
    const [reviewedSearch, setReviewedSearch] = useState('');
    const [reviewedPage, setReviewedPage] = useState(1);
    const { confirm, dialog } = useConfirm();
    const { success } = useToast();

    const handleApprove = async (request: CocRequest) => {
        if (!(await confirm({
            title: `Approve the certificate for ${request.clientName}?`,
            description: `This issues certificate ${request.certificateNumber} to ${request.technicianName}. Anyone with the link or QR code can verify it.`,
            confirmLabel: 'Approve and Issue',
        }))) return;
        await handleReview(request.id, 'approve');
    };

    const handleReview = async (id: string, action: 'approve' | 'reject', notes?: string) => {
        setError(null);
        if (action === 'reject' && !notes?.trim()) {
            setNoteError(true);
            return;
        }
        setBusyId(id);
        try {
            await reviewCocRequest(id, action, notes);
            success(action === 'approve' ? 'Certificate approved and issued.' : 'Request rejected.');
            setRejectingId(null);
            setRejectNote('');
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to update request');
        } finally {
            setBusyId(null);
        }
    };

    const pending = requests?.filter(r => r.status === 'submitted') ?? [];
    const reviewed = requests?.filter(r => r.status !== 'submitted') ?? [];
    const term = reviewedSearch.trim().toLowerCase();
    const matching = term
        ? reviewed.filter(r => [r.clientName, r.certificateNumber, r.technicianName].some(v => v.toLowerCase().includes(term)))
        : reviewed;
    const currentPage = Math.min(reviewedPage, Math.max(1, Math.ceil(matching.length / REVIEWED_PAGE_SIZE)));
    const reviewedOnPage = matching.slice((currentPage - 1) * REVIEWED_PAGE_SIZE, currentPage * REVIEWED_PAGE_SIZE);

    return (
        <div className="space-y-6">
            {dialog}
            <div>
                <h1 className="text-2xl font-bold text-[#1C1917]">Certificate of Conformity Requests</h1>
                <p className="mt-1 text-[#78716C]">
                    Review technician-submitted installation compliance requests. Approving generates a
                    verifiable certificate with QR code.
                </p>
            </div>

            {error && (
                <div className="rounded-lg flex items-center gap-2 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    {error}
                </div>
            )}

            <div className="rounded-lg border border-[#E5E0DB] bg-white shadow-sm">
                <div className="flex items-center gap-2 border-b border-[#E5E0DB] px-5 py-4">
                    <Clock className="h-4 w-4 text-amber-500" />
                    <h2 className="text-sm font-semibold text-[#1C1917]">Pending Review ({pending.length})</h2>
                </div>

                {isLoading ? (
                    <div className="p-8 text-center text-sm text-[#78716C]">Loading…</div>
                ) : pending.length === 0 ? (
                    <div className="p-8 text-center text-sm text-[#78716C]">No pending requests.</div>
                ) : (
                    <div className="divide-y divide-[#E5E0DB]">
                        {pending.map(request => (
                            <div key={request.id} className="px-5 py-4">
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div className="min-w-0">
                                        <p className="text-sm font-semibold text-[#1C1917]">{request.clientName}</p>
                                        <p className="mt-0.5 text-xs text-[#78716C]">
                                            {request.certificateNumber} · {request.technicianName} · {request.location}
                                        </p>
                                        <p className="mt-0.5 text-xs text-[#78716C]">
                                            {plainLabel(request.equipmentType)} {request.serialNumber ? `· S/N ${request.serialNumber}` : ''} · Submitted {formatDate(request.submittedAt)}
                                        </p>
                                        {request.details && (
                                            <p className="mt-2 max-w-xl text-xs text-[#57534E]">{request.details}</p>
                                        )}
                                    </div>
                                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() => setExpandedId(expandedId === request.id ? null : request.id)}
                                            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#E5E0DB] px-3 py-1.5 text-xs font-semibold text-[#44403C] hover:bg-[#FAFAF9]"
                                        >
                                            <ChevronDown className={`h-3.5 w-3.5 transition ${expandedId === request.id ? 'rotate-180' : ''}`} />
                                            Review File
                                        </button>
                                        <button
                                            onClick={() => {
                                                setRejectingId(rejectingId === request.id ? null : request.id);
                                                setRejectNote('');
                                                setNoteError(false);
                                                setExpandedId(request.id);
                                            }}
                                            disabled={busyId === request.id}
                                            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                                        >
                                            <X className="h-3.5 w-3.5" /> Reject
                                        </button>
                                    </div>
                                </div>
                                {expandedId === request.id && (
                                    <CocReviewDrilldown
                                        request={request}
                                        rejecting={rejectingId === request.id}
                                        rejectNote={rejectNote}
                                        onRejectNoteChange={(value) => { setRejectNote(value); setNoteError(false); }}
                                        noteError={noteError}
                                        onApprove={() => void handleApprove(request)}
                                        onCancelReject={() => {
                                            setRejectingId(null);
                                            setRejectNote('');
                                        }}
                                        onConfirmReject={() => handleReview(request.id, 'reject', rejectNote)}
                                        busy={busyId === request.id}
                                    />
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <div className="rounded-lg border border-[#E5E0DB] bg-white shadow-sm">
                <div className="flex items-center gap-2 border-b border-[#E5E0DB] px-5 py-4">
                    <FileText className="h-4 w-4 text-[#A8A29E]" />
                    <h2 className="text-sm font-semibold text-[#1C1917]">Reviewed ({reviewed.length})</h2>
                    {reviewed.length > 0 && (
                        <input
                            type="search"
                            value={reviewedSearch}
                            onChange={(e) => { setReviewedSearch(e.target.value); setReviewedPage(1); }}
                            placeholder="Search client, certificate or technician"
                            aria-label="Search reviewed requests"
                            className={controlClass('input', { size: 'sm', className: 'ml-auto w-72 max-w-full' })}
                        />
                    )}
                </div>
                {reviewed.length === 0 ? (
                    <div className="p-8 text-center text-sm text-[#78716C]">No reviewed requests yet.</div>
                ) : matching.length === 0 ? (
                    <div className="p-8 text-center text-sm text-[#78716C]">No reviewed requests match.</div>
                ) : (
                    <div className="divide-y divide-[#E5E0DB]">
                        {reviewedOnPage.map(request => (
                            <div key={request.id} className="px-5 py-4">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-semibold text-[#1C1917]">{request.clientName}</p>
                                        <p className="mt-0.5 text-xs text-[#78716C]">
                                            {request.certificateNumber} · {request.technicianName} · reviewed by {request.reviewedBy}
                                        </p>
                                        {request.reviewNote && (
                                            <p className="mt-1 text-xs text-red-600">Review note: {request.reviewNote}</p>
                                        )}
                                    </div>
                                    <div className="flex shrink-0 items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() => setExpandedId(expandedId === request.id ? null : request.id)}
                                            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#E5E0DB] px-2.5 py-1.5 text-xs font-semibold text-[#44403C] transition hover:bg-[#FAFAF9]"
                                        >
                                            <ChevronDown className={`h-3.5 w-3.5 transition ${expandedId === request.id ? 'rotate-180' : ''}`} />
                                            Details
                                        </button>
                                        <span className={`border px-2 py-0.5 text-[11px] font-bold capitalize ${STATUS_STYLE[request.status]}`}>
                                            {request.status}
                                        </span>
                                        {request.status === 'approved' && <CocPdfButton request={request} />}
                                    </div>
                                </div>
                                {expandedId === request.id && <CocReviewDrilldown request={request} />}
                            </div>
                        ))}
                    </div>
                )}
                {matching.length > REVIEWED_PAGE_SIZE && (
                    <Pager page={currentPage} pageSize={REVIEWED_PAGE_SIZE} total={matching.length} onPage={setReviewedPage} />
                )}
            </div>
        </div>
    );
}

function CocReviewDrilldown({
    request,
    rejecting = false,
    rejectNote = '',
    onRejectNoteChange,
    onCancelReject,
    onConfirmReject,
    onApprove,
    noteError = false,
    busy,
}: {
    request: CocRequest;
    rejecting?: boolean;
    rejectNote?: string;
    onRejectNoteChange?: (value: string) => void;
    onCancelReject?: () => void;
    onConfirmReject?: () => void;
    /** Set for pending requests: approval sits below the evidence, so the file is open when deciding. */
    onApprove?: () => void;
    noteError?: boolean;
    busy?: boolean;
}) {
    const checked = request.checklistSnapshot?.items.filter(item => item.checked).length ?? 0;
    const total = request.checklistSnapshot?.items.length ?? 0;
    const [enlarged, setEnlarged] = useState<number | null>(null);

    return (
        <div className="mt-4 rounded-xl border border-[#E5E0DB] bg-[#FAFAF9] p-4">
            <div className="grid gap-4 lg:grid-cols-3">
                <div className="rounded-lg border border-white bg-white p-4 shadow-sm">
                    <p className="text-xs font-bold text-[#78716C]">Application drilldown</p>
                    <dl className="mt-3 space-y-2 text-sm">
                        <div><dt className="text-[#78716C]">Installation</dt><dd className="font-medium text-[#1C1917]">{request.installationId ?? 'Manual CoC request'}</dd></div>
                        <div><dt className="text-[#78716C]">Planner job</dt><dd className="font-medium text-[#1C1917]">{request.plannerJobId ?? 'Not linked'}</dd></div>
                        <div><dt className="text-[#78716C]">Serial number</dt><dd className="font-medium text-[#1C1917]">{request.serialNumber ?? 'Not provided'}</dd></div>
                        <div><dt className="text-[#78716C]">Compliance attestation</dt><dd className="font-medium text-[#1C1917]">{request.complianceCheck ? 'Confirmed by technician' : 'Missing'}</dd></div>
                    </dl>
                </div>

                <div className="rounded-lg border border-white bg-white p-4 shadow-sm">
                    <div className="flex items-center gap-2">
                        <ListChecks className="h-4 w-4 text-[#5A7D5A]" />
                        <p className="text-xs font-bold text-[#78716C]">Checklist evidence</p>
                    </div>
                    {request.checklistSnapshot ? (
                        <div className="mt-3">
                            <p className="text-sm font-semibold text-[#1C1917]">
                                {checked}/{total} checks completed · {plainLabel(request.checklistSnapshot.checklistType)}
                            </p>
                            <p className="mt-1 text-xs text-[#78716C]">Saved {formatDate(request.checklistSnapshot.completedAt)}</p>
                            <ul className="mt-3 max-h-48 space-y-1 overflow-auto text-xs text-[#57534E]" tabIndex={0} aria-label={`All ${total} checklist items`}>
                                {request.checklistSnapshot.items.map(item => (
                                    <li key={item.id} className={item.checked ? 'text-[#2F4A2F]' : 'text-[#78716C]'}>
                                        {item.checked ? '✓' : '○'} {item.text}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ) : (
                        <p className="mt-3 text-sm text-amber-700">No checklist snapshot attached.</p>
                    )}
                </div>

                <div className="rounded-lg border border-white bg-white p-4 shadow-sm">
                    <div className="flex items-center gap-2">
                        <ImageIcon className="h-4 w-4 text-[#5A7D5A]" />
                        <p className="text-xs font-bold text-[#78716C]">Evidence images</p>
                    </div>
                    {request.evidenceImages?.length ? (
                        <div className="mt-3 grid grid-cols-3 gap-2">
                            {request.evidenceImages.map((image, index) => (
                                <button
                                    key={`${request.id}-evidence-${index}`}
                                    type="button"
                                    onClick={() => setEnlarged(index)}
                                    aria-label={`Enlarge evidence image ${index + 1} of ${request.evidenceImages?.length}`}
                                    className="overflow-hidden rounded-lg border border-[#E5E0DB] hover:border-[#1C1917]"
                                >
                                    <img src={image} alt="" className="h-16 w-full object-cover" />
                                </button>
                            ))}
                        </div>
                    ) : (
                        <p className="mt-3 text-sm text-[#78716C]">No evidence images attached.</p>
                    )}
                </div>
            </div>

            {request.details && (
                <div className="mt-4 rounded-lg border border-white bg-white p-4 text-sm text-[#44403C] shadow-sm">
                    <p className="text-xs font-bold text-[#78716C]">Technician notes</p>
                    <p className="mt-2 whitespace-pre-wrap leading-6">{request.details}</p>
                </div>
            )}

            <Modal
                open={enlarged !== null}
                onClose={() => setEnlarged(null)}
                title={`Evidence image ${(enlarged ?? 0) + 1} of ${request.evidenceImages?.length ?? 0}`}
                size="xl"
            >
                {enlarged !== null && request.evidenceImages?.[enlarged] && (
                    <img src={request.evidenceImages[enlarged]} alt={`CoC evidence ${enlarged + 1}`} className="mx-auto max-h-[70vh] w-auto max-w-full" />
                )}
            </Modal>

            {onApprove && !rejecting && (
                <div className="mt-4 flex justify-end">
                    <button
                        type="button"
                        onClick={onApprove}
                        disabled={busy}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#5A7D5A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#2F4A2F] disabled:opacity-50"
                    >
                        <Check className="h-4 w-4" /> Approve
                    </button>
                </div>
            )}

            {rejecting && (
                <div className="mt-4 rounded-lg border border-red-200 bg-white p-4">
                    <label className="block text-sm font-medium text-[#1C1917]" htmlFor={`reject-note-${request.id}`}>
                        Rejection note
                    </label>
                    <textarea
                        id={`reject-note-${request.id}`}
                        value={rejectNote}
                        onChange={(event) => onRejectNoteChange?.(event.target.value)}
                        className={controlClass('textarea', { className: 'mt-2' })}
                        placeholder="Explain what the technician must correct before resubmitting."
                        aria-invalid={noteError}
                        aria-describedby={noteError ? `reject-note-error-${request.id}` : undefined}
                    />
                    {noteError && (
                        <p id={`reject-note-error-${request.id}`} role="alert" className="mt-1 text-sm text-red-700">
                            A rejection note is required so the technician knows what to correct.
                        </p>
                    )}
                    <div className="mt-3 flex justify-end gap-2">
                        <button type="button" onClick={onCancelReject} className="rounded-lg border border-[#E5E0DB] px-3 py-2 text-sm font-semibold text-[#44403C] hover:bg-[#FAFAF9]">
                            Cancel
                        </button>
                        <button type="button" onClick={onConfirmReject} disabled={busy} className="rounded-lg bg-red-600 px-3 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50">
                            Confirm Rejection
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
