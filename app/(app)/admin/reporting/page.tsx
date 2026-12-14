'use client';

import { useMemo, useState } from 'react';
import { useAuth } from '@/lib/auth';
import {
    useStudentApplications,
    useTechnicianApplications,
    useCourses,
    useSupplierApplications,
    useReorders,
    useRegistrationApplications,
    useReportingSummary,
    useOccupationalAccidents,
} from '@/lib/api';
import type { Pipeline, ReportRange } from '@/lib/reporting-summary';
// NOTE: Multiple admin pages (Dashboard, Reporting, NOU Dashboard) independently fetch
// the same underlying datasets via SWR. SWR deduplicates requests with the same key,
// so this is a maintenance/perf smell rather than a functional issue.
import { AccidentSummary } from '@/components/admin/AccidentSummary';
import { downloadCsv } from '@/lib/csv';
import { formatDay } from '@/lib/format-date';
import type { SupplierReorder } from '@/lib/platformStore';
import type { StudentApplication, TechnicianApplication, SupplierRegistration, RegistrationApplication } from '@/types/index';
import type { ManagedCourse } from '@/lib/platformStore';
import {
    Download,
    Building2,
    CheckCircle2,
    XCircle,
    UserPlus,
    FileText,
    ShoppingCart,
    Activity,
    Eye,
} from 'lucide-react';
import Link from 'next/link';
import { rangeStart } from '@/lib/reporting-summary';

// ---------------------------------------------------------------------------
// Types for the activity timeline
// ---------------------------------------------------------------------------

type ActivityType =
    | 'student_submitted'
    | 'student_approved'
    | 'student_rejected'
    | 'technician_submitted'
    | 'technician_approved'
    | 'technician_rejected'
    | 'course_submitted'
    | 'course_approved'
    | 'course_rejected'
    | 'supplier_submitted'
    | 'supplier_approved'
    | 'supplier_rejected'
    | 'reorder_submitted'
    | 'reorder_approved'
    | 'reorder_rejected'
    | 'role_submitted'
    | 'role_approved'
    | 'role_rejected';

interface ActivityEntry {
    id: string;
    timestamp: string;
    type: ActivityType;
    label: string;
    description: string;
    actor?: string;
    href?: string;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const ACTIVITY_META: Record<ActivityType, { color: string; bg: string; icon: typeof Activity }> = {
    student_submitted:   { color: 'text-[#5A7D5A]', bg: 'bg-[#EEF3EE]', icon: UserPlus },
    student_approved:    { color: 'text-[#5A7D5A]',   bg: 'bg-[#EEF3EE]',   icon: CheckCircle2 },
    student_rejected:    { color: 'text-red-600',     bg: 'bg-red-50',     icon: XCircle },
    technician_submitted:{ color: 'text-[#5A7D5A]',    bg: 'bg-[#F5F5F4]',    icon: UserPlus },
    technician_approved: { color: 'text-[#5A7D5A]',   bg: 'bg-[#EEF3EE]',   icon: CheckCircle2 },
    technician_rejected: { color: 'text-red-600',     bg: 'bg-red-50',     icon: XCircle },
    course_submitted:    { color: 'text-[#44403C]',  bg: 'bg-[#F5F5F4]',  icon: FileText },
    course_approved:     { color: 'text-[#5A7D5A]',   bg: 'bg-[#EEF3EE]',   icon: CheckCircle2 },
    course_rejected:     { color: 'text-red-600',     bg: 'bg-red-50',     icon: XCircle },
    supplier_submitted:  { color: 'text-amber-600',   bg: 'bg-amber-50',   icon: Building2 },
    supplier_approved:   { color: 'text-[#5A7D5A]',   bg: 'bg-[#EEF3EE]',   icon: CheckCircle2 },
    supplier_rejected:   { color: 'text-red-600',     bg: 'bg-red-50',     icon: XCircle },
    reorder_submitted:   { color: 'text-[#44403C]',    bg: 'bg-[#F5F5F4]',    icon: ShoppingCart },
    reorder_approved:    { color: 'text-[#5A7D5A]',   bg: 'bg-[#EEF3EE]',   icon: CheckCircle2 },
    reorder_rejected:    { color: 'text-red-600',     bg: 'bg-red-50',     icon: XCircle },
    role_submitted:      { color: 'text-[#44403C]',  bg: 'bg-[#F5F5F4]',  icon: UserPlus },
    role_approved:       { color: 'text-[#5A7D5A]',   bg: 'bg-[#EEF3EE]',   icon: CheckCircle2 },
    role_rejected:       { color: 'text-red-600',     bg: 'bg-red-50',     icon: XCircle },
};

const applicationHref = (lane: string, email: string) =>
    `/admin/applications?lane=${lane}&status=all&q=${encodeURIComponent(email)}`;

function buildStudentActivity(items: StudentApplication[] | undefined): ActivityEntry[] {
    if (!items) return [];
    return items.map(s => ({
        id: `student-${s.id}`,
        timestamp: s.submittedAt,
        type: (s.status === 'approved' ? 'student_approved'
            : s.status === 'rejected' ? 'student_rejected'
            : 'student_submitted') as ActivityType,
        label: s.status === 'submitted' || s.status === 'under-review'
            ? `${s.firstName} ${s.lastName} applied`
            : s.status === 'approved'
                ? `${s.firstName} ${s.lastName} enrolled`
                : `${s.firstName} ${s.lastName} rejected`,
        description: `${s.fieldOfStudy} · ${s.polytech}`,
        actor: `${s.firstName} ${s.lastName}`,
        href: applicationHref('students', s.email),
    }));
}

function buildTechnicianActivity(items: TechnicianApplication[] | undefined): ActivityEntry[] {
    if (!items) return [];
    return items.map(t => ({
        id: `tech-app-${t.id}`,
        timestamp: t.submittedAt,
        type: (t.status === 'approved' ? 'technician_approved'
            : t.status === 'rejected' ? 'technician_rejected'
            : 'technician_submitted') as ActivityType,
        label: t.status === 'submitted' || t.status === 'under-review'
            ? `${t.name} applied as technician`
            : t.status === 'approved'
                ? `${t.name} approved as technician`
                : `${t.name} application rejected`,
        description: `${t.specialization} · ${t.province} · ${t.yearsExperience}yrs exp`,
        actor: t.name,
        href: `/admin/applicants/${t.id}`,
    }));
}

function buildRegistrationActivity(items: RegistrationApplication[] | undefined): ActivityEntry[] {
    if (!items) return [];
    return items.map(a => ({
        id: `registration-${a.id}`,
        timestamp: a.submittedAt,
        type: (a.status === 'approved' ? 'role_approved'
            : a.status === 'rejected' ? 'role_rejected'
            : 'role_submitted') as ActivityType,
        label: a.status === 'approved'
            ? `${a.firstName} ${a.lastName} approved as ${a.role}`
            : a.status === 'rejected'
                ? `${a.firstName} ${a.lastName} rejected as ${a.role}`
                : `${a.firstName} ${a.lastName} applied as ${a.role}`,
        description: `${a.region}${a.organisation ? ` · ${a.organisation}` : ''}`,
        actor: `${a.firstName} ${a.lastName}`,
        href: applicationHref('professionals', a.email),
    }));
}

function buildCourseActivity(items: ManagedCourse[] | undefined): ActivityEntry[] {
    if (!items) return [];
    return items.map(c => ({
        id: `course-${c.id}`,
        timestamp: c.createdAt,
        type: (c.status === 'approved' ? 'course_approved'
            : c.status === 'rejected' ? 'course_rejected'
            : 'course_submitted') as ActivityType,
        label: c.status === 'draft' ? `Course drafted: ${c.title}`
            : c.status === 'pending_nou' ? `Course submitted: ${c.title}`
            : c.status === 'approved' ? `Course approved: ${c.title}`
            : `Course rejected: ${c.title}`,
        description: `${c.modules.length} modules · by ${c.lecturerName}`,
        actor: c.lecturerName,
        href: '/learn/approvals',
    }));
}

function buildSupplierActivity(items: SupplierRegistration[] | undefined): ActivityEntry[] {
    if (!items) return [];
    return items.map(s => ({
        id: `supplier-${s.id}`,
        timestamp: s.submittedAt,
        type: (s.status === 'approved' ? 'supplier_approved'
            : s.status === 'rejected' ? 'supplier_rejected'
            : 'supplier_submitted') as ActivityType,
        label: s.status === 'submitted' || s.status === 'under-review'
            ? `Supplier application: ${s.companyName}`
            : s.status === 'approved'
                ? `Supplier approved: ${s.companyName}`
                : `Supplier rejected: ${s.companyName}`,
        description: `${s.supplierType.replace('-', ' ')} · ${s.province}`,
        actor: s.companyName,
        href: applicationHref('suppliers', s.email),
    }));
}

function buildReorderActivity(items: SupplierReorder[] | undefined): ActivityEntry[] {
    if (!items) return [];
    return items.map(r => ({
        id: `reorder-${r.id}`,
        timestamp: r.createdAt,
        type: (r.status === 'approved' ? 'reorder_approved'
            : r.status === 'rejected' ? 'reorder_rejected'
            : 'reorder_submitted') as ActivityType,
        label: r.status === 'pending_hevacraz' || r.status === 'pending_nou'
            ? `Refrigerant reorder: ${r.gasType}`
            : r.status === 'approved'
                ? `Reorder approved: ${r.gasType}`
                : `Reorder rejected: ${r.gasType}`,
        description: `${r.quantityKg}kg · ${r.vendorName} · ${r.purpose}`,
        actor: r.vendorName,
        href: '/suppliers/reorder',
    }));
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function ReportingPage() {
    const { user, isLoading: authLoading } = useAuth();
    const { data: students } = useStudentApplications();
    const { data: technicianApps } = useTechnicianApplications();
    const { data: registrationApps } = useRegistrationApplications();
    const { data: courses } = useCourses();
    const { data: suppliers } = useSupplierApplications();
    const { data: reorders } = useReorders();
    const { data: accidents } = useOccupationalAccidents();

    const [dateFilter, setDateFilter] = useState<ReportRange>('all');
    const [nowRef] = useState(() => Date.now());
    const { data: summary, error: summaryError, mutate: reloadSummary } = useReportingSummary(dateFilter);

    const reports = useMemo(() => {
        const zero: Pipeline = { total: 0, approved: 0, pending: 0, rejected: 0 };
        const t = summary?.technicianApplications ?? zero;
        return {
            students: summary?.students ?? zero,
            technicians: { totalApps: t.total, approved: t.approved, pending: t.pending, rejected: t.rejected, registered: summary?.registry.registered ?? 0, active: summary?.registry.active ?? 0 },
            otherRoles: summary?.otherRoles ?? { ...zero, byRole: {} },
            courses: summary?.courses ?? zero,
            suppliers: summary?.suppliers ?? zero,
            reorders: { total: summary?.reorders.total ?? 0, pending: summary?.reorders.pending ?? 0 },
        };
    }, [summary]);

    // Build the merged activity timeline
    const activityTimeline = useMemo(() => {
        const all: ActivityEntry[] = [
            ...buildStudentActivity(students),
            ...buildTechnicianActivity(technicianApps),
            ...buildCourseActivity(courses),
            ...buildSupplierActivity(suppliers),
            ...buildReorderActivity(reorders),
            ...buildRegistrationActivity(registrationApps),
        ];

        // Sort newest first
        all.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

        // Apply date filter
        const start = rangeStart(dateFilter, new Date(nowRef));
        const inRange = start ? all.filter(e => new Date(e.timestamp).getTime() >= start.getTime()) : all;
        return inRange.slice(0, 200); // Limit display
    }, [students, technicianApps, courses, suppliers, reorders, registrationApps, dateFilter, nowRef]);

    const exportCSV = () => {
        if (!summary) return;
        const rangeLabel = dateFilter === 'all' ? 'All time' : dateFilter === 'today' ? 'Last 24 hours' : dateFilter === 'week' ? 'Last 7 days' : 'Last 30 days';
        const rows: (string | number)[][] = [
            ['Category', 'Metric', 'Value'],
            ['Report', 'Period', rangeLabel],
            ['Students', 'Total Applications', reports.students.total],
            ['Students', 'Approved', reports.students.approved],
            ['Students', 'Pending Review', reports.students.pending],
            ['Students', 'Rejected', reports.students.rejected],
            ['Technicians', 'Total Applications', reports.technicians.totalApps],
            ['Technicians', 'Approved', reports.technicians.approved],
            ['Technicians', 'Pending', reports.technicians.pending],
            ['Technicians', 'Rejected', reports.technicians.rejected],
            ['Technicians', 'Registered (whole registry)', reports.technicians.registered],
            ['Technicians', 'Active (whole registry)', reports.technicians.active],
            ['Trainers, lecturers and contractors', 'Total Applications', reports.otherRoles.total],
            ['Trainers, lecturers and contractors', 'Approved', reports.otherRoles.approved],
            ['Trainers, lecturers and contractors', 'Pending', reports.otherRoles.pending],
            ['Trainers, lecturers and contractors', 'Rejected', reports.otherRoles.rejected],
            ...Object.entries(reports.otherRoles.byRole).flatMap(([role, p]) => [
                [`Applications: ${role}`, 'Total', p.total],
                [`Applications: ${role}`, 'Approved', p.approved],
            ]),
            ['Courses', 'Total', reports.courses.total],
            ['Courses', 'Approved', reports.courses.approved],
            ['Courses', 'Pending / Draft', reports.courses.pending],
            ['Courses', 'Rejected', reports.courses.rejected],
            ['Suppliers', 'Total Applications', reports.suppliers.total],
            ['Suppliers', 'Approved', reports.suppliers.approved],
            ['Suppliers', 'Pending', reports.suppliers.pending],
            ['Suppliers', 'Rejected', reports.suppliers.rejected],
            ['Reorders', 'Total', reports.reorders.total],
            ['Reorders', 'Pending Review', reports.reorders.pending],
        ];
        if (accidents) {
            const start = rangeStart(dateFilter, new Date(nowRef));
            const inRange = start ? accidents.filter(a => new Date(a.date).getTime() >= start.getTime()) : accidents;
            rows.push(
                ['Accidents', 'Reported', inRange.length],
                ['Accidents', 'Still open', inRange.filter(a => a.status !== 'Closed').length],
            );
        }

        downloadCsv(`hevacraz-report-${dateFilter}-${new Date().toISOString().slice(0, 10)}.csv`, rows);
    };

    if (authLoading) {
        return <div className="p-8 text-sm text-[#78716C]">Loading…</div>;
    }

    if (!user || user.role !== 'org_admin') {
        return (
            <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-sm text-red-700">
                Access restricted to org admins only.
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* ── Header ── */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-[#1C1917]">Reporting Panel</h1>
                    <p className="mt-1 text-[#78716C]">
                        Comprehensive activity reports across all HEVACRAZ operations.
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <div className="rounded-lg flex items-center border border-[#E5E0DB] bg-white divide-x divide-[#E5E0DB]">
                        {(['all', 'today', 'week', 'month'] as const).map((range) => (
                            <button
                                key={range}
                                onClick={() => setDateFilter(range)}
                                aria-pressed={dateFilter === range}
                                className={`px-3 py-2 text-sm font-medium transition-colors ${
                                    dateFilter === range
                                        ? 'bg-[#1C1917] text-white'
                                        : 'text-[#78716C] hover:text-[#1C1917] hover:bg-[#FAFAF9]'
                                }`}
                            >
                                {range === 'all' ? 'All Time' : range.charAt(0).toUpperCase() + range.slice(1)}
                            </button>
                        ))}
                    </div>
                    <button
                        onClick={exportCSV}
                        disabled={!summary || !accidents}
                        className="inline-flex items-center gap-2 bg-[#1C1917] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#44403C] disabled:opacity-50"
                    >
                        <Download className="h-4 w-4" />
                        Export CSV
                    </button>
                </div>
            </div>

            <p className="-mt-4 text-xs text-[#78716C]">
                The period applies to the table, the CSV export and the timeline. Registry totals always cover the whole registry.
            </p>

            {!summary ? (
                summaryError ? (
                    <div role="alert" className="flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
                        <span>The report totals could not be loaded, so no figures are shown. Zero would be misleading.</span>
                        <button type="button" onClick={() => reloadSummary()} className="border border-red-300 bg-white px-3 py-1.5 font-semibold hover:bg-red-100">Try Again</button>
                    </div>
                ) : (
                    <p className="rounded-lg border border-[#E5E0DB] bg-white p-6 text-sm text-[#78716C]">Loading report totals…</p>
                )
            ) : (<>
            <section className="overflow-x-auto rounded-lg border border-[#E5E0DB] bg-white shadow-sm">
                <table className="w-full text-sm">
                    <caption className="px-5 py-4 text-left text-base font-bold text-[#1C1917]">Applications and requests</caption>
                    <thead>
                        <tr className="border-y border-[#E5E0DB] bg-[#FAFAF9] text-left text-xs font-semibold text-[#57534E]">
                            <th scope="col" className="px-5 py-3">Area</th>
                            {['Total', 'Approved', 'Pending', 'Rejected'].map(h => <th key={h} scope="col" className="px-5 py-3 text-right">{h}</th>)}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5E0DB]">
                        <PipelineRow label="Student Applications" href="/admin/students" pipeline={reports.students} />
                        <PipelineRow label="Technician Applications" href="/admin/applicants" pipeline={{ ...reports.technicians, total: reports.technicians.totalApps }} />
                        <PipelineRow label="Trainer, Lecturer and Contractor Applications" href="/admin/applications?lane=professionals" pipeline={reports.otherRoles} />
                        <PipelineRow label="Supplier Applications" href="/admin/applications?lane=suppliers" pipeline={reports.suppliers} />
                        <PipelineRow label="Courses (Pending Includes Drafts)" href="/learn/approvals" pipeline={reports.courses} />
                        <PipelineRow label="Refrigerant Reorders" href="/suppliers/approvals" pipeline={{ total: reports.reorders.total, pending: reports.reorders.pending }} />
                    </tbody>
                </table>
                <p className="border-t border-[#E5E0DB] px-5 py-3 text-sm text-[#57534E]">
                    <Link href="/technician-registry" className="font-semibold text-[#B45309] hover:underline">Technician Registry</Link>
                    {' '}(all time): {reports.technicians.registered} registered, {reports.technicians.active} active.
                </p>
            </section>

            </>)}
            {/* ── System-Wide Activity Timeline ── */}
            <section className="rounded-lg border border-[#E5E0DB] bg-white shadow-sm">
                <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5E0DB]">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-[#F5F5F4]">
                            <Activity className="h-5 w-5 text-[#57534E]" />
                        </div>
                        <div>
                            <h2 className="text-base font-bold text-[#1C1917]">System-Wide Activity Timeline</h2>
                            <p className="text-xs text-[#78716C]">
                                {dateFilter === 'all' ? 'All recorded activity' : `Activity in the last ${dateFilter}`}
                                {' · '}{activityTimeline.length} events
                            </p>
                        </div>
                    </div>
                </div>
                <div className="divide-y divide-[#F5F5F4] max-h-[600px] overflow-y-auto">
                    {activityTimeline.length === 0 ? (
                        <div className="px-6 py-12 text-center">
                            <Activity className="h-8 w-8 text-[#E7E5E4] mx-auto mb-3" />
                            <p className="text-sm text-[#78716C]">No activity recorded in this period.</p>
                        </div>
                    ) : (
                        activityTimeline.map((entry) => {
                            const meta = ACTIVITY_META[entry.type];
                            const Icon = meta.icon;
                            return (
                                <div
                                    key={entry.id}
                                    className="px-6 py-3.5 flex items-start gap-4 hover:bg-[#FAFAF9]/50 transition-colors group"
                                >
                                    <div className={`p-1.5 rounded-full ${meta.bg} shrink-0 mt-0.5`}>
                                        <Icon className={`h-4 w-4 ${meta.color}`} />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <p className="text-sm font-semibold text-[#1C1917] truncate">
                                                {entry.label}
                                            </p>
                                            <span className="text-xs text-[#78716C] whitespace-nowrap">
                                                {formatRelativeTime(entry.timestamp)}
                                            </span>
                                        </div>
                                        <p className="text-xs text-[#78716C] mt-0.5 truncate">
                                            {entry.description}
                                        </p>
                                    </div>
                                    {entry.href && (
                                        <Link
                                            href={entry.href}
                                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#57534E] bg-[#FAFAF9] border border-[#E5E0DB] hover:bg-[#F5F5F4] transition-colors shrink-0"
                                        >
                                            <Eye className="h-3 w-3" />
                                            View
                                        </Link>
                                    )}
                                </div>
                            );
                        })
                    )}
                </div>
            </section>

            <AccidentSummary />
        </div>
    );
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatRelativeTime(dateStr: string): string {
    const now = Date.now();
    const then = new Date(dateStr).getTime();
    const diffMs = now - then;
    const diffMin = Math.floor(diffMs / 60000);
    const diffHrs = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMin < 1) return 'Just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffHrs < 24) return `${diffHrs}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return formatDay(dateStr);
}

function PipelineRow({ label, href, pipeline }: {
    label: string;
    href: string;
    pipeline: { total: number; approved?: number; pending: number; rejected?: number };
}) {
    return (
        <tr>
            <th scope="row" className="px-5 py-3 text-left font-medium">
                <Link href={href} className="text-[#B45309] hover:underline">{label}</Link>
            </th>
            {[pipeline.total, pipeline.approved, pipeline.pending, pipeline.rejected].map((value, i) => (
                <td key={i} className="px-5 py-3 text-right tabular-nums text-[#1C1917]">{value ?? '—'}</td>
            ))}
        </tr>
    );
}
