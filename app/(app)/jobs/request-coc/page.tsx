'use client';

import { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
    ArrowLeft,
    FileText,
    CheckCircle,
    AlertCircle,
    Send,
    ShieldCheck,
    Clock,
} from 'lucide-react';
import { usePlannerJobs, useCocRequests, useInstallations, createCocRequest } from '@/lib/api';
import { JobTypeLabels } from '@/types/index';
import { CocPdfButton } from '@/components/CocPdfButton';
import { controlClass } from '@/components/ui/field-styles';

const STATUS_STYLE: Record<string, string> = {
    submitted: 'bg-amber-50 text-amber-700 border-amber-200',
    approved: 'bg-[#EEF3EE] text-[#2F4A2F] border-[#5A7D5A]/30',
    rejected: 'bg-red-50 text-red-700 border-red-200',
};

function formatDate(iso: string) {
    return new Intl.DateTimeFormat('en-ZW', { dateStyle: 'medium' }).format(new Date(iso));
}

function RequestCoCForm() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const jobId = searchParams.get('jobId');

    const { data: plannerJobs } = usePlannerJobs();
    const job = plannerJobs?.find(j => j.id === jobId) ?? null;
    const { data: myRequests } = useCocRequests();
    // The API issues a CoC per saved installation, and only once its checklist is fully ticked.
    const { data: installations } = useInstallations();
    const [installationId, setInstallationId] = useState('');
    const eligibleInstallations = (installations ?? []).filter(i => {
        const snapshot = i.checklistSnapshot;
        return !i.cocRequested && !!snapshot && snapshot.totalItems > 0 && snapshot.completedItems === snapshot.totalItems;
    });
    const recordInstallationHref = `/field-toolkit?${new URLSearchParams({
        tab: 'installations',
        new: 'installation',
        ...(job ? { instClient: job.clientName, instSite: job.location, instType: job.jobType } : {}),
    })}`;
    const [submitting, setSubmitting] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [error, setError] = useState('');
    // Client, site, equipment, date and details come from the saved installation: the server reads
    // them from there, so they are shown here and not typed again.
    const selected = eligibleInstallations.find(i => i.id === installationId) ?? null;
    const [serialNumber, setSerialNumber] = useState('');
    const [complianceCheck, setComplianceCheck] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selected) return;
        setError('');
        setSubmitting(true);

        try {
            await createCocRequest({
                plannerJobId: job?.id,
                installationId: selected.id,
                clientName: selected.clientName,
                location: selected.location ?? '',
                equipmentType: JobTypeLabels[selected.jobType] ?? selected.jobType,
                serialNumber: serialNumber.trim() || undefined,
                installationDate: selected.installationDate.slice(0, 10),
                details: selected.jobDetails || undefined,
                complianceCheck,
            });
            setSubmitted(true);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to submit request.');
        } finally {
            setSubmitting(false);
        }
    };

    if (submitted) {
        return (
            <div className="flex flex-col items-center justify-center py-20 animate-in fade-in zoom-in duration-500">
                <div className="h-20 w-20 bg-[#EEF3EE] rounded-full flex items-center justify-center mb-6">
                    <CheckCircle className="h-10 w-10 text-[#5A7D5A]" />
                </div>
                <h1 className="text-2xl font-bold text-[#1C1917] mb-2">Request Submitted!</h1>
                <p className="text-[#78716C] text-center max-w-md">
                    Your Certificate of Conformity request has been sent to the National Admin for review.
                    You will be notified once it is issued.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                    <Link href="/field-operations?tab=logs" className="rounded-lg bg-[#B45309] px-4 py-3 text-sm font-semibold text-white hover:bg-[#92400E]">Back to Jobs</Link>
                    <button type="button" onClick={() => { setSubmitted(false); setInstallationId(''); }} className="rounded-lg border border-[#D6D3D1] bg-white px-4 py-3 text-sm font-semibold text-[#1C1917] hover:bg-[#FAFAF9]">View My Requests</button>
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-3xl mx-auto space-y-6">
            <div className="flex items-center gap-4">
                <button
                    type="button"
                    onClick={() => router.back()}
                    aria-label="Go back"
                    className="rounded-lg p-3 hover:bg-[#F5F5F4] transition-colors"
                >
                    <ArrowLeft className="h-5 w-5 text-[#44403C]" aria-hidden="true" />
                </button>
                <div>
                    <h1 className="text-2xl font-bold text-[#1C1917]">Request Certificate of Conformity</h1>
                    <p className="text-[#78716C] text-sm">Submit installation details for professional verification</p>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
                {/* Job Summary Card */}
                <div className="bg-[#1C1917] p-6 text-white overflow-hidden relative">
                    <div className="relative z-10 space-y-4">
                        <div className="flex items-center gap-2">
                            <ShieldCheck className="h-5 w-5 text-[#A8A29E]" />
                            <span className="text-xs font-bold text-[#78716C]">Compliance Verification</span>
                        </div>
                        {job ? (
                            <>
                                <div>
                                    <p className="text-sm text-[#78716C]">Client / Project</p>
                                    <h2 className="text-xl font-bold">{job.clientName}</h2>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <p className="text-xs text-[#78716C]">Location</p>
                                        <p className="text-sm font-medium">{job.location}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-[#78716C]">Job date</p>
                                        <p className="text-sm font-medium">{formatDate(job.scheduledDate)}</p>
                                    </div>
                                </div>
                            </>
                        ) : (
                            <p className="text-sm text-[#E7E5E4]">Choose a saved installation below. Its client, site and checklist go with the request.</p>
                        )}
                    </div>
                    <div className="absolute top-0 right-0 p-8 opacity-10">
                        <FileText className="h-24 w-24" />
                    </div>
                </div>

                {/* Form Sections */}
                <div className="bg-white border border-[#E5E0DB] shadow-sm p-6 space-y-6">
                    <div className="space-y-2">
                        <label htmlFor="installation" className="block text-sm font-medium text-[#1C1917]">Saved installation</label>
                        <select
                            id="installation"
                            required
                            className={controlClass('select')}
                            value={installationId}
                            onChange={e => setInstallationId(e.target.value)}
                        >
                            <option value="">Select an installation with a completed checklist…</option>
                            {eligibleInstallations.map(i => (
                                <option key={i.id} value={i.id}>{i.clientName} · {i.location ?? 'No location'}</option>
                            ))}
                        </select>
                        {installations && eligibleInstallations.length === 0 && (
                            <div className="space-y-2">
                                <p className="text-sm text-[#44403C]">
                                    No installation is ready. A CoC needs a saved installation with a complete checklist.
                                </p>
                            </div>
                        )}
                        {installations && (
                            <div className="flex flex-wrap gap-2">
                                <Link href={recordInstallationHref} className="inline-flex min-h-11 items-center rounded-lg border border-[#D6D3D1] bg-white px-4 text-sm font-semibold text-[#1C1917] hover:bg-[#FAFAF9]">
                                    Record Installation{job ? ' for this job' : ''}
                                </Link>
                                <Link href="/field-toolkit?tab=checklist" className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-[#b45309] underline underline-offset-2">
                                    Fill in a Checklist
                                </Link>
                            </div>
                        )}
                    </div>
                    {selected && (
                        <dl className="grid grid-cols-1 gap-4 rounded-lg border border-[#E5E0DB] bg-[#FAFAF9] p-4 text-sm sm:grid-cols-2">
                            {[
                                ['Client / Project', selected.clientName],
                                ['Location', selected.location ?? 'Not recorded'],
                                ['Equipment Type', JobTypeLabels[selected.jobType] ?? selected.jobType],
                                ['Completion Date', formatDate(selected.installationDate)],
                                ['Installation Details', selected.jobDetails || 'Not recorded'],
                            ].map(([label, value]) => (
                                <div key={label}>
                                    <dt className="text-xs font-semibold text-[#57534E]">{label}</dt>
                                    <dd className="mt-1 text-[#1C1917]">{value}</dd>
                                </div>
                            ))}
                        </dl>
                    )}

                    <div className="space-y-2">
                        <label htmlFor="coc-serial" className="block text-sm font-medium text-[#1C1917]">Serial Number (optional)</label>
                        <input
                            id="coc-serial"
                            type="text"
                            maxLength={100}
                            className={controlClass('input')}
                            value={serialNumber}
                            onChange={e => setSerialNumber(e.target.value)}
                            placeholder="Unit Serial Number"
                        />
                    </div>

                    <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-100 ">
                        <div className="pt-0.5">
                            <input
                                type="checkbox"
                                required
                                id="compliance"
                                className="h-4 w-4 text-[#5A7D5A] border-amber-300 rounded focus:ring-amber-500"
                                checked={complianceCheck}
                                onChange={e => setComplianceCheck(e.target.checked)}
                            />
                        </div>
                        <label htmlFor="compliance" className="block text-sm font-medium text-[#1C1917] text-amber-900">
                            I certify that this installation complies with the Zimbabwe National Refrigeration
                            Standards and all safety protocols for high-pressure systems were followed.
                        </label>
                    </div>

                    {error && (
                        <div className="rounded-lg flex items-center gap-2 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                            <AlertCircle className="h-4 w-4 shrink-0" />
                            {error}
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={submitting}
                        className="w-full bg-[#1C1917] text-white py-3.5 font-bold flex items-center justify-center gap-2 hover:bg-[#44403C] disabled:opacity-50 shadow-sm  transition-all"
                    >
                        {submitting ? (
                            <>
                                <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                Submitting Request...
                            </>
                        ) : (
                            <>
                                <Send className="h-4 w-4" />
                                Submit for Verification
                            </>
                        )}
                    </button>
                </div>
            </form>

            {myRequests && myRequests.length > 0 && (
                <div className="rounded-lg border border-[#E5E0DB] bg-white shadow-sm">
                    <div className="flex items-center gap-2 border-b border-[#E5E0DB] px-5 py-4">
                        <Clock className="h-4 w-4 text-[#A8A29E]" />
                        <h2 className="text-sm font-semibold text-[#1C1917]">Your CoC Requests</h2>
                    </div>
                    <div className="divide-y divide-[#E5E0DB]">
                        {myRequests.map(request => (
                            <div key={request.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-semibold text-[#1C1917]">{request.clientName}</p>
                                    <p className="mt-0.5 text-xs text-[#78716C]">
                                        {request.certificateNumber} · {formatDate(request.submittedAt)}
                                    </p>
                                </div>
                                <div className="flex shrink-0 items-center gap-2">
                                    <span className={`border px-2 py-0.5 text-[11px] font-bold capitalize ${STATUS_STYLE[request.status]}`}>
                                        {request.status}
                                    </span>
                                    {request.status === 'approved' && <CocPdfButton request={request} />}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

export default function RequestCoCPage() {
    return (
        <Suspense fallback={
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#E5E0DB]"></div>
            </div>
        }>
            <RequestCoCForm />
        </Suspense>
    );
}
