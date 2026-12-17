'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useStudentApplicationsPage } from '@/lib/api';
import { Pager } from '@/components/ui/Pager';
import { useAuth } from '@/lib/auth';
import { ApplicationDocuments } from '@/components/admin/ApplicationDocuments';
import { formatDay } from '@/lib/format-date';
import { Users, Mail, Phone, Search, GraduationCap, Calendar, UserPlus } from 'lucide-react';
import { controlClass } from '@/components/ui/field-styles';
import { BADGE_SIZE } from '@/components/ui/compact';

const STATUS_BADGE: Record<string, string> = {
    submitted: 'bg-amber-50 text-amber-800 border-amber-200',
    'under-review': 'bg-[#F5F5F4] text-[#44403C] border-[#E5E0DB]',
    approved: 'bg-[#EEF3EE] text-[#2F4A2F] border-[#5A7D5A]/30',
    rejected: 'bg-red-50 text-red-800 border-red-200',
};

const PAGE_SIZE = 25;

export default function StudentDirectoryPage() {
    const { user, isLoading: authLoading } = useAuth();
    const [searchTerm, setSearchTerm] = useState('');
    const [filterStatus, setFilterStatus] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    useEffect(() => {
        const timer = setTimeout(() => setDebouncedSearch(searchTerm.trim()), 300);
        return () => clearTimeout(timer);
    }, [searchTerm]);

    // Any filter change goes back to the first page.
    const [page, setPage] = useState(1);
    const viewKey = `${filterStatus}|${debouncedSearch}`;
    const [lastViewKey, setLastViewKey] = useState(viewKey);
    if (viewKey !== lastViewKey) {
        setLastViewKey(viewKey);
        setPage(1);
    }

    const { data: studentsPage, error, isLoading } = useStudentApplicationsPage({ status: filterStatus || 'all', q: debouncedSearch, page, pageSize: PAGE_SIZE });
    const filteredStudents = studentsPage?.items ?? [];
    // Totals for the summary cards come from the database, one cheap count per status.
    const totalStudents = useStudentApplicationsPage({ status: 'all', pageSize: 1 }).data?.total ?? 0;
    const approvedStudents = useStudentApplicationsPage({ status: 'approved', pageSize: 1 }).data?.total ?? 0;
    const pendingStudents = useStudentApplicationsPage({ status: 'open', pageSize: 1 }).data?.total ?? 0;
    const rejectedStudents = useStudentApplicationsPage({ status: 'rejected', pageSize: 1 }).data?.total ?? 0;

    if (authLoading || isLoading) {
        return <div className="p-8 text-sm text-[#78716C]">Loading…</div>;
    }

    if (!user || user.role !== 'org_admin') {
        return (
            <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-sm text-red-700">
                Access restricted to org admins only.
            </div>
        );
    }

    if (error) {
        return <div className="p-8 text-sm text-red-600">Failed to load. {(error as Error).message}</div>;
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-[#1C1917]">Student Directory</h1>
                    <p className="mt-1 text-[#78716C]">
                        All enrolled students and their application status across the network.
                    </p>
                </div>
                <Link
                    href="/admin/students/add"
                    className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-700"
                >
                    <UserPlus className="h-4 w-4" />
                    Add Student
                </Link>
            </div>

            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <SummaryCard label="Total Students" value={totalStudents} />
                <SummaryCard label="Approved" value={approvedStudents} />
                <SummaryCard label="Pending Review" value={pendingStudents} />
                <SummaryCard label="Rejected" value={rejectedStudents} />
            </div>

            <div className="rounded-lg border border-[#E5E0DB] bg-white p-6 shadow-sm">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                        <label className="block text-sm font-medium text-[#1C1917] mb-1.5">Search</label>
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A8A29E]" />
                            <input
                                type="text"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder="Search by name, email, institution..."
                                className={controlClass('input', { className: 'pl-10 pr-4' })}
                            />
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-[#1C1917] mb-1.5">Status</label>
                        <select
                            value={filterStatus}
                            onChange={(e) => setFilterStatus(e.target.value)}
                            className={controlClass('select')}
                        >
                            <option value="">All Statuses</option>
                            <option value="submitted">Submitted</option>
                            <option value="under-review">Under Review</option>
                            <option value="approved">Approved</option>
                            <option value="rejected">Rejected</option>
                        </select>
                    </div>
                </div>
            </div>

            <div className="space-y-4">
                {filteredStudents.map((student) => (
                    <div
                        key={student.id}
                        className="rounded-lg border border-[#E5E0DB] bg-white p-5 shadow-sm hover:border-[#1C1917] transition-colors"
                    >
                        <div className="flex items-start justify-between gap-4">
                            <div className="space-y-2">
                                <div className="flex flex-wrap items-center gap-3">
                                    <h3 className="text-base font-bold">
                                        <Link href={`/admin/applications?lane=students&status=all&q=${encodeURIComponent(student.email)}`} className="text-[#B45309] hover:underline">
                                            {student.firstName} {student.lastName}
                                        </Link>
                                    </h3>
                                    <span className={`${BADGE_SIZE} capitalize ${STATUS_BADGE[student.status] || 'bg-[#FAFAF9] text-[#57534E]'}`}>
                                        {student.status.replace('-', ' ')}
                                    </span>
                                </div>
                                <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-[#57534E]">
                                    <span className="flex items-center gap-1.5">
                                        <Mail className="h-3.5 w-3.5 text-[#A8A29E]" />
                                        {student.email}
                                    </span>
                                    <span className="flex items-center gap-1.5">
                                        <Phone className="h-3.5 w-3.5 text-[#A8A29E]" />
                                        {student.phone}
                                    </span>
                                    <span className="flex items-center gap-1.5">
                                        <GraduationCap className="h-3.5 w-3.5 text-[#A8A29E]" />
                                        {student.polytech} · {student.fieldOfStudy}
                                    </span>
                                    <span className="flex items-center gap-1.5">
                                        <Calendar className="h-3.5 w-3.5 text-[#A8A29E]" />
                                        Enrolled {student.enrolmentYear}
                                    </span>
                                </div>
                                <p className="text-xs text-[#78716C]">
                                    Student ID: {student.studentIdNumber} · Submitted {formatDay(student.submittedAt)}
                                </p>
                                <ApplicationDocuments entityType="student_application" entityId={student.id} />
                                {(student.status === 'submitted' || student.status === 'under-review') && (
                                    <Link href={`/admin/applications?lane=students&q=${encodeURIComponent(student.email)}`} className="inline-flex rounded-lg border border-[#D6D3D1] px-3 py-1.5 text-xs font-semibold text-[#1C1917] hover:bg-[#FAFAF9]">
                                        Review Application
                                    </Link>
                                )}
                                {student.reviewNote && (
                                    <div className="border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                                        <span className="font-semibold">Review note:</span> {student.reviewNote}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                ))}
                {filteredStudents.length === 0 && (
                    <div className="border border-dashed border-[#E5E0DB] bg-[#FAFAF9] p-12 text-center text-sm text-[#78716C]">
                        <Users className="h-10 w-10 mx-auto mb-3 text-[#A8A29E]" />
                        No student records found.
                    </div>
                )}
                {studentsPage && (
                    <Pager page={studentsPage.page} pageSize={studentsPage.pageSize} total={studentsPage.total} onPage={setPage} />
                )}
            </div>
        </div>
    );
}

function SummaryCard({ label, value }: { label: string; value: number }) {
    return (
        <div className="rounded-lg border border-[#E5E0DB] bg-white p-4 shadow-sm">
            <p className="text-xs font-semibold text-[#78716C]">{label}</p>
            <p className="mt-1 text-2xl font-bold text-[#1C1917]">{value}</p>
        </div>
    );
}
