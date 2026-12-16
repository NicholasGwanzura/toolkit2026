'use client';

import { useState, type Dispatch, type SetStateAction } from 'react';
import { ArrowLeft, ArrowRight, ShieldAlert, ShieldCheck } from 'lucide-react';
import {
    JobTypeLabels, JobTypeDescriptions,
    type JobType, type PlannerJob, type PlannerSafetyChecklistItem,
    type RefrigerantSafetyClass, type Refrigerant,
} from '@/types/index';
import { DEFAULT_PLANNER_SAFETY_CHECKLIST } from '@/constants/job-planner';
import { ZIMBABWE_PROVINCES } from '@/constants/registry';
import { createPlannerJob } from '@/lib/api';
import { findConflicts, isPastDate } from '@/lib/planner-conflicts';
import { safetyClassFor } from '@/lib/common-refrigerants';
import { SAFETY_CLASSES } from '@/lib/equipment-record';
import { applicableItems, isFlammableClass } from '@/lib/planner-lifecycle';
import { RefrigerantAutocomplete, refrigerantLabel } from '@/components/RefrigerantAutocomplete';
import { Drawer } from '@/components/ui/Drawer';
import { Steps } from '@/components/ui/Steps';
import { DetailList } from '@/components/ui/DetailList';
import { Checkbox, FieldError, FieldGrid, Input, Radio, Select, Textarea } from '@/components/ui/Field';
import { Notice } from '@/components/dashboard/DashboardCard';
import { BTN_PRIMARY, BTN_SECONDARY } from '@/components/supplier/styles';
import { BADGE_SIZE } from '@/components/ui/compact';

export interface PlannerFormState {
    clientId: string; clientName: string; location: string;
    province: string; district: string;
    jobType: JobType;
    /** Chosen by hand only when the gas has no class on record. Never defaulted. */
    refrigerantClass: RefrigerantSafetyClass | '';
    refrigerant: Refrigerant | null; amount: number;
    scheduledDate: string; technicianId: string; technicianName: string;
    /** Ids of the checklist items ticked one by one. */
    checked: string[]; notes: string; newSystem: boolean;
}

interface TechnicianOption { id: string; name: string }

const STEPS = [
    { id: 'site', label: 'Client And Site', hint: 'Installation or servicing, and where' },
    { id: 'gas', label: 'Gas And Safety', hint: 'Refrigerant, class and checks' },
    { id: 'schedule', label: 'Schedule And Review', hint: 'Date, technician, then save' },
] as const;

/** Installation or servicing. Stored as the job's newSystem flag: an installation must record gas and charge to complete. */
export const WORK_KINDS = [
    { id: 'installation', newSystem: true, label: 'Installation', description: 'A new system. Gas used and charge in kg must be recorded to complete the job.' },
    { id: 'servicing', newSystem: false, label: 'Servicing', description: 'Maintenance or repair on an existing system.' },
] as const;

export function workKindLabel(newSystem: boolean | undefined) {
    return newSystem ? 'Installation' : 'Servicing';
}

type Errors = { clientName?: string; location?: string; province?: string; refrigerantClass?: string; scheduledDate?: string };

const REF_STYLES: Partial<Record<RefrigerantSafetyClass, string>> = {
    A1: 'border-[#E5E0DB] bg-[#F5F5F4] text-[#44403C]',
    A2L: 'border-amber-200 bg-[#FEF3C7] text-[#92400E]',
    A3: 'border-red-200 bg-red-100 text-red-700',
};

function slugify(value: string): string {
    return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'client';
}

function formatDay(iso: string) {
    if (!iso) return '—';
    return new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso));
}

export interface PlanJobFlowProps {
    form: PlannerFormState;
    setForm: Dispatch<SetStateAction<PlannerFormState>>;
    jobs: readonly PlannerJob[];
    technicians: readonly TechnicianOption[];
    /** Org admins assign the job; everyone else books it for themselves. */
    canAssign: boolean;
    sessionUserId?: string;
    todayIso: string;
    onClose: () => void;
    onCreated: (job: PlannerJob) => void;
}

/** The 3-step job planner: Client And Site, Gas And Safety, Schedule And Review. Mount it to open it. */
export function PlanJobFlow({ form, setForm, jobs, technicians, canAssign, sessionUserId, todayIso, onClose, onCreated }: PlanJobFlowProps) {
    const [step, setStep] = useState(0);
    const [errors, setErrors] = useState<Errors>({});
    const [submitError, setSubmitError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const gasClass = safetyClassFor(form.refrigerant);
    const refrigerantClass = gasClass ?? form.refrigerantClass;
    const safetyItems = refrigerantClass ? applicableItems(DEFAULT_PLANNER_SAFETY_CHECKLIST.map(i => ({ ...i })), refrigerantClass) : [];
    const conflicts = findConflicts([...jobs], form.technicianId || sessionUserId, form.scheduledDate);
    const pastDate = isPastDate(form.scheduledDate, todayIso);
    const technicianLabel = canAssign ? (technicians.find(t => t.id === form.technicianId)?.name ?? 'Assigned to me') : 'Assigned to you';

    const set = <K extends keyof PlannerFormState>(key: K, value: PlannerFormState[K]) => {
        setForm(p => ({ ...p, [key]: value }));
        setErrors(e => ({ ...e, [key]: undefined }));
    };

    const validate = (index: number): Errors => {
        const next: Errors = {};
        if (index === 0) {
            if (!form.clientName.trim()) next.clientName = 'Enter the client name.';
            if (!form.location.trim()) next.location = 'Enter the site address.';
            if (!form.province.trim()) next.province = 'Choose a province.';
        }
        if (index === 1 && !refrigerantClass) next.refrigerantClass = 'Choose the refrigerant, or its safety class if the gas is not known yet.';
        if (index === 2 && !form.scheduledDate) next.scheduledDate = 'Choose a date.';
        return next;
    };

    const goTo = (target: number) => {
        for (let index = step; index < target; index++) {
            const found = validate(index);
            if (Object.keys(found).length > 0) { setErrors(found); setStep(index); return; }
        }
        setErrors({});
        setSubmitError('');
        setStep(target);
    };

    const submit = async () => {
        const problem = [0, 1, 2].find(index => Object.keys(validate(index)).length > 0);
        if (problem !== undefined) { setErrors(validate(problem)); setStep(problem); return; }
        if (!refrigerantClass) return;
        const checklistItems = DEFAULT_PLANNER_SAFETY_CHECKLIST.map((i): PlannerSafetyChecklistItem => ({ ...i, completed: form.checked.includes(i.id) }));
        setSubmitting(true);
        setSubmitError('');
        try {
            const selectedTechnician = technicians.find(t => t.id === form.technicianId || t.name === form.technicianName);
            const created = await createPlannerJob({
                clientId: slugify(form.clientName),
                clientName: form.clientName.trim(),
                location: form.location.trim(),
                province: form.province.trim(),
                district: form.district.trim() || undefined,
                jobType: form.jobType, refrigerantClass,
                refrigerantId: form.refrigerant?.id,
                refrigerantType: form.refrigerant ? refrigerantLabel(form.refrigerant) : undefined,
                amount: form.amount > 0 ? form.amount : undefined,
                status: 'scheduled', scheduledDate: form.scheduledDate,
                newSystem: form.newSystem,
                technicianId: selectedTechnician?.id,
                technicianName: selectedTechnician?.name,
                preJobChecklistComplete: applicableItems(checklistItems, refrigerantClass).every(i => i.completed),
                checklistItems,
                notes: form.notes,
            });
            onCreated(created);
        } catch (err) {
            setSubmitError(err instanceof Error ? err.message : 'Failed to create job.');
            setSubmitting(false);
        }
    };

    const lastStep = step === STEPS.length - 1;
    const close = () => { if (!submitting) onClose(); };
    const checkedCount = safetyItems.filter(i => form.checked.includes(i.id)).length;

    return (
        <Drawer
            open
            onClose={close}
            title="Plan a Job"
            description="Add a job to the shared planner in three steps."
            size="lg"
            footer={
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <button type="button" onClick={step === 0 ? close : () => goTo(step - 1)} className={BTN_SECONDARY}>
                        {step === 0 ? 'Cancel' : (<><ArrowLeft className="h-4 w-4" aria-hidden="true" />Back</>)}
                    </button>
                    <button type="submit" form="plan-job-form" disabled={submitting} className={BTN_PRIMARY}>
                        {lastStep ? (submitting ? 'Saving…' : 'Save Job') : (<>Next<ArrowRight className="h-4 w-4" aria-hidden="true" /></>)}
                    </button>
                </div>
            }
        >
            <form
                id="plan-job-form"
                noValidate
                onSubmit={e => { e.preventDefault(); if (lastStep) void submit(); else goTo(step + 1); }}
                className="space-y-6"
            >
                <Steps steps={STEPS} current={step} onStepClick={index => { setSubmitError(''); setErrors({}); setStep(index); }} />

                {step === 0 && (
                    <div className="space-y-5">
                        <fieldset>
                            <legend className="mb-1.5 text-sm font-medium text-[#1C1917]">Work</legend>
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                {WORK_KINDS.map(kind => {
                                    const selected = form.newSystem === kind.newSystem;
                                    return (
                                        <div key={kind.id} className={`border p-3 ${selected ? 'border-[#1C1917] bg-[#F7F4EF]' : 'border-[#E5E0DB] bg-white'}`}>
                                            <Radio id={`job-work-${kind.id}`} name="job-work" checked={selected}
                                                onChange={() => set('newSystem', kind.newSystem)}
                                                label={kind.label} description={kind.description} />
                                        </div>
                                    );
                                })}
                            </div>
                        </fieldset>
                        <FieldGrid>
                            <Input id="job-client" label="Client Name" required value={form.clientName}
                                onChange={e => set('clientName', e.target.value)} placeholder="e.g. Meikles Hotel" error={errors.clientName} />
                            <Input id="job-location" label="Location" required value={form.location}
                                onChange={e => set('location', e.target.value)} placeholder="Street address" error={errors.location} />
                            <Select id="job-province" label="Province" required value={form.province}
                                onChange={e => set('province', e.target.value)} error={errors.province}>
                                <option value="">Choose a province</option>
                                {ZIMBABWE_PROVINCES.map(p => <option key={p.id} value={p.name}>{p.name}</option>)}
                            </Select>
                            <Input id="job-district" label="District" optional value={form.district}
                                onChange={e => set('district', e.target.value)} />
                            <Select id="job-type" label="Equipment Type" value={form.jobType} wrapperClassName="sm:col-span-2"
                                onChange={e => set('jobType', e.target.value as JobType)} hint={JobTypeDescriptions[form.jobType]}>
                                {Object.keys(JobTypeLabels).map(t => <option key={t} value={t}>{JobTypeLabels[t as JobType]}</option>)}
                            </Select>
                        </FieldGrid>
                    </div>
                )}

                {step === 1 && (
                    <div className="space-y-5">
                        <FieldGrid>
                            <div className="sm:col-span-2">
                                <p className="mb-1.5 text-sm font-medium text-[#1C1917]">Refrigerant (Gas)</p>
                                <RefrigerantAutocomplete
                                    value={form.refrigerant}
                                    onSelect={r => { setForm(p => ({ ...p, refrigerant: r, refrigerantClass: '', checked: [] })); setErrors({}); }}
                                    placeholder="Search gas, e.g. R290, R-32"
                                />
                            </div>
                            <Select id="job-class" label="Refrigerant Safety Class" required value={refrigerantClass} disabled={Boolean(gasClass)}
                                onChange={e => { setForm(p => ({ ...p, refrigerantClass: e.target.value as RefrigerantSafetyClass, checked: [] })); setErrors({}); }}
                                error={errors.refrigerantClass}
                                hint={gasClass ? 'Set by the refrigerant.' : form.refrigerant ? 'This gas has no class on record. Check its data sheet.' : 'Filled in when you choose the gas.'}>
                                <option value="">Choose a class</option>
                                {SAFETY_CLASSES.map(c => <option key={c} value={c}>{c}</option>)}
                            </Select>
                            <Input id="job-amount" label="Estimated Amount" optional type="number" min="0" step="0.1" unit="kg" mono
                                value={form.amount || ''} onChange={e => set('amount', parseFloat(e.target.value) || 0)} placeholder="e.g. 12.5" />
                        </FieldGrid>

                        {refrigerantClass && isFlammableClass(refrigerantClass) && (
                            <div role="note" className="flex items-start gap-3 border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                                <ShieldAlert className="mt-0.5 h-5 w-5 flex-shrink-0" aria-hidden="true" />
                                <p><strong>{refrigerantClass} is flammable.</strong> The ventilation and ignition-source checks apply to this job.</p>
                            </div>
                        )}
                        {safetyItems.length > 0 && (
                            <fieldset className="border border-amber-200 bg-amber-50 p-4">
                                <legend className="flex items-center gap-2 px-1 text-sm font-bold text-amber-900">
                                    <ShieldCheck className="h-4 w-4" aria-hidden="true" /> Pre-Job Safety Checks
                                </legend>
                                <p className="text-xs text-amber-900">You can book the job with these open. Tick each one on site; the job cannot start until all are ticked.</p>
                                <div className="mt-3 space-y-2">
                                    {safetyItems.map(item => (
                                        <Checkbox key={item.id} id={`job-check-${item.id}`} label={item.label}
                                            checked={form.checked.includes(item.id)}
                                            onChange={e => setForm(p => ({ ...p, checked: e.target.checked ? [...p.checked, item.id] : p.checked.filter(id => id !== item.id) }))} />
                                    ))}
                                </div>
                            </fieldset>
                        )}
                    </div>
                )}

                {step === 2 && (
                    <div className="space-y-6">
                        <FieldGrid>
                            <Input id="job-date" label="Scheduled Date" required type="date" mono value={form.scheduledDate}
                                onChange={e => set('scheduledDate', e.target.value)} error={errors.scheduledDate} />
                            {canAssign ? (
                                <Select id="job-tech" label="Technician" value={form.technicianId}
                                    onChange={e => {
                                        const technician = technicians.find(t => t.id === e.target.value);
                                        setForm(p => ({ ...p, technicianId: e.target.value, technicianName: technician?.name ?? '' }));
                                    }}>
                                    <option value="">Assign to me</option>
                                    {technicians.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                                </Select>
                            ) : (
                                <div>
                                    <p className="mb-1.5 text-sm font-medium text-[#1C1917]">Technician</p>
                                    <p className="flex h-11 items-center border border-[#E5E0DB] bg-[#F7F4EF] px-3 text-sm text-[#44403C]">Assigned to you</p>
                                </div>
                            )}
                            {(pastDate || conflicts.length > 0) && (
                                <div className="space-y-1 border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 sm:col-span-2">
                                    {pastDate && <p>This date is in the past.</p>}
                                    {conflicts.length > 0 && <p>Already booked that day: {conflicts.map(c => c.clientName).join(', ')}.</p>}
                                </div>
                            )}
                            <Textarea id="job-notes" label="Notes" optional rows={3} wrapperClassName="sm:col-span-2" value={form.notes}
                                onChange={e => set('notes', e.target.value)} placeholder="Scope, parts required, or follow-up notes…" />
                        </FieldGrid>

                        <section aria-labelledby="plan-job-review" className="border-t border-[#E5E0DB] pt-5">
                            <h3 id="plan-job-review" className="mb-4 text-sm font-semibold text-[#1C1917]">Review before saving</h3>
                            <DetailList
                                columns={2}
                                items={[
                                    { label: 'Client', value: form.clientName.trim() || '—' },
                                    { label: 'Location', value: form.location.trim() || '—' },
                                    { label: 'Province', value: form.province || '—' },
                                    { label: 'District', value: form.district.trim() || 'Not given' },
                                    { label: 'Work', value: workKindLabel(form.newSystem) },
                                    { label: 'Equipment Type', value: JobTypeLabels[form.jobType] },
                                    { label: 'Refrigerant', value: form.refrigerant ? refrigerantLabel(form.refrigerant) : 'Not chosen yet', mono: !!form.refrigerant },
                                    {
                                        label: 'Safety Class',
                                        value: refrigerantClass
                                            ? <span className={`${BADGE_SIZE} ${REF_STYLES[refrigerantClass] ?? 'border-[#E5E0DB] bg-[#F5F5F4] text-[#57534E]'}`}>{refrigerantClass}</span>
                                            : '—',
                                    },
                                    { label: 'Estimated Amount', value: form.amount > 0 ? `${form.amount.toLocaleString('en-GB')} kg` : 'Not given', mono: form.amount > 0 },
                                    { label: 'Safety Checks', value: safetyItems.length ? `${checkedCount} of ${safetyItems.length} ticked` : 'None apply', mono: safetyItems.length > 0 },
                                    { label: 'Date', value: formatDay(form.scheduledDate), mono: true },
                                    { label: 'Technician', value: technicianLabel },
                                ]}
                            />
                            {!refrigerantClass && <div className="mt-3"><FieldError>Go back to Gas And Safety and choose a class.</FieldError></div>}
                        </section>

                        {submitError && <Notice tone="danger" role="alert">{submitError}</Notice>}
                    </div>
                )}
            </form>
        </Drawer>
    );
}
