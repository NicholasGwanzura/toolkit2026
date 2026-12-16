'use client';

import { useMemo, useState } from 'react';
import { Archive, BellRing, ChevronRight, Pencil, Plus, Search, TimerReset, X } from 'lucide-react';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { useRouter } from 'next/navigation';
import { AddEquipmentDialog } from '@/components/AddEquipmentDialog';
import { Dialog } from '@/components/course-management/Dialog';
import { findCommonRefrigerant } from '@/lib/common-refrigerants';
import { useAuth } from '@/lib/auth';
import { ZIMBABWE_PROVINCES } from '@/constants/registry';
import {
    type EquipmentRecord,
    type EquipmentStatus,
    type PredictiveAlert,
    JobTypeLabels,
    type JobType,
} from '@/types/index';
import { DEFAULT_PLANNER_SAFETY_CHECKLIST } from '@/constants/job-planner';
import { archiveEquipmentRecord, useEquipmentRecords, usePlannerJobs, createPlannerJob } from '@/lib/api';
import { controlClass } from '@/components/ui/field-styles';
import { BADGE_SIZE, COMPACT_BUTTON, COMPACT_ICON } from '@/components/ui/compact';

type ViewScope = 'own' | 'fleet';

function statusStyles(status: EquipmentStatus) {
    switch (status) {
        case 'normal':
            return 'bg-[#F1ECE4] text-[#5C4F3C] border-[#7A6A54]/30';
        case 'due-soon':
            return 'bg-amber-100 text-amber-700 border-amber-200';
        case 'overdue':
            return 'bg-red-100 text-red-700 border-red-200';
    }
}

interface ServiceBooking {
    scheduledDate: string;
    location: string;
    jobType: JobType;
}

const NO_REFRIGERANT = '__none__';

async function seedPlannerJob(record: EquipmentRecord, booking: ServiceBooking) {
    // Never guess a refrigerant: a wrong safety class would put the wrong checklist on the job.
    if (!record.refrigerantType) {
        throw new Error("This equipment has no refrigerant, so it can't be booked through the planner yet.");
    }
    const refrigerantClass = findCommonRefrigerant(record.refrigerantType)?.safetyClass ?? record.ashraeSafetyClass;
    if (!refrigerantClass) {
        throw new Error(`${record.equipmentId} has no refrigerant safety class. Add one before scheduling.`);
    }
    await createPlannerJob({
        clientId: record.id,
        clientName: record.clientName,
        equipmentId: record.equipmentId,
        location: booking.location,
        province: record.province,
        jobType: booking.jobType,
        refrigerantClass,
        ...(record.refrigerantId ? { refrigerantId: record.refrigerantId, refrigerantType: record.refrigerantType } : {}),
        status: 'scheduled',
        scheduledDate: booking.scheduledDate,
        preJobChecklistComplete: false,
        checklistItems: DEFAULT_PLANNER_SAFETY_CHECKLIST.map(item => ({ ...item, completed: false })),
        notes: `Scheduled from ${record.equipmentId} predictive maintenance alert.`,
    });
}

export default function FieldScheduling() {
    const router = useRouter();
    const { user: session } = useAuth();
    const [scope, setScope] = useState<ViewScope>(() => (session?.role === 'org_admin' ? 'fleet' : 'own'));
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState<EquipmentStatus | ''>('');
    const [provinceFilter, setProvinceFilter] = useState('');
    const [refrigerantFilter, setRefrigerantFilter] = useState('');
    const { data: recordsData, isLoading: recordsLoading } = useEquipmentRecords();
    const records = recordsData ?? [];
    const [selectedRecord, setSelectedRecord] = useState<EquipmentRecord | null>(null);
    const [message, setMessage] = useState('');
    const [schedulingId, setSchedulingId] = useState<string | null>(null);
    const [adding, setAdding] = useState(false);
    const [booking, setBooking] = useState<(ServiceBooking & { record: EquipmentRecord }) | null>(null);
    const [bookingError, setBookingError] = useState('');
    const [editing, setEditing] = useState<EquipmentRecord | null>(null);
    const [archiving, setArchiving] = useState<EquipmentRecord | null>(null);
    const isAdmin = session?.role === 'org_admin';
    const { data: plannerJobs = [] } = usePlannerJobs();

    const filteredRecords = useMemo(() => {
        return records.filter(record => {
            const searchMatch =
                !searchTerm ||
                record.equipmentId.toLowerCase().includes(searchTerm.toLowerCase()) ||
                record.clientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                record.province.toLowerCase().includes(searchTerm.toLowerCase());

            const scopeMatch =
                scope === 'fleet' ||
                !session ||
                (record.technicianId ? record.technicianId === session.id : record.technicianName === session.name);

            const statusMatch = !statusFilter || record.status === statusFilter;
            const provinceMatch = !provinceFilter || record.province === provinceFilter;
            const refrigerantMatch = !refrigerantFilter || record.refrigerantType === (refrigerantFilter === NO_REFRIGERANT ? '' : refrigerantFilter);

            return searchMatch && scopeMatch && statusMatch && provinceMatch && refrigerantMatch;
        });
    }, [records, scope, session, searchTerm, statusFilter, provinceFilter, refrigerantFilter]);

    const stats = [
        { label: 'Total Equipment', value: filteredRecords.length },
        { label: 'Due Soon', value: filteredRecords.filter(record => record.status === 'due-soon').length },
        { label: 'Overdue', value: filteredRecords.filter(record => record.status === 'overdue').length }
    ];

    const alerts: PredictiveAlert[] = filteredRecords
        .filter(record => record.status !== 'normal')
        .map(record => ({
            id: record.id,
            equipmentId: record.equipmentId,
            clientName: record.clientName,
            province: record.province,
            predictedFailureReason: record.predictedFailureReason ?? 'Service interval exceeded.',
            recommendedAction: record.recommendedAction ?? 'Schedule follow-up service.',
            urgency: record.status === 'overdue' ? 'high' : 'medium',
            status: record.status,
        }));

    const handleScheduleService = async (entry: EquipmentRecord | PredictiveAlert) => {
        const record =
            'refrigerantType' in entry
                ? entry
                : records.find(item => item.id === entry.id || item.equipmentId === entry.equipmentId);
        if (!record || schedulingId) return;

        // One open job per equipment alert: scheduling again would only create a duplicate.
        const existing = plannerJobs.find(job =>
            job.status !== 'completed' && job.status !== 'cancelled' && (
                job.equipmentId === record.equipmentId ||
                // Jobs created before equipmentId existed are recognised by their note.
                (!job.equipmentId && job.notes?.includes(`from ${record.equipmentId} predictive`))
            ),
        );
        if (existing) {
            setMessage(`${record.equipmentId} already has an open job (${existing.scheduledDate}). Opening the planner.`);
            router.push('/field-operations?tab=planner');
            return;
        }

        setBookingError('');
        setBooking({ record, scheduledDate: record.nextServiceDue, location: record.province, jobType: 'COLD_ROOM' });
    };

    const confirmBooking = async (event: React.FormEvent) => {
        event.preventDefault();
        if (!booking || schedulingId) return;
        const { record, ...details } = booking;
        setSchedulingId(record.id);
        setBookingError('');
        try {
            await seedPlannerJob(record, details);
            setBooking(null);
            setMessage(`Scheduled a planner job from ${record.equipmentId}.`);
            router.push('/field-operations?tab=planner');
        } catch (err) {
            setBookingError(err instanceof Error ? err.message : 'Failed to schedule the planner job.');
        } finally {
            setSchedulingId(null);
        }
    };

    const handleViewHistory = (record: EquipmentRecord) => {
        setSelectedRecord(record);
        setMessage(`Showing service history for ${record.equipmentId}.`);
    };

    const handleArchive = async () => {
        if (!archiving) return;
        const record = archiving;
        setArchiving(null);
        try {
            await archiveEquipmentRecord(record.id);
            if (selectedRecord?.id === record.id) setSelectedRecord(null);
            setMessage(`${record.equipmentId} archived.`);
        } catch (err) {
            setMessage(err instanceof Error ? err.message : 'Could not archive the equipment.');
        }
    };

    const uniqueRefrigerants = Array.from(new Set(records.map(record => record.refrigerantType).filter(Boolean))).sort();
    const hasUnassigned = records.some(record => !record.refrigerantType);

    return (
        <div className="space-y-6">
            {adding && <AddEquipmentDialog onClose={() => setAdding(false)} onSaved={(id) => { setAdding(false); setMessage(`${id} added to the register.`); }} />}
            {editing && <AddEquipmentDialog key={editing.id} record={editing} onClose={() => setEditing(null)} onSaved={(id) => { setEditing(null); setSelectedRecord(null); setMessage(`${id} updated.`); }} />}
            <Dialog isOpen={booking !== null} onOpenChange={(open) => { if (!open && !schedulingId) setBooking(null); }} title={`Schedule service for ${booking?.record.equipmentId ?? ''}`} description={booking?.record.clientName}>
                {booking && (
                    <form onSubmit={(event) => void confirmBooking(event)} className="space-y-4">
                        <label className="block text-sm font-medium text-[#1C1917]">
                            Date
                            <input type="date" required value={booking.scheduledDate} onChange={event => setBooking({ ...booking, scheduledDate: event.target.value })} className={controlClass('input', { className: 'mt-1' })} />
                        </label>
                        <label className="block text-sm font-medium text-[#1C1917]">
                            Site address
                            <input required value={booking.location} onChange={event => setBooking({ ...booking, location: event.target.value })} className={controlClass('input', { className: 'mt-1' })} />
                        </label>
                        <label className="block text-sm font-medium text-[#1C1917]">
                            Job type
                            <select value={booking.jobType} onChange={event => setBooking({ ...booking, jobType: event.target.value as JobType })} className={controlClass('select', { className: 'mt-1' })}>
                                {(Object.keys(JobTypeLabels) as JobType[]).map(type => <option key={type} value={type}>{JobTypeLabels[type]}</option>)}
                            </select>
                        </label>
                        {bookingError && <p role="alert" className="text-sm font-medium text-red-700">{bookingError}</p>}
                        <div className="flex justify-end gap-2">
                            <button type="button" onClick={() => setBooking(null)} className="min-h-11 rounded-lg border border-[#D6D3D1] bg-white px-4 text-sm font-semibold text-[#1C1917]">Cancel</button>
                            <button type="submit" disabled={schedulingId !== null} className="min-h-11 rounded-lg bg-[#B45309] px-4 text-sm font-semibold text-white hover:bg-[#92400E] disabled:opacity-60">{schedulingId ? 'Scheduling…' : 'Create Job'}</button>
                        </div>
                    </form>
                )}
            </Dialog>
            <ConfirmModal
                open={archiving !== null}
                variant="warning"
                title={`Archive ${archiving?.equipmentId ?? ''}?`}
                description="It leaves the register and stops raising alerts. Its service history is kept."
                confirmLabel="Archive"
                onConfirm={() => void handleArchive()}
                onCancel={() => setArchiving(null)}
            />
            {message && (
                <div role="status" className="flex items-start justify-between gap-3 rounded-lg border border-[#E5E0DB] bg-[#F5F5F4] px-4 py-3 text-sm font-medium text-[#44403C]">
                    <span>{message}</span>
                    <button type="button" onClick={() => setMessage('')} aria-label="Dismiss message" className="-m-2 shrink-0 rounded-lg p-2 hover:bg-[#F5F5F4]"><X className="h-4 w-4" aria-hidden="true" /></button>
                </div>
            )}

            {records.length > 0 && <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {stats.filter(stat => stat.label !== 'Total Equipment').map(stat => (
                    <div key={stat.label} className="rounded-lg border border-[#E5E0DB] bg-white p-5 shadow-sm">
                        <p className="text-sm font-semibold text-[#78716C]">{stat.label}</p>
                        <p className="mt-3 text-3xl font-bold text-[#1C1917]">{stat.value}</p>
                    </div>
                ))}
            </div>}

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
                <div className="space-y-6 xl:col-span-8">
                    {records.length > 0 && (
                    <div className="rounded-lg border border-[#E5E0DB] bg-white p-5 shadow-sm">
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
                            <div className="md:col-span-2">
                                <label htmlFor="eq-search" className="block text-sm font-medium text-[#1C1917] mb-1.5">Search</label>
                                <div className="relative">
                                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A8A29E]" />
                                    <input id="eq-search"
                                        type="text"
                                        placeholder="Search client, ID, or province..."
                                        value={searchTerm}
                                        onChange={event => setSearchTerm(event.target.value)}
                                        className={controlClass('input', { className: 'pl-10 pr-4' })}
                                    />
                                </div>
                            </div>
                            <div>
                                <label htmlFor="eq-status" className="block text-sm font-medium text-[#1C1917] mb-1.5">Status</label>
                                <select id="eq-status"
                                    value={statusFilter}
                                    onChange={event => setStatusFilter(event.target.value as EquipmentStatus | '')}
                                    className={controlClass('select')}
                                >
                                    <option value="">All status</option>
                                    <option value="normal">Normal</option>
                                    <option value="due-soon">Due Soon</option>
                                    <option value="overdue">Overdue</option>
                                </select>
                            </div>
                            {isAdmin && (
                            <div>
                                <label className="block text-sm font-medium text-[#1C1917] mb-1.5">Scope</label>
                                <button
                                    type="button"
                                    onClick={() => setScope(prev => (prev === 'own' ? 'fleet' : 'own'))}
                                    className="flex w-full items-center justify-between rounded-lg border border-[#E5E0DB] bg-[#F7F4EF] px-4 py-2.5 text-sm font-semibold text-[#1C1917] transition hover:bg-white"
                                >
                                    {scope === 'own' ? 'Own Equipment' : 'Fleet View'}
                                    <TimerReset className="h-4 w-4 text-[#A8A29E]" />
                                </button>
                            </div>
                            )}
                        </div>

                        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                            <div>
                                <label htmlFor="eq-province" className="block text-sm font-medium text-[#1C1917] mb-1.5">Province</label>
                                <select id="eq-province"
                                    value={provinceFilter}
                                    onChange={event => setProvinceFilter(event.target.value)}
                                    className={controlClass('select')}
                                >
                                    <option value="">All provinces</option>
                                    {ZIMBABWE_PROVINCES.map(province => (
                                        <option key={province.id} value={province.name}>
                                            {province.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label htmlFor="eq-gas" className="block text-sm font-medium text-[#1C1917] mb-1.5">Refrigerant</label>
                                <select id="eq-gas"
                                    value={refrigerantFilter}
                                    onChange={event => setRefrigerantFilter(event.target.value)}
                                    className={controlClass('select')}
                                >
                                    <option value="">All refrigerants</option>
                                    {uniqueRefrigerants.map(refrigerant => (
                                        <option key={refrigerant} value={refrigerant}>
                                            {refrigerant}
                                        </option>
                                    ))}
                                    {hasUnassigned && <option value={NO_REFRIGERANT}>No refrigerant</option>}
                                </select>
                            </div>
                        </div>
                    </div>
                    )}

                    <div className="overflow-hidden rounded-lg border border-[#E5E0DB] bg-white shadow-sm">
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E0DB] px-5 py-4">
                            <div>
                                <h2 className="text-lg font-bold text-[#1C1917]">Equipment Register</h2>
                                <p className="text-sm text-[#78716C]">Maintenance view with predictive actions.</p>
                            </div>
                            <button type="button" onClick={() => setAdding(true)} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#B45309] px-4 text-sm font-semibold text-white transition hover:bg-[#92400E]">
                                <Plus className="h-4 w-4" aria-hidden="true" /> Add Equipment
                            </button>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-[#E5E0DB]">
                                <thead className="bg-[#F7F4EF]">
                                    <tr>
                                        <th className="px-3 py-3 text-left text-xs font-semibold text-[#78716C]">Equipment ID</th>
                                        <th className="px-3 py-3 text-left text-xs font-semibold text-[#78716C]">Client</th>
                                        <th className="px-3 py-3 text-left text-xs font-semibold text-[#78716C]">Refrigerant</th>
                                        <th className="px-3 py-3 text-left text-xs font-semibold text-[#78716C]">Last Service</th>
                                        <th className="px-3 py-3 text-left text-xs font-semibold text-[#78716C]">Next Due</th>
                                        <th className="px-3 py-3 text-left text-xs font-semibold text-[#78716C]">Status</th>
                                        <th className="sticky right-0 bg-[#F7F4EF] px-3 py-3 text-right text-xs font-semibold text-[#78716C]">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#E5E0DB] bg-white">
                                    {filteredRecords.map(record => (
                                        <tr key={record.id} className="hover:bg-[#F7F4EF]/80">
                                            <td className="px-3 py-4 text-sm font-semibold text-[#1C1917]">{record.equipmentId}</td>
                                            <td className="px-3 py-4 text-sm text-[#44403C]">{record.clientName}</td>
                                            <td className="px-3 py-4 text-sm text-[#44403C]">{record.refrigerantType || <span className="text-[#78716C]">No refrigerant</span>}</td>
                                            <td className="px-3 py-4 text-sm text-[#44403C]">{record.lastServiceDate}</td>
                                            <td className="px-3 py-4 text-sm text-[#44403C]">{record.nextServiceDue}</td>
                                            <td className="px-3 py-4">
                                                <span className={`${BADGE_SIZE} capitalize ${statusStyles(record.status)}`}>
                                                    {record.status}
                                                </span>
                                            </td>
                                            <td className="sticky right-0 bg-white px-3 py-4">
                                                <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleScheduleService(record)}
                                                        disabled={schedulingId !== null}
                                                        className={COMPACT_BUTTON}
                                                    >
                                                        <Plus className={COMPACT_ICON} />
                                                        Schedule Service
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleViewHistory(record)}
                                                        className={COMPACT_BUTTON}
                                                    >
                                                        History
                                                        <ChevronRight className={COMPACT_ICON} />
                                                    </button>
                                                    <button type="button" onClick={() => setEditing(record)} aria-label={`Edit ${record.equipmentId}`} title="Edit" className={`${COMPACT_BUTTON} w-7 px-0`}>
                                                        <Pencil className={COMPACT_ICON} aria-hidden="true" />
                                                    </button>
                                                    <button type="button" onClick={() => setArchiving(record)} aria-label={`Archive ${record.equipmentId}`} title="Archive" className={`${COMPACT_BUTTON} w-7 px-0 hover:!border-red-700 hover:!text-red-700`}>
                                                        <Archive className={COMPACT_ICON} aria-hidden="true" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {recordsLoading && (
                            <div className="px-5 py-8 text-center text-sm text-[#78716C]">
                                Loading equipment register…
                            </div>
                        )}
                        {!recordsLoading && !filteredRecords.length && (
                            <div className="px-5 py-8 text-center text-sm text-[#78716C]">
                                {records.length === 0 ? (
                                    <>
                                        <p>No equipment is on your register yet.</p>
                                        <button type="button" onClick={() => setAdding(true)} className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-lg border border-[#D6D3D1] bg-white px-4 text-sm font-semibold text-[#1C1917] transition hover:bg-[#F7F4EF]">
                                            <Plus className="h-4 w-4" aria-hidden="true" /> Add Your First Equipment
                                        </button>
                                    </>
                                ) : 'No equipment matches the current filters.'}
                            </div>
                        )}
                    </div>
                </div>

                <div className="space-y-6 xl:col-span-4">
                    <div className="rounded-lg border border-[#E5E0DB] bg-white p-5 shadow-sm">
                        <div className="flex items-center gap-2">
                            <BellRing className="h-5 w-5 text-[#7A6A54]" />
                            <div>
                                <h2 className="text-lg font-bold text-[#1C1917]">Predictive Alerts</h2>
                                <p className="text-sm text-[#78716C]">Issues that should move into the planner.</p>
                            </div>
                        </div>
                        <div className="mt-4 space-y-3">
                            {alerts.length === 0 && <p className="text-sm text-[#78716C]">Nothing needs attention right now.</p>}
                            {alerts.map(alert => (
                                <details key={alert.id} className="rounded-lg border border-[#E5E0DB] bg-[#F7F4EF]/80 p-4">
                                    <summary className="cursor-pointer list-none">
                                        <div className="flex items-start justify-between gap-3">
                                        <div>
                                            <p className="text-sm font-semibold text-[#1C1917]">{alert.equipmentId}</p>
                                            <p className="text-xs text-[#78716C]">{alert.clientName}</p>
                                        </div>
                                            <span className={`${BADGE_SIZE} capitalize ${statusStyles(alert.status)}`}>
                                                {alert.status}
                                            </span>
                                        </div>
                                    </summary>
                                    <div className="mt-4 space-y-3 border-t border-[#E5E0DB] pt-4">
                                        <div>
                                            <p className="text-xs font-semibold text-[#78716C]">Predicted failure</p>
                                            <p className="mt-1 text-sm text-[#44403C]">{alert.predictedFailureReason}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs font-semibold text-[#78716C]">Recommended action</p>
                                            <p className="mt-1 text-sm text-[#44403C]">{alert.recommendedAction}</p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => handleScheduleService(alert)}
                                            disabled={schedulingId !== null}
                                            className="inline-flex w-full disabled:cursor-not-allowed disabled:opacity-60 items-center justify-center gap-2 bg-[#1C1917] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#44403C]"
                                        >
                                            Create Job
                                        </button>
                                    </div>
                                </details>
                            ))}
                        </div>
                    </div>

                    {selectedRecord && (
                        <div className="rounded-lg border border-[#E5E0DB] bg-white p-5 shadow-sm">
                            <h2 className="text-lg font-bold text-[#1C1917]">Service History</h2>
                            <p className="text-sm text-[#78716C]">{selectedRecord.equipmentId}</p>
                            <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border border-[#E5E0DB] bg-[#F7F4EF] p-4 sm:grid-cols-3">
                                {[
                                    { label: 'Refrigerant', value: selectedRecord.refrigerantType || undefined, empty: 'No refrigerant' },
                                    { label: 'Charge', value: selectedRecord.chargeKg, unit: 'kg' },
                                    { label: 'Rated power', value: selectedRecord.ratedPowerKw, unit: 'kW' },
                                    { label: 'Voltage', value: selectedRecord.voltageV, unit: 'V' },
                                    { label: 'Phase', value: selectedRecord.phase === 'single' ? 'Single' : selectedRecord.phase === 'three' ? 'Three' : undefined },
                                    { label: 'Cooling capacity', value: selectedRecord.coolingCapacityKw, unit: 'kW' },
                                ].filter(item => item.value !== undefined || item.empty).map(item => (
                                    <div key={item.label}>
                                        <dt className="text-xs font-semibold text-[#78716C]">{item.label}</dt>
                                        <dd className="mt-0.5 text-sm text-[#1C1917]">
                                            {item.value === undefined ? <span className="text-[#78716C]">{item.empty}</span> : <>{item.value}{item.unit && <span className="ml-1 font-mono text-xs text-[#78716C]">{item.unit}</span>}</>}
                                        </dd>
                                    </div>
                                ))}
                            </dl>
                            <div className="mt-4 space-y-3">
                                {selectedRecord.serviceHistory.length === 0 && <p className="text-sm text-[#78716C]">No services recorded yet. Completing a job for this equipment adds one here.</p>}
                                {selectedRecord.serviceHistory.map(item => (
                                    <div key={`${selectedRecord.id}-${item.date}`} className="border border-[#E5E0DB] bg-[#F7F4EF] p-4">
                                        <div className="flex items-center justify-between gap-3">
                                            <p className="text-sm font-semibold text-[#1C1917]">{item.notes}</p>
                                            <span className="text-xs text-[#78716C]">{item.date}</span>
                                        </div>
                                        <p className="mt-1 text-sm text-[#57534E]">{item.status} by {item.technicianName}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
