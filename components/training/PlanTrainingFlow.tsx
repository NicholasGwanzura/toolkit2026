'use client';

import { useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { createTrainingSession, updateTrainingSession } from '@/lib/api';
import { ZIMBABWE_PROVINCES } from '@/constants/registry';
import { Modal } from '@/components/ui/Modal';
import { Steps } from '@/components/ui/Steps';
import { DetailList } from '@/components/ui/DetailList';
import { Input, Select, Textarea } from '@/components/ui/Field';
import { Notice } from '@/components/dashboard/DashboardCard';
import { BTN_PRIMARY, BTN_SECONDARY } from '@/components/supplier/styles';
import { validateTrainingSession, TRAINING_LIMITS } from '@/lib/training-session';
import { DEFAULT_TRAINING_TYPE, TRAINING_TYPES, TRAINING_TYPE_LABELS, isTrainingType, EVENT_HOST_LABELS } from '@/lib/event-types';
import type { TrainingSession } from '@/types/index';

const STEPS = [
    { id: 'details', label: 'Details', hint: 'What you will teach' },
    { id: 'schedule', label: 'Schedule And Venue', hint: 'When, where, how much' },
    { id: 'review', label: 'Review', hint: 'Check, then submit' },
];

interface FormState {
    title: string;
    trainingType: string;
    summary: string;
    startDate: string;
    endDate: string;
    venue: string;
    province: string;
    seats: string;
}

type Errors = Partial<Record<keyof FormState, string>>;

const pad = (n: number) => String(n).padStart(2, '0');
function toDateTimeInput(value: string) {
    const d = new Date(value);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
const when = (value: string) =>
    value ? new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(value)) : '—';

function initial(existing: TrainingSession | undefined, region: string): FormState {
    if (existing) {
        return {
            title: existing.title, trainingType: existing.trainingType, summary: existing.summary, venue: existing.venue, province: existing.province,
            startDate: toDateTimeInput(existing.startDate), endDate: toDateTimeInput(existing.endDate),
            seats: String(existing.seats),
        };
    }
    return { title: '', trainingType: DEFAULT_TRAINING_TYPE, summary: '', venue: '', province: region, startDate: '', endDate: '', seats: '20' };
}

export interface PlanTrainingFlowProps {
    /** Editing an existing plan when set. */
    existing?: TrainingSession;
    region: string;
    /** HEVACRAZ plans go straight to the calendar; everyone else submits for approval. */
    isAdmin: boolean;
    onClose: () => void;
    onDone: (message: string) => void;
}

/** The 3-step Plan Training flow: Details, Schedule And Venue, Review. Mount it to open it, unmount to close it. */
export function PlanTrainingFlow({ existing, region, isAdmin, onClose, onDone }: PlanTrainingFlowProps) {
    const [step, setStep] = useState(0);
    const [form, setForm] = useState<FormState>(() => initial(existing, region));
    const [errors, setErrors] = useState<Errors>({});
    const [submitError, setSubmitError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const set = (key: keyof FormState) => (event: { target: { value: string } }) => {
        setForm((c) => ({ ...c, [key]: event.target.value }));
        setErrors((c) => ({ ...c, [key]: undefined }));
    };

    const validate = (index: number): Errors => {
        const next: Errors = {};
        if (index === 0) {
            if (!form.title.trim()) next.title = 'Enter a title.';
            else if (form.title.trim().length > TRAINING_LIMITS.title) next.title = `Keep the title under ${TRAINING_LIMITS.title} characters.`;
            if (!isTrainingType(form.trainingType)) next.trainingType = 'Choose a type of training.';
            if (!form.summary.trim()) next.summary = 'Describe what learners will cover.';
            else if (form.summary.trim().length > TRAINING_LIMITS.summary) next.summary = `Keep the summary under ${TRAINING_LIMITS.summary} characters.`;
        }
        if (index === 1) {
            const result = validateTrainingSession({
                title: 'x', summary: 'x', venue: form.venue, province: form.province,
                startDate: new Date(form.startDate), endDate: new Date(form.endDate),
                seats: Number(form.seats), trainingType: form.trainingType,
            });
            if (!result.ok) {
                const e = result.error;
                if (/venue/i.test(e)) next.venue = e;
                else if (/province/i.test(e)) next.province = e;
                else if (/start/i.test(e) || /end date must/i.test(e)) next.startDate = e;
                else if (/end/i.test(e)) next.endDate = e;
                else next.seats = e;
            }
        }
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
        const problem = [0, 1].find((index) => Object.keys(validate(index)).length > 0);
        if (problem !== undefined) { goTo(problem); return; }
        setSubmitting(true);
        setSubmitError('');
        const payload = {
            title: form.title.trim(), summary: form.summary.trim(), venue: form.venue.trim(), province: form.province,
            startDate: new Date(form.startDate).toISOString(), endDate: new Date(form.endDate).toISOString(),
            seats: Number(form.seats), trainingType: form.trainingType as TrainingSession['trainingType'],
        };
        try {
            if (existing) {
                const updated = await updateTrainingSession(existing.id, payload);
                onDone(updated.status === 'pending_approval' && existing.status !== 'pending_approval'
                    ? `"${updated.title}" was updated and sent back to HEVACRAZ for approval.`
                    : `"${updated.title}" updated.`);
            } else {
                const created = await createTrainingSession(payload);
                onDone(isAdmin ? `"${created.title}" added to the training calendar.` : `"${created.title}" submitted. It goes on the calendar once HEVACRAZ approves it.`);
            }
        } catch (err) {
            setSubmitError(err instanceof Error ? err.message : 'The training could not be submitted. Try again.');
            setSubmitting(false);
        }
    };

    const lastStep = step === 2;
    const editingApproved = !!existing && ['scheduled', 'open', 'full'].includes(existing.status);
    const finalLabel = existing
        ? (isAdmin ? 'Save Changes' : 'Resubmit For HEVACRAZ Approval')
        : (isAdmin ? 'Add To Calendar' : 'Submit For HEVACRAZ Approval');

    return (
        <Modal
            open
            onClose={onClose}
            title={existing ? 'Edit Training' : 'Plan Training'}
            description={isAdmin ? 'Add the details, schedule and venue. HEVACRAZ plans go straight to the calendar.' : 'Add the details, schedule and venue, then send it to HEVACRAZ for approval.'}
            size="lg"
            footer={
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <button type="button" onClick={step === 0 ? onClose : () => goTo(step - 1)} className={BTN_SECONDARY}>
                        {step === 0 ? 'Cancel' : (<><ArrowLeft className="h-4 w-4" aria-hidden="true" />Back</>)}
                    </button>
                    <button type="submit" form="plan-training-form" disabled={submitting} className={BTN_PRIMARY}>
                        {lastStep ? (submitting ? 'Submitting…' : finalLabel) : (<>Continue<ArrowRight className="h-4 w-4" aria-hidden="true" /></>)}
                    </button>
                </div>
            }
        >
            <form
                id="plan-training-form"
                noValidate
                onSubmit={(event) => { event.preventDefault(); if (lastStep) void submit(); else goTo(step + 1); }}
                className="space-y-6"
            >
                <Steps steps={STEPS} current={step} onStepClick={(index) => { setSubmitError(''); setStep(index); }} />

                {editingApproved && !isAdmin && (
                    <Notice tone="warning">This training is approved. Changing the title, dates, venue or seats sends it back to HEVACRAZ for approval.</Notice>
                )}
                {existing?.status === 'rejected' && existing.reviewNote && (
                    <Notice tone="danger">HEVACRAZ said: {existing.reviewNote}</Notice>
                )}

                {step === 0 && (
                    <div className="space-y-5">
                        <Input id="plan-title" label="Training Title" value={form.title} onChange={set('title')} error={errors.title} maxLength={TRAINING_LIMITS.title} />
                        <Select id="plan-type" label="Type Of Training" value={form.trainingType} onChange={set('trainingType')} error={errors.trainingType}>
                            <option value="">Choose a type</option>
                            {TRAINING_TYPES.map((t) => <option key={t} value={t}>{TRAINING_TYPE_LABELS[t]}</option>)}
                        </Select>
                        <Textarea id="plan-summary" label="Summary And Learner Outcomes" rows={5} value={form.summary} onChange={set('summary')} error={errors.summary} hint="What learners will be able to do afterwards." />
                    </div>
                )}

                {step === 1 && (
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                        <Input id="plan-start" label="Starts" type="datetime-local" mono value={form.startDate} onChange={set('startDate')} error={errors.startDate} />
                        <Input id="plan-end" label="Ends" type="datetime-local" mono value={form.endDate} onChange={set('endDate')} error={errors.endDate} />
                        <Input id="plan-venue" label="Venue" value={form.venue} onChange={set('venue')} error={errors.venue} />
                        <Select id="plan-province" label="Province" value={form.province} onChange={set('province')} error={errors.province}>
                            <option value="">Choose a province</option>
                            {form.province && !ZIMBABWE_PROVINCES.some((p) => p.name === form.province) && <option value={form.province}>{form.province}</option>}
                            {ZIMBABWE_PROVINCES.map((p) => <option key={p.name} value={p.name}>{p.name}</option>)}
                        </Select>
                        <Input id="plan-seats" label="Seats" type="number" min="1" step="1" inputMode="numeric" mono value={form.seats} onChange={set('seats')} error={errors.seats} />
                    </div>
                )}

                {step === 2 && (
                    <div className="space-y-5">
                        {submitError && <Notice tone="danger" role="alert">{submitError}</Notice>}
                        <DetailList
                            columns={2}
                            items={[
                                { label: 'Title', value: form.title.trim() },
                                { label: 'Type Of Training', value: isTrainingType(form.trainingType) ? TRAINING_TYPE_LABELS[form.trainingType] : '—' },
                                { label: 'Host', value: EVENT_HOST_LABELS[existing?.host ?? 'hevacraz'] },
                                { label: 'Province', value: form.province },
                                { label: 'Starts', value: when(form.startDate), mono: true },
                                { label: 'Ends', value: when(form.endDate), mono: true },
                                { label: 'Venue', value: form.venue.trim() },
                                { label: 'Seats', value: form.seats, mono: true },
                                { label: 'Summary', value: <span className="whitespace-pre-line">{form.summary.trim()}</span> },
                            ]}
                        />
                        <div className="border border-[#E5E0DB] bg-[#F7F4EF] p-4">
                            <p className="text-sm font-semibold text-[#1C1917]">Approval Path</p>
                            <p className="mt-1 text-sm text-[#44403C]">
                                {isAdmin ? 'As HEVACRAZ, your plan goes straight onto the calendar.' : 'HEVACRAZ reviews the plan. It appears on the public calendar only once approved, and you are notified of the decision.'}
                            </p>
                        </div>
                    </div>
                )}
            </form>
        </Modal>
    );
}
