'use client';

import { useState } from 'react';
import { ChevronRight, History, RotateCcw, Save, Trash2 } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { JobTypeLabels } from '@/types/index';
import type { SizingDraft, SizingSession } from '@/lib/sizing-session';
import { CALCULATOR_LABELS } from './constants';
import { Notice } from './fields';

interface Props {
  signedIn: boolean;
  sessions: SizingSession[];
  draft: SizingDraft | null;
  notice: string;
  onDismissNotice: () => void;
  suggestedLabel: string;
  summary: { jobType: string; calculatorLabel: string; room: string; loadKw: number; openIssues: number };
  onSave: (label: string) => void;
  onResume: (saved: SizingSession | SizingDraft) => void;
  onRemove: (id: string) => void;
  onDiscardDraft: () => void;
  onReset: () => void;
}

const when = (value: string) => new Intl.DateTimeFormat('en-ZW', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));

const outline = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-[#E5E0DB] bg-white px-4 text-sm font-semibold text-[#1C1917] hover:bg-[#FAFAF9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60';
const solid = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-[#1C1917] bg-[#1C1917] px-4 text-sm font-semibold text-white hover:bg-[#292524] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60';

/** Autosave status, saved cases, the save dialog and Reset to Defaults. */
export function SessionBar({ signedIn, sessions, draft, notice, onDismissNotice, suggestedLabel, summary, onSave, onResume, onRemove, onDiscardDraft, onReset }: Props) {
  const [saveOpen, setSaveOpen] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const [label, setLabel] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E5E0DB] bg-white p-3">
        <p className="min-w-0 text-sm text-[#57534E]">
          {signedIn
            ? sessions[0]
              ? `${sessions.length} saved case${sessions.length === 1 ? '' : 's'} · last saved ${when(sessions[0].savedAt)} · progress autosaves on this device`
              : 'Progress autosaves on this device. No saved cases yet.'
            : 'Sign in to keep your sizing progress on this device.'}
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={outline} onClick={() => setListOpen(true)} disabled={!signedIn}>
            <History className="h-4 w-4" aria-hidden="true" />
            Saved Cases ({sessions.length})
          </button>
          <button type="button" className={solid} onClick={() => { setLabel(suggestedLabel); setSaveOpen(true); }} disabled={!signedIn}>
            <Save className="h-4 w-4" aria-hidden="true" />
            Save Case
          </button>
          <button type="button" className={outline} onClick={() => setConfirmReset(true)}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Reset To Defaults
          </button>
        </div>
      </div>

      {confirmReset && (
        <Notice tone="warning" role="alert">
          <p className="font-semibold">Reset every sizing input to its default?</p>
          <p>Saved cases are not affected.</p>
          <div className="mt-2 flex gap-2">
            <button type="button" className={solid} onClick={() => { onReset(); setConfirmReset(false); }}>Reset Inputs</button>
            <button type="button" className={outline} onClick={() => setConfirmReset(false)}>Keep My Inputs</button>
          </div>
        </Notice>
      )}

      {notice && (
        <p className="flex flex-wrap items-center gap-2 rounded-md border border-[#5A7D5A]/50 bg-[#F4F8F4] px-3 py-2 text-sm font-semibold text-[#2F4A2F]">
          {notice}
          <button type="button" onClick={onDismissNotice} className="min-h-8 underline">Dismiss</button>
        </p>
      )}

      {draft && signedIn && (
        <div role="note" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#B45309]/40 bg-[#FFFBEB] p-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#78350F]">Continue Your Unfinished Sizing</p>
            <p className="text-sm text-[#78350F]">
              {JobTypeLabels[draft.inputs.jobType]} · {draft.inputs.roomWidth}×{draft.inputs.roomLength} m ·{' '}
              {draft.calculator === 'wizard' ? `Cooling Load Wizard, step ${draft.step}` : CALCULATOR_LABELS[draft.calculator]}
              {draft.loadKw > 0 ? ` · ${draft.loadKw.toFixed(2)} kW` : ''} · autosaved {when(draft.savedAt)}
            </p>
          </div>
          <div className="flex gap-2">
            <button type="button" className={solid} onClick={() => onResume(draft)}>Continue</button>
            <button type="button" className={outline} onClick={onDiscardDraft}>Start Fresh</button>
          </div>
        </div>
      )}

      <Modal
        open={saveOpen}
        onClose={() => setSaveOpen(false)}
        title="Save Sizing Case"
        description="Saved to this device so you can close the tab and pick the same calculation up later."
        icon={<Save className="h-5 w-5" aria-hidden="true" />}
        size="sm"
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" className={outline} onClick={() => setSaveOpen(false)}>Cancel</button>
            <button type="submit" form="sizing-save-session" className={solid}>Save Case</button>
          </div>
        }
      >
        <form id="sizing-save-session" onSubmit={(e) => { e.preventDefault(); onSave(label.trim() || suggestedLabel); setSaveOpen(false); }} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="sizing-case-name" className="block text-sm font-semibold">Case Name</label>
            <input
              id="sizing-case-name"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              maxLength={80}
              className="min-h-12 w-full rounded-md border border-[#E5E0DB] px-3 text-base outline-none focus-visible:border-[#1C1917] focus-visible:ring-2 focus-visible:ring-[#B45309]"
            />
          </div>
          <dl className="space-y-1.5 rounded-md border border-[#E5E0DB] bg-[#FAFAF9] p-3 text-sm">
            {([['Job Type', summary.jobType], ['Calculator', summary.calculatorLabel], ['Room', summary.room], ['Estimated Load', `${summary.loadKw.toFixed(2)} kW`]] as const).map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3"><dt className="text-[#78716C]">{k}</dt><dd className="font-semibold">{v}</dd></div>
            ))}
          </dl>
          {summary.openIssues > 0 && (
            <Notice tone="warning" role="note">{summary.openIssues} input{summary.openIssues === 1 ? ' still needs' : 's still need'} correcting, so the saved load is a working figure.</Notice>
          )}
        </form>
      </Modal>

      <Modal
        open={listOpen}
        onClose={() => setListOpen(false)}
        title="Saved Sizing Cases"
        description={`${sessions.length} case${sessions.length === 1 ? '' : 's'} stored on this device. Resuming replaces the current inputs.`}
        icon={<History className="h-5 w-5" aria-hidden="true" />}
        size="md"
      >
        {sessions.length === 0 ? (
          <p className="py-6 text-center text-sm text-[#57534E]">No saved cases yet. Use Save Case to keep one.</p>
        ) : (
          <ul className="space-y-3">
            {sessions.map((saved) => (
              <li key={saved.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E5E0DB] bg-white p-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{saved.label}</p>
                  <p className="text-sm text-[#57534E]">
                    {JobTypeLabels[saved.inputs.jobType]} · {CALCULATOR_LABELS[saved.calculator]}
                    {saved.calculator === 'wizard' ? ` (step ${saved.step})` : ''} · {saved.loadKw.toFixed(2)} kW
                    {saved.technicianName ? ` · ${saved.technicianName}` : ''} · {when(saved.savedAt)}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button type="button" className={solid} onClick={() => { onResume(saved); setListOpen(false); }}>
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    Resume
                  </button>
                  <button type="button" className={outline} onClick={() => onRemove(saved.id)} aria-label={`Delete ${saved.label}`}>
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Modal>
    </div>
  );
}
