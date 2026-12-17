'use client';

import { useMemo, useState } from 'react';
import {
    CalendarDays, Clock3, MapPin,
    Plus, Search, ShieldAlert, User, X,
} from 'lucide-react';
import {
    JobTypeLabels,
    type PlannerJob, type PlannerJobStatus,
    type RefrigerantSafetyClass,
} from '@/types/index';
import { useTechnicians, usePlannerJobs } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import JobActions from '@/components/JobActions';
import { PlanJobFlow, workKindLabel, type PlannerFormState } from '@/components/job-planner/PlanJobFlow';
import { isFlammableClass } from '@/lib/planner-lifecycle';
import { controlClass } from '@/components/ui/field-styles';
import { BADGE_SIZE, COMPACT_BUTTON } from '@/components/ui/compact';
import { BTN_PRIMARY } from '@/components/supplier/styles';

function addDays(base: string, n: number) {
    const d = new Date(base); d.setDate(d.getDate() + n);
    return d.toISOString().slice(0, 10);
}

function formatDate(s: string) {
    return new Intl.DateTimeFormat('en-GB', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date(s));
}

function formatDateShort(s: string) {
    return new Intl.DateTimeFormat('en-GB', { weekday: 'short', month: 'short', day: 'numeric' }).format(new Date(s));
}

const STATUS_STYLES: Record<PlannerJobStatus, string> = {
    scheduled:    'bg-[#F5F5F4] text-[#44403C] border-[#E5E0DB]',
    'in-progress':'bg-amber-50 text-amber-700 border-amber-200',
    completed:    'bg-[#EEF3EE] text-[#2F4A2F] border-[#5A7D5A]/30',
    'follow-up':  'bg-red-50 text-red-700 border-red-200',
    cancelled:    'bg-[#F5F5F4] text-[#78716C] border-[#E5E0DB]',
};

const REF_STYLES: Partial<Record<RefrigerantSafetyClass, string>> = {
    A1:  'bg-[#F5F5F4] text-[#44403C]',
    A2L: 'bg-[#FEF3C7] text-[#92400E]',
    A3:  'bg-red-100 text-red-700',
};
function refStyle(c: RefrigerantSafetyClass) { return REF_STYLES[c] ?? 'bg-[#F5F5F4] text-[#57534E]'; }

export function isoDate(date: Date) {
    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
    return local.toISOString().slice(0, 10);
}

function daysFromToday(days: number) {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return isoDate(date);
}

export default function JobPlanner() {
    const { user: session } = useAuth();
    const todayIso = isoDate(new Date());
    const canAssign = session?.role === 'org_admin';
    const { data: techniciansData } = useTechnicians(undefined, canAssign);
    const technicians = techniciansData ?? [];
    const { data: jobsData, isLoading: jobsLoading } = usePlannerJobs();
    const jobs = jobsData ?? [];
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedClient, setSelectedClient] = useState('');
    const [selectedStatus, setSelectedStatus] = useState('');
    const [startDate, setStartDate] = useState(() => daysFromToday(-30));
    const [endDate, setEndDate] = useState(() => daysFromToday(60));
    const [showModal, setShowModal] = useState(false);
    const [notice, setNotice] = useState('');
    const [formData, setFormData] = useState<PlannerFormState>({
        clientId: '', clientName: '', location: '', province: '', district: '',
        jobType: 'COLD_ROOM', refrigerantClass: '',
        refrigerant: null, amount: 0,
        scheduledDate: daysFromToday(0), technicianId: '',
        technicianName: '', checked: [], notes: '', newSystem: false,
    });

    const filteredJobs = useMemo(() => jobs.filter(job => {
        const q = searchTerm.toLowerCase();
        return (
            (!searchTerm || job.clientName.toLowerCase().includes(q) || job.location.toLowerCase().includes(q) || job.technicianName.toLowerCase().includes(q)) &&
            (!selectedClient || job.clientId === selectedClient) &&
            (!selectedStatus || job.status === selectedStatus) &&
            // Overdue work stays listed until it is finished, or it could never be completed.
            (job.scheduledDate >= startDate || job.status === 'scheduled' || job.status === 'in-progress' || job.status === 'follow-up') &&
            job.scheduledDate <= endDate
        );
    }), [jobs, searchTerm, selectedClient, selectedStatus, startDate, endDate]);

    const jobsByDate = useMemo(() => filteredJobs.reduce<Record<string, PlannerJob[]>>((acc, job) => {
        (acc[job.scheduledDate] = acc[job.scheduledDate] ?? []).push(job); return acc;
    }, {}), [filteredJobs]);

    const sortedDates = useMemo(() => Object.keys(jobsByDate).sort(), [jobsByDate]);

    const stats = [
        { label: 'Scheduled',   value: jobs.filter(j => j.status === 'scheduled').length,  icon: CalendarDays,  color: 'bg-[#F5F5F4] text-[#44403C]' },
        { label: 'In Progress', value: jobs.filter(j => j.status === 'in-progress').length,icon: Clock3,        color: 'bg-amber-50 text-amber-600' },
        { label: 'Follow-Up',   value: jobs.filter(j => j.status === 'follow-up').length,  icon: ShieldAlert,   color: 'bg-red-50 text-red-600' },
    ];

    // Client filter options are derived from real jobs (not a fixed list) so the picker
    // reflects whatever clients actually exist in the DB, and grows as new ones are added.
    const knownClients = useMemo(() => {
        const map = new Map<string, string>();
        for (const job of jobs) map.set(job.clientId, job.clientName);
        return Array.from(map.entries());
    }, [jobs]);

    const handleCreated = (created: PlannerJob) => {
        setShowModal(false);
        setNotice(`Job created for ${created.clientName} on ${formatDateShort(created.scheduledDate)}.`);
        setFormData(prev => ({ ...prev, jobType: 'COLD_ROOM', refrigerantClass: '', refrigerant: null, scheduledDate: addDays(prev.scheduledDate, 1), checked: [], notes: '', newSystem: false }));
        setTimeout(() => setNotice(''), 4000);
    };

    return (
        <div className="space-y-6">
            {/* Notice */}
            {notice && (
                <div className="flex items-center justify-between border border-[#5A7D5A]/30 bg-[#EEF3EE] px-4 py-3 text-sm font-medium text-[#2F4A2F]">
                    <span>{notice}</span>
                    <button type="button" aria-label="Dismiss message" onClick={() => setNotice('')}><X className="h-4 w-4" aria-hidden="true" /></button>
                </div>
            )}

            {/* Stats */}
            {jobs.length > 0 && <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
                {stats.map(s => {
                    const Icon = s.icon;
                    return (
                        <div key={s.label} className="rounded-lg border border-[#E5E0DB] bg-white p-5 shadow-sm">
                            <div className="flex items-center justify-between">
                                <p className="text-sm font-semibold text-[#78716C]">{s.label}</p>
                                <span className={`rounded-lg p-2 ${s.color}`}><Icon className="h-4 w-4" /></span>
                            </div>
                            <p className="mt-3 text-3xl font-bold text-[#1C1917]">{s.value}</p>
                        </div>
                    );
                })}
            </div>}

            {/* Filter Bar */}
            <div className="rounded-lg border border-[#E5E0DB] bg-white p-5 shadow-sm">
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
                    <div className="relative xl:col-span-2">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A8A29E]" />
                        <input
                            type="text" value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
                            aria-label="Search jobs" placeholder="Search client, location, or technician…"
                            className={controlClass('input', { className: 'pl-10 pr-4' })}
                        />
                    </div>
                    <select aria-label="Filter by client" value={selectedClient} onChange={e => setSelectedClient(e.target.value)}
                        className={controlClass('select')}>
                        <option value="">All clients</option>
                        {knownClients.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
                    </select>
                    <select aria-label="Filter by status" value={selectedStatus} onChange={e => setSelectedStatus(e.target.value)}
                        className={controlClass('select')}>
                        <option value="">All statuses</option>
                        <option value="scheduled">Scheduled</option>
                        <option value="in-progress">In Progress</option>
                        <option value="completed">Completed</option>
                        <option value="follow-up">Follow-up</option>
                        <option value="cancelled">Cancelled</option>
                    </select>
                    <button type="button" onClick={() => setShowModal(true)} className={BTN_PRIMARY}>
                        <Plus className="h-4 w-4" aria-hidden="true" /> Plan a Job
                    </button>
                </div>
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                    <div>
                        <label htmlFor="jobs-from" className="block text-sm font-medium text-[#1C1917] mb-1.5">From</label>
                        <input id="jobs-from" type="date" value={startDate} onChange={e => setStartDate(e.target.value)}
                            className={controlClass('input')} />
                    </div>
                    <div>
                        <label htmlFor="jobs-to" className="block text-sm font-medium text-[#1C1917] mb-1.5">To</label>
                        <input id="jobs-to" type="date" value={endDate} onChange={e => setEndDate(e.target.value)}
                            className={controlClass('input')} />
                    </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                    {[
                        { label: 'Next 7 Days', from: daysFromToday(0), to: daysFromToday(7) },
                        { label: 'Next 30 Days', from: daysFromToday(0), to: daysFromToday(30) },
                        { label: 'Default Window', from: daysFromToday(-30), to: daysFromToday(60) },
                        { label: 'All Dates', from: '0000-01-01', to: '9999-12-31' },
                    ].map(range => (
                        <button key={range.label} type="button" onClick={() => { setStartDate(range.from); setEndDate(range.to); }}
                            className={COMPACT_BUTTON}>
                            {range.label}
                        </button>
                    ))}
                </div>
                <p className="mt-3 text-xs text-[#78716C]">{filteredJobs.length} job{filteredJobs.length !== 1 ? 's' : ''} across {sortedDates.length} date{sortedDates.length !== 1 ? 's' : ''}</p>
            </div>

            {/* Timeline */}
            <div className="space-y-6">
                {jobsLoading && (
                    <div className="rounded-lg border border-[#E5E0DB] bg-white p-10 text-center">
                        <p className="text-sm font-semibold text-[#78716C]">Loading jobs…</p>
                    </div>
                )}
                {!jobsLoading && sortedDates.length === 0 && (
                    <div className="rounded-lg border border-dashed border-[#E5E0DB] bg-white p-10 text-center">
                        <CalendarDays className="mx-auto mb-3 h-8 w-8 text-[#E7E5E4]" />
                        <p className="text-sm font-semibold text-[#78716C]">No jobs match the current filters</p>
                    </div>
                )}
                {sortedDates.map(date => (
                    <div key={date}>
                        {/* Date header */}
                        <div className="mb-3 flex items-center gap-3">
                            <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg border border-[#E5E0DB] bg-white shadow-sm">
                                <CalendarDays className="h-4 w-4 text-[#D97706]" />
                            </div>
                            <div>
                                <p className="text-sm font-bold text-[#1C1917]">{formatDate(date)}</p>
                                <p className="text-xs text-[#78716C]">{jobsByDate[date].length} job{jobsByDate[date].length !== 1 ? 's' : ''} scheduled</p>
                            </div>
                            <div className="flex-1 border-t border-[#E5E0DB]" />
                        </div>

                        {/* Job cards */}
                        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                            {jobsByDate[date].map(job => (
                                <div key={job.id} className="rounded-lg border border-[#E5E0DB] bg-white p-5 shadow-sm hover:border-[#D6D3D1]  transition-all">
                                    <div className="flex items-start justify-between gap-2 mb-3">
                                        <div className="min-w-0">
                                            <p className="font-bold text-[#1C1917] truncate">{job.clientName}</p>
                                            <p className="flex items-center gap-1 mt-0.5 text-xs text-[#78716C]">
                                                <MapPin className="h-3 w-3 flex-shrink-0" />{job.location}
                                            </p>
                                        </div>
                                        <span className={`${BADGE_SIZE} capitalize ${STATUS_STYLES[job.status]}`}>
                                            {job.status.replace('-', ' ')}
                                        </span>
                                    </div>
                                    <p className={`mb-3 font-mono text-xs font-semibold uppercase tracking-wide ${job.newSystem ? 'text-[#B45309]' : 'text-[#57534E]'}`}>{workKindLabel(job.newSystem)}</p>

                                    <div className="grid grid-cols-3 gap-3 border-t border-[#E5E0DB] pt-3 text-xs">
                                        <div>
                                            <p className="font-semibold text-[#78716C]">Equipment</p>
                                            <p className="mt-1 font-medium text-[#1C1917]">{JobTypeLabels[job.jobType]}</p>
                                        </div>
                                        <div>
                                            <p className="font-semibold text-[#78716C]">Ref. Class</p>
                                            <span className={`mt-1 inline-block rounded px-2 py-0.5 font-semibold ${refStyle(job.refrigerantClass)}`}>
                                                {job.refrigerantClass}
                                            </span>
                                        </div>
                                        <div>
                                            <p className="font-semibold text-[#78716C]">{job.newSystem ? 'Gas / Charge' : 'Gas Used'}</p>
                                            <p className="mt-1 font-medium text-[#1C1917]">{job.refrigerantType || '—'}{job.amount ? ` · ${job.amount} kg` : ''}</p>
                                        </div>
                                    </div>

                                    <div className="mt-3 flex items-center gap-2 text-xs text-[#78716C] border-t border-[#E5E0DB] pt-3">
                                        <User className="h-3.5 w-3.5 flex-shrink-0" />
                                        <span className="truncate">{job.technicianName}</span>
                                    </div>

                                    {job.notes && (
                                        <p className="mt-2 text-xs text-[#78716C] line-clamp-2">{job.notes}</p>
                                    )}

                                    {isFlammableClass(job.refrigerantClass) && (
                                        <div className="mt-3 flex items-center gap-2 rounded-lg border border-amber-100 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                                            <ShieldAlert className="h-3.5 w-3.5 flex-shrink-0" />
                                            Safety checklist required
                                        </div>
                                    )}

                                    <JobActions job={job} allJobs={jobs} technicians={session?.role === 'org_admin' ? technicians : undefined} today={todayIso} />
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
            </div>

            {showModal && (
                <PlanJobFlow
                    form={formData}
                    setForm={setFormData}
                    jobs={jobs}
                    technicians={technicians}
                    canAssign={canAssign}
                    sessionUserId={session?.id}
                    todayIso={todayIso}
                    onClose={() => setShowModal(false)}
                    onCreated={handleCreated}
                />
            )}
        </div>
    );
}
