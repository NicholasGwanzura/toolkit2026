'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Steps } from '@/components/ui/Steps';
import { DetailList, type DetailItem } from '@/components/ui/DetailList';
import { Notice } from '@/components/dashboard/DashboardCard';
import { FieldError } from '@/components/ui/Field';
import { Check, Clock } from 'lucide-react';
import { cn } from '@/lib/utils';
import { canProceed, MAX_REASON_LENGTH, reasonLabelFor, type ReviewStep } from '@/lib/review-modal';

export interface ReviewCheck {
  id: string;
  label: string;
}

export interface ReviewExtraAction {
  id: string;
  label: string;
  /** Label for the reason box when this action is chosen. Defaults to "Reason". */
  reasonLabel?: string;
  tone?: 'neutral' | 'danger';
  onSubmit: (reason: string) => Promise<void>;
}

export interface ReviewModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  /** Why this item is in the queue. Built only from facts in the record. */
  waitingReason: string;
  /** Record details: a list of label/value pairs, or any node. */
  details: DetailItem[] | ReactNode;
  /** Things the reviewer ticks before deciding. May be empty. */
  checks?: ReviewCheck[];
  /** Text of the Approve choice and its confirm button. Defaults to "Approve". */
  approveLabel?: string;
  /** Text of the Reject choice and its confirm button. Defaults to "Reject". */
  rejectLabel?: string;
  /** Helper line under the reason box when rejecting. Defaults to "The applicant will see this."; pass "" for none. */
  rejectHint?: string;
  /** Extra decision options shown next to Approve and Reject, each with its own handler. */
  extraActions?: ReviewExtraAction[];
  onDecision: (decision: 'approve' | 'reject', reason: string) => Promise<void>;
  /** Parent-controlled busy flag; the modal also tracks its own while a decision is in flight. */
  busy?: boolean;
}

const STEPS = [
  { id: 'details', label: 'Details' },
  { id: 'checks', label: 'Checks' },
  { id: 'decision', label: 'Decision' },
] as const;

export function ReviewModal(props: ReviewModalProps) {
  const { open, onClose, title, subtitle, waitingReason, details, checks = [], extraActions = [], onDecision, busy } = props;
  const approveLabel = props.approveLabel ?? 'Approve';
  const rejectLabel = props.rejectLabel ?? 'Reject';

  const [step, setStep] = useState<ReviewStep>(0);
  const [ticked, setTicked] = useState<Set<string>>(new Set());
  const [choice, setChoice] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setStep(0);
    setTicked(new Set());
    setChoice(null);
    setReason('');
    setError(null);
    setSubmitting(false);
  }, [open]);

  const working = submitting || !!busy;
  const checkIds = checks.map((c) => c.id);
  const extra = extraActions.find((a) => a.id === choice);
  const ok = canProceed(step, { checkIds, ticked, choice, reason });

  const options = [
    { id: 'approve', label: approveLabel, danger: false },
    { id: 'reject', label: rejectLabel, danger: true },
    ...extraActions.map((a) => ({ id: a.id, label: a.label, danger: a.tone === 'danger' })),
  ];
  const chosen = options.find((o) => o.id === choice);
  const reasonLabel = choice === 'approve' || choice === 'reject' ? reasonLabelFor(choice) : extra?.reasonLabel ?? 'Reason';

  async function submit() {
    if (!ok || !choice || working) return;
    setSubmitting(true);
    setError(null);
    try {
      if (extra) await extra.onSubmit(reason.trim());
      else await onDecision(choice as 'approve' | 'reject', reason.trim());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Try again.');
      setSubmitting(false);
    }
  }

  const detailsIsList = Array.isArray(details) && details.every((d) => d && typeof d === 'object' && 'label' in d && 'value' in d);

  const footer = (
    <div className="flex items-center justify-between gap-3">
      <button
        type="button"
        onClick={() => (step === 0 ? onClose() : setStep((step - 1) as ReviewStep))}
        disabled={working}
        className="border border-[#E5E0DB] bg-white px-4 py-2 text-sm font-medium text-[#57534E] transition hover:bg-[#F7F4EF] disabled:opacity-50"
      >
        {step === 0 ? 'Cancel' : 'Back'}
      </button>
      {step < 2 ? (
        <button
          type="button"
          onClick={() => setStep((step + 1) as ReviewStep)}
          disabled={!ok}
          className="bg-[#1C1917] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#292524] disabled:cursor-not-allowed disabled:opacity-40"
        >
          Next
        </button>
      ) : (
        <button
          type="button"
          onClick={submit}
          disabled={!ok || working}
          className={cn(
            'px-4 py-2 text-sm font-medium text-white transition disabled:cursor-not-allowed disabled:opacity-40',
            chosen?.danger ? 'bg-[#B91C1C] hover:bg-[#991B1B]' : 'bg-[#1C1917] hover:bg-[#292524]',
          )}
        >
          {working ? 'Saving…' : chosen ? chosen.label : 'Choose A Decision'}
        </button>
      )}
    </div>
  );

  return (
    <Modal open={open} onClose={() => !working && onClose()} title={title} description={subtitle} size="md" footer={footer}>
      <Steps steps={STEPS} current={step} className="mb-5" />

      {step === 0 && (
        <div className="space-y-5">
          <Notice tone="warning" icon={Clock}>
            Why It&apos;s Waiting: {waitingReason}
          </Notice>
          {detailsIsList ? <DetailList items={details as DetailItem[]} columns={2} /> : (details as ReactNode)}
        </div>
      )}

      {step === 1 && (
        <div className="space-y-3">
          {checks.length === 0 ? (
            <p className="text-sm text-[#57534E]">No checks for this item.</p>
          ) : (
            <>
              <p className="text-sm text-[#57534E]">Tick each check once you have confirmed it.</p>
              <ul className="space-y-2">
                {checks.map((c) => {
                  const on = ticked.has(c.id);
                  return (
                    <li key={c.id}>
                      <label className={cn('flex cursor-pointer items-start gap-3 border p-3 text-sm', on ? 'border-[#7A6A54] bg-[#F1ECE4]' : 'border-[#E5E0DB] bg-white')}>
                        <input
                          type="checkbox"
                          checked={on}
                          onChange={() =>
                            setTicked((prev) => {
                              const next = new Set(prev);
                              if (next.has(c.id)) next.delete(c.id);
                              else next.add(c.id);
                              return next;
                            })
                          }
                          className="sr-only"
                        />
                        <span className={cn('mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center border', on ? 'border-[#7A6A54] bg-[#7A6A54] text-white' : 'border-[#A8A29E] bg-white')} aria-hidden="true">
                          {on && <Check className="h-3 w-3" />}
                        </span>
                        <span className="text-[#1C1917]">{c.label}</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <div role="radiogroup" aria-label="Decision" className={cn('grid gap-3', options.length > 2 ? 'sm:grid-cols-3' : 'sm:grid-cols-2')}>
            {options.map((o) => {
              const on = choice === o.id;
              return (
                <button
                  key={o.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setChoice(o.id)}
                  disabled={working}
                  className={cn(
                    'border px-4 py-4 text-sm font-semibold transition',
                    on ? (o.danger ? 'border-[#B91C1C] bg-red-50 text-[#991B1B]' : 'border-[#1C1917] bg-[#1C1917] text-white') : 'border-[#E5E0DB] bg-white text-[#1C1917] hover:border-[#1C1917]',
                  )}
                >
                  {o.label}
                </button>
              );
            })}
          </div>

          {choice && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="review-reason" className="text-sm font-medium text-[#1C1917]">
                {reasonLabel} <span aria-hidden="true" className="text-[#B91C1C]">*</span>
              </label>
              <textarea
                id="review-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                maxLength={MAX_REASON_LENGTH}
                rows={4}
                disabled={working}
                className="w-full border border-[#D6D3D1] px-3 py-2.5 text-sm focus:border-[#1C1917] focus:outline-none focus:ring-1 focus:ring-[#1C1917]"
              />
              <p className="text-[13px] leading-5 text-[#78716C]">
                At least 5 characters.{choice === 'reject' && (props.rejectHint ?? 'The applicant will see this.') ? ` ${props.rejectHint ?? 'The applicant will see this.'}` : ''}
              </p>
            </div>
          )}

          {error && <FieldError>{error}</FieldError>}
        </div>
      )}
    </Modal>
  );
}
