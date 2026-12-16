'use client';

import { useState } from 'react';
import { FileText, Clock, AlertCircle, ChevronDown, Image as ImageIcon, ListChecks } from 'lucide-react';
import { useCocRequests, reviewCocRequest } from '@/lib/api';
import type { CocRequest } from '@/types/index';
import { CocPdfButton } from '@/components/CocPdfButton';
import { ReviewModal } from '@/components/admin/ReviewModal';
import { useToast } from '@/components/ui/Toast';
import { Modal } from '@/components/ui/Modal';
import { Pager } from '@/components/ui/Pager';
import { controlClass } from '@/components/ui/field-styles';
import { sectorLabel, isCocEligible } from '@/lib/coc-eligibility';
import { COMPACT_BUTTON, COMPACT_ICON, COMPACT_PRIMARY, BADGE_SIZE } from '@/components/ui/compact';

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
    return new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));
}

export default function AdminCocRequestsPage() {
    const { data: requests, isLoading } = useCocRequests();
    const [error, setError] = useState<string | null>(null);
    const [expandedId, setExpandedId] = useState<string | null>(null);
    const [reviewing, setReviewing] = useState<CocRequest | null>(null);
    const [reviewedSearch, setReviewedSearch] = useState('');
    const [reviewedPage, setReviewedPage] = useState(1);
    const { success } = useToast();

    const decide = async (request: CocRequest, decision: 'approve' | 'reject', reason: string) => {
        setError(null);
        await reviewCocRequest(request.id, decision, reason);
        success(decision === 'approve' ? 'Certificate approved and issued.' : 'Request rejected.');
        setReviewing(null);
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
                                        <p className="mt-0.5 font-mono text-xs text-[#57534E]">{request.certificateNumber}</p>
                                        <p className="text-xs text-[#78716C]">{request.technicianName}</p>
                                        <p className="text-xs text-[#78716C]">{request.location}</p>
                                        <p className="text-xs text-[#78716C]">{plainLabel(request.equipmentType)}, {sectorLabel(request.sector)}</p>
                                        <p className="text-xs text-[#78716C]">
                                            {request.refrigerantCode ?? 'No refrigerant'}{request.chargeKg != null ? `, ${request.chargeKg.toLocaleString('en-GB')} kg` : ''}
                                        </p>
                                        <p className="font-mono text-xs text-[#78716C]">Submitted {formatDate(request.submittedAt)}</p>
                                        {request.details && (
                                            <p className="mt-2 max-w-xl text-xs text-[#57534E]">{request.details}</p>
                                        )}
                                    </div>
                                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() => setExpandedId(expandedId === request.id ? null : request.id)}
                                            className={COMPACT_BUTTON}
                                        >
                                            <ChevronDown className={`${COMPACT_ICON} transition ${expandedId === request.id ? 'rotate-180' : ''}`} />
                                            Review File
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setReviewing(request)}
                                            className={COMPACT_PRIMARY}
                                        >
                                            Review
                                        </button>
                                    </div>
                                </div>
                                {expandedId === request.id && <CocReviewDrilldown request={request} />}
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
                                        <p className="mt-0.5 font-mono text-xs text-[#57534E]">{request.certificateNumber}</p>
                                        <p className="text-xs text-[#78716C]">{request.technicianName}</p>
                                        <p className="text-xs text-[#78716C]">Reviewed by {request.reviewedBy}</p>
                                        {request.reviewNote && (
                                            <p className="mt-1 text-xs text-red-700">Review note: {request.reviewNote}</p>
                                        )}
                                    </div>
                                    <div className="flex shrink-0 items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() => setExpandedId(expandedId === request.id ? null : request.id)}
                                            className={COMPACT_BUTTON}
                                        >
                                            <ChevronDown className={`${COMPACT_ICON} transition ${expandedId === request.id ? 'rotate-180' : ''}`} />
                                            Details
                                        </button>
                                        <span className={`${BADGE_SIZE} capitalize ${STATUS_STYLE[request.status]}`}>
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

            {reviewing && (
                <ReviewModal
                    open
                    onClose={() => setReviewing(null)}
                    title={`Certificate Of Conformity For ${reviewing.clientName}`}
                    subtitle={reviewing.certificateNumber}
                    waitingReason={`Submitted ${formatDate(reviewing.submittedAt)} by ${reviewing.technicianName} and not yet reviewed.`}
                    details={[
                        { label: 'Certificate Number', value: reviewing.certificateNumber, mono: true },
                        { label: 'Technician', value: reviewing.technicianName },
                        { label: 'Client', value: reviewing.clientName },
                        { label: 'Location', value: reviewing.location },
                        { label: 'Equipment', value: plainLabel(reviewing.equipmentType) },
                        { label: 'Sector', value: sectorLabel(reviewing.sector) },
                        { label: 'Refrigerant', value: reviewing.refrigerantCode ?? 'Not recorded', mono: !!reviewing.refrigerantCode },
                        { label: 'Charge', value: reviewing.chargeKg != null ? `${reviewing.chargeKg.toLocaleString('en-GB')} kg` : 'Not recorded', mono: reviewing.chargeKg != null },
                        { label: 'Serial Number', value: reviewing.serialNumber ?? 'Not provided', mono: true },
                        { label: 'Installation Date', value: reviewing.installationDate, mono: true },
                        {
                            label: 'Checklist Evidence',
                            value: reviewing.checklistSnapshot
                                ? `${reviewing.checklistSnapshot.items.filter(i => i.checked).length} of ${reviewing.checklistSnapshot.items.length} checks completed`
                                : 'No checklist snapshot attached',
                        },
                        {
                            label: 'Evidence Images',
                            value: reviewing.evidenceImages?.length ? (
                                <span className="flex flex-wrap gap-2">
                                    {reviewing.evidenceImages.map((image, index) => (
                                        <a key={index} href={image} target="_blank" rel="noreferrer" aria-label={`Open evidence image ${index + 1} of ${reviewing.evidenceImages?.length}`} className="block overflow-hidden border border-[#E5E0DB] hover:border-[#1C1917]">
                                            {/* eslint-disable-next-line @next/next/no-img-element */}
                                            <img src={image} alt="" className="h-16 w-20 object-cover" />
                                        </a>
                                    ))}
                                </span>
                            ) : 'None attached',
                        },
                        { label: 'Technician Notes', value: reviewing.details || 'None' },
                    ]}
                    checks={[
                        { id: 'sector', label: 'Installation is commercial or industrial.' },
                        { id: 'attest', label: 'The technician confirmed compliance.' },
                        { id: 'checklist', label: 'The checklist evidence is complete.' },
                        { id: 'images', label: 'The evidence images show the installation.' },
                    ]}
                    approveLabel="Approve And Issue"
                    onDecision={(decision, reason) => decide(reviewing, decision, reason)}
                />
            )}
        </div>
    );
}

function CocReviewDrilldown({ request }: { request: CocRequest }) {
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
                        <div><dt className="text-[#78716C]">Sector</dt><dd className="font-medium text-[#1C1917]">{isCocEligible(request.sector) ? sectorLabel(request.sector) : `${sectorLabel(request.sector)} (not eligible)`}</dd></div>
                        <div><dt className="text-[#78716C]">Refrigerant</dt><dd className="font-mono text-[13px] font-medium text-[#1C1917]">{request.refrigerantCode ?? 'Not recorded'}</dd></div>
                        <div><dt className="text-[#78716C]">Charge</dt><dd className="font-mono text-[13px] font-medium text-[#1C1917]">{request.chargeKg != null ? `${request.chargeKg.toLocaleString('en-GB')} kg` : 'Not recorded'}</dd></div>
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
                            <p className="text-sm font-semibold text-[#1C1917]">{checked}/{total} checks completed</p>
                            <p className="text-xs text-[#78716C]">{plainLabel(request.checklistSnapshot.checklistType)}</p>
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

        </div>
    );
}
