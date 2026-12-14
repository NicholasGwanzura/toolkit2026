'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import {
    useCourses,
    approveCourse,
    rejectCourse,
    unpublishCourse,
    getCourseMaterialDownloadUrl,
    type ManagedCourse,
} from '@/lib/platformStore';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useConfirm } from '@/components/admin/useConfirm';
import { RichText } from '@/components/learn/RichText';
import { CheckCircle2, Download, FileText } from 'lucide-react';
import { controlClass } from '@/components/ui/field-styles';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatDate(iso: string) {
    return new Intl.DateTimeFormat('en-ZW', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso));
}

// ---------------------------------------------------------------------------
// Review panel
// ---------------------------------------------------------------------------

function ReviewPanel({
    course,
    canAct,
    onClose,
    onApproved,
    onRejected,
}: {
    course: ManagedCourse;
    canAct: boolean;
    onClose: () => void;
    onApproved: (updated: ManagedCourse) => void;
    onRejected: (updated: ManagedCourse) => void;
}) {
    const [rejectReason, setRejectReason] = useState('');
    const [showRejectForm, setShowRejectForm] = useState(false);
    const [notice, setNotice] = useState('');
    const [saving, setSaving] = useState(false);
    const questions = course.examQuestions ?? [];

    async function openFile(r2Key: string) {
        try {
            window.open(await getCourseMaterialDownloadUrl(course.id, r2Key), '_blank', 'noopener,noreferrer');
        } catch (err) {
            setNotice(err instanceof Error ? err.message : 'Could not open the file.');
        }
    }

    const { confirm, dialog: confirmDialog } = useConfirm();

    async function handleApprove() {
        const ok = await confirm({
            title: 'Approve This Course?',
            description: `"${course.title}" by ${course.lecturerName} will be published to learners straight away.`,
            confirmLabel: 'Approve and Publish',
        });
        if (!ok) return;
        setSaving(true);
        try {
            const updated = await approveCourse(course.id);
            onApproved(updated);
        } catch (err) {
            setNotice((err as Error).message);
        } finally {
            setSaving(false);
        }
    }

    async function handleReject() {
        if (!rejectReason.trim()) { setNotice('A rejection reason is required.'); return; }
        setSaving(true);
        try {
            const updated = await rejectCourse(course.id, rejectReason.trim());
            onRejected(updated);
        } catch (err) {
            setNotice((err as Error).message);
        } finally {
            setSaving(false);
        }
    }

    return (
        <div className="rounded-lg border border-[#E5E0DB] bg-white shadow-sm">
            {confirmDialog}
            <div className="flex items-center justify-between gap-4 border-b border-[#E5E0DB] px-6 py-4">
                <div>
                    <h2 className="mt-1 text-lg font-bold text-[#1C1917]">{course.title}</h2>
                    <p className="mt-0.5 text-sm text-[#78716C]">
                        By {course.lecturerName} submitted {formatDate(course.updatedAt)}
                    </p>
                </div>
                <button onClick={onClose} className="text-sm text-[#78716C] hover:text-[#1C1917]">Close</button>
            </div>

            <div className="p-6 space-y-6">
                <div className="space-y-2">
                    <p className="text-xs font-semibold text-[#78716C]">Description</p>
                    <p className="whitespace-pre-line break-words text-sm leading-6 text-[#44403C]">{course.description || <span className="italic text-[#78716C]">No description provided.</span>}</p>
                </div>

                <div className="space-y-3">
                    <p className="text-xs font-semibold text-[#78716C]">
                        Modules ({course.modules.length})
                    </p>
                    {course.modules.map((mod, i) => (
                        <div key={i} className="rounded-lg border border-[#E5E0DB] bg-[#FAFAF9] p-4 space-y-2">
                            <div className="flex items-center justify-between gap-2">
                                <p className="text-sm font-semibold text-[#1C1917]">
                                    {i + 1}. {mod.title}
                                </p>
                                <span className="text-xs text-[#78716C]">{mod.minutes} min</span>
                            </div>
                            <RichText text={mod.content} />
                            {(mod.attachments ?? []).map(file => (
                                <button key={file.id} type="button" onClick={() => void openFile(file.r2Key)} className="flex min-h-11 w-full items-center justify-between gap-2 rounded-lg border border-[#E5E0DB] bg-white px-3 py-2 text-left text-sm text-[#44403C] hover:border-[#1C1917] hover:text-[#B45309]">
                                    <span className="flex min-w-0 items-center gap-2"><FileText className="h-4 w-4 shrink-0 text-[#A8A29E]" aria-hidden="true" /><span className="truncate">{file.fileName}</span></span>
                                    <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                                </button>
                            ))}
                        </div>
                    ))}
                </div>

                <div className="space-y-3">
                    <p className="text-xs font-semibold text-[#78716C]">
                        Exam ({questions.length} question{questions.length === 1 ? '' : 's'}, pass mark {course.passMark}%)
                    </p>
                    {questions.length === 0 && (
                        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-800">
                            This course has no exam questions, so it cannot be approved. Reject it with a note asking the trainer to add them.
                        </p>
                    )}
                    {questions.map((question, index) => (
                        <div key={question.id} className="rounded-lg border border-[#E5E0DB] bg-[#FAFAF9] p-4">
                            <p className="text-sm font-semibold text-[#1C1917]">{index + 1}. {question.text}</p>
                            {question.type === 'written' ? (
                                <p className="mt-1 text-xs text-[#78716C]">Written answer, graded by the trainer.</p>
                            ) : (
                                <ul className="mt-2 space-y-1">
                                    {(question.options ?? []).map((option, optionIndex) => (
                                        <li key={optionIndex} className={`flex items-start gap-2 text-sm ${optionIndex === question.correctIndex ? 'font-semibold text-[#2F4A2F]' : 'text-[#44403C]'}`}>
                                            {optionIndex === question.correctIndex ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#5A7D5A]" aria-label="Correct answer" /> : <span className="w-4 shrink-0" aria-hidden="true" />}
                                            {option}
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    ))}
                </div>

                {canAct && (
                    <div className="space-y-4 border-t border-[#E5E0DB] pt-5">
                        {!showRejectForm ? (
                            <div className="flex flex-wrap gap-3">
                                <button
                                    type="button"
                                    onClick={handleApprove}
                                    disabled={saving || questions.length === 0}
                                    className="min-h-11 rounded-lg bg-[#5A7D5A] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#2F4A2F] disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    Approve
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setShowRejectForm(true)}
                                    className="min-h-11 rounded-lg border border-red-300 bg-white px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50"
                                >
                                    Reject
                                </button>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                <label className="block text-sm font-medium text-[#1C1917]">
                                    Rejection Reason (required)
                                </label>
                                <textarea
                                    value={rejectReason}
                                    onChange={e => setRejectReason(e.target.value)}
                                    rows={3}
                                    placeholder="Explain why this course is being rejected so the lecturer can revise it."
                                    className={controlClass('textarea')}
                                />
                                <div className="flex flex-wrap gap-3">
                                    <button
                                        type="button"
                                        onClick={handleReject}
                                        disabled={saving}
                                        className="min-h-11 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
                                    >
                                        Confirm Rejection
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => { setShowRejectForm(false); setRejectReason(''); }}
                                        className="min-h-11 rounded-lg border border-[#D6D3D1] bg-white px-4 py-2.5 text-sm font-semibold text-[#57534E] transition hover:bg-[#FAFAF9]"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </div>
                        )}
                        {notice && (
                            <div className="rounded-lg border border-[#E5E0DB] bg-[#FAFAF9] px-4 py-3 text-sm text-[#44403C]">{notice}</div>
                        )}
                    </div>
                )}


            </div>
        </div>
    );
}

// ---------------------------------------------------------------------------
// Return an approved course for correction
// ---------------------------------------------------------------------------

function ReturnPanel({ course, onClose }: { course: ManagedCourse; onClose: () => void }) {
    const [reason, setReason] = useState('');
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState('');

    async function handleReturn() {
        if (!reason.trim()) { setNotice('A reason is required.'); return; }
        setBusy(true);
        try {
            await unpublishCourse(course.id, reason.trim());
            onClose();
        } catch (err) {
            setNotice(err instanceof Error ? err.message : 'Could not return this course.');
            setBusy(false);
        }
    }

    return (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-5 space-y-3">
            <p className="text-sm font-semibold text-[#1C1917]">Return &quot;{course.title}&quot; for correction</p>
            <p className="text-xs text-[#57534E]">
                The course leaves the catalogue and goes back to {course.lecturerName} to edit and resubmit. Existing exam submissions are kept.
            </p>
            <textarea
                value={reason}
                onChange={e => setReason(e.target.value)}
                rows={3}
                className={controlClass('textarea')}
                placeholder="What needs to be corrected?"
            />
            {notice && <p className="text-xs text-red-600">{notice}</p>}
            <div className="flex gap-2">
                <button onClick={handleReturn} disabled={busy} className="rounded-md bg-amber-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50">
                    {busy ? 'Returning...' : 'Return for Correction'}
                </button>
                <button onClick={onClose} className="rounded-md border border-[#D6D3D1] px-3 py-1.5 text-sm text-[#44403C]">Cancel</button>
            </div>
        </div>
    );
}

// ---------------------------------------------------------------------------
// Main page
// ---------------------------------------------------------------------------

export default function LearnApprovalsPage() {
    const { user, isLoading: authLoading } = useAuth();
    const router = useRouter();
    const { data: allCourses, error } = useCourses();

    const [selected, setSelected] = useState<ManagedCourse | null>(null);
    const [returning, setReturning] = useState<ManagedCourse | null>(null);
    const [outcome, setOutcome] = useState('');

    if (authLoading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <div className="h-8 w-8 border-2 border-[#D6D3D1] border-t-[#1C1917] rounded-full animate-spin" />
            </div>
        );
    }

    if (!user || user.role !== 'org_admin') {
        router.replace('/dashboard');
        return null;
    }

    if (error) {
        return <div className="p-8 text-sm text-red-600">Failed to load. {error.message}</div>;
    }

    if (allCourses === undefined) {
        return <div className="p-8 text-sm text-[#78716C]">Loading...</div>;
    }

    const courses = allCourses.filter(c => c.status === 'pending_nou');
    const approvedCourses = allCourses.filter(c => c.status === 'approved');
    const canAct = true;

    function handleApproved(updated: ManagedCourse) {
        setOutcome(`"${updated.title}" is approved and live for learners. ${updated.lecturerName} has been told.`);
        setSelected(null);
    }

    function handleRejected(updated: ManagedCourse) {
        setOutcome(`"${updated.title}" went back to ${updated.lecturerName} with your reason.`);
        setSelected(null);
    }

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-[#1C1917]">Course Approvals</h1>
                <p className="mt-1 text-sm text-[#78716C]">
                    Review trainer and lecturer course submissions. Approve or reject with a mandatory reason.
                </p>
            </div>

            {outcome && (
                <div role="status" className="flex items-start justify-between gap-3 rounded-lg border border-[#5A7D5A]/30 bg-[#EEF3EE] px-4 py-3 text-sm font-medium text-[#2F4A2F]">
                    <span>{outcome}</span>
                    <button type="button" onClick={() => setOutcome('')} className="shrink-0 font-semibold underline">Dismiss</button>
                </div>
            )}

            {selected && (
                <ReviewPanel
                    course={selected}
                    canAct={canAct}
                    onClose={() => setSelected(null)}
                    onApproved={handleApproved}
                    onRejected={handleRejected}
                />
            )}

            <div className="rounded-lg border border-[#E5E0DB] bg-white shadow-sm overflow-x-auto">
                <div className="border-b border-[#E5E0DB] bg-[#FAFAF9] px-5 py-3">
                    <p className="text-xs font-semibold text-[#78716C]">
                        Pending Review {courses.length} course{courses.length !== 1 ? 's' : ''}
                    </p>
                </div>
                <table className="w-full text-sm">
                    <thead>
                        <tr className="border-b border-[#E5E0DB] bg-[#FAFAF9]">
                            <th className="px-4 py-3 text-left text-xs font-semibold text-[#78716C]">Course Title</th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-[#78716C]">Lecturer</th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-[#78716C]">Submitted</th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-[#78716C]">Modules</th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-[#78716C]">Status</th>
                            <th className="px-4 py-3" />
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5E0DB]">
                        {courses.length === 0 && (
                            <tr>
                                <td colSpan={6} className="px-4 py-8 text-center text-sm text-[#78716C]">
                                    No courses are waiting for review.
                                </td>
                            </tr>
                        )}
                        {courses.map(course => (
                            <tr key={course.id} className="hover:bg-[#FAFAF9] transition">
                                <td className="px-4 py-3 font-medium text-[#1C1917]">{course.title}</td>
                                <td className="px-4 py-3 text-[#57534E]">{course.lecturerName}</td>
                                <td className="px-4 py-3 text-[#78716C]">{formatDate(course.updatedAt)}</td>
                                <td className="px-4 py-3 text-[#57534E]">{course.modules.length}</td>
                                <td className="px-4 py-3">
                                    <StatusBadge status="pending" label="Awaiting Approval" />
                                </td>
                                <td className="px-4 py-3 text-right">
                                    <button
                                        onClick={() => { setOutcome(''); setSelected(course); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                                        className="text-sm font-semibold text-[#B45309] hover:underline"
                                    >
                                        Review
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {returning && <ReturnPanel course={returning} onClose={() => setReturning(null)} />}

            <div className="rounded-lg border border-[#E5E0DB] bg-white shadow-sm overflow-x-auto">
                <div className="border-b border-[#E5E0DB] bg-[#FAFAF9] px-5 py-3">
                    <p className="text-xs font-semibold text-[#78716C]">
                        Approved {approvedCourses.length} course{approvedCourses.length !== 1 ? 's' : ''}
                    </p>
                </div>
                <table className="w-full text-sm">
                    <thead>
                        <tr className="border-b border-[#E5E0DB] bg-[#FAFAF9]">
                            <th className="px-4 py-3 text-left text-xs font-semibold text-[#78716C]">Course Title</th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-[#78716C]">Lecturer</th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-[#78716C]">Last Updated</th>
                            <th className="px-4 py-3"><span className="sr-only">Actions</span></th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5E0DB]">
                        {approvedCourses.length === 0 && (
                            <tr>
                                <td colSpan={4} className="px-4 py-8 text-center text-sm text-[#78716C]">No approved courses yet.</td>
                            </tr>
                        )}
                        {approvedCourses.map(course => (
                            <tr key={course.id} className="hover:bg-[#FAFAF9] transition">
                                <td className="px-4 py-3 font-medium text-[#1C1917]">{course.title}</td>
                                <td className="px-4 py-3 text-[#57534E]">{course.lecturerName}</td>
                                <td className="px-4 py-3 text-[#78716C]">{formatDate(course.updatedAt)}</td>
                                <td className="px-4 py-3 text-right">
                                    <button
                                        onClick={() => setReturning(course)}
                                        className="text-sm font-semibold text-amber-700 hover:underline"
                                    >
                                        Return for Correction
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
