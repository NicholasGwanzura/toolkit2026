'use client';

import { useEffect, useId, useRef, useState } from 'react';
import type { RejectionNotes } from '@/lib/api';

const TEXTAREA =
  'mt-2 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm font-normal focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500';

/** The one rejection form for every application: the applicant always gets an explanation. */
export function RejectApplicationDialog({
  name,
  busy = false,
  onConfirm,
  onCancel,
}: {
  name: string;
  busy?: boolean;
  onConfirm: (notes: RejectionNotes) => void;
  onCancel: () => void;
}) {
  const [applicantMessage, setApplicantMessage] = useState('');
  const [internalNotes, setInternalNotes] = useState('');
  const titleId = useId();
  const messageRef = useRef<HTMLTextAreaElement>(null);
  const onCancelRef = useRef(onCancel);
  useEffect(() => { onCancelRef.current = onCancel; });

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    messageRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') onCancelRef.current(); };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      previous?.focus();
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div role="dialog" aria-modal="true" aria-labelledby={titleId} className="w-full max-w-md rounded-xl border border-gray-200 bg-white p-6 shadow-xl">
        <h3 id={titleId} className="text-base font-semibold text-gray-900">Reject: {name}</h3>
        <label className="mt-4 block text-sm font-semibold text-gray-800">
          Message to the applicant
          <span className="ml-1 font-normal text-gray-500">(required, emailed to them)</span>
          <textarea
            ref={messageRef}
            value={applicantMessage}
            onChange={(e) => setApplicantMessage(e.target.value)}
            rows={3}
            placeholder="Explain what was missing or why this was not approved..."
            className={TEXTAREA}
          />
        </label>
        <label className="mt-4 block text-sm font-semibold text-gray-800">
          Internal note
          <span className="ml-1 font-normal text-gray-500">(admins only, never emailed)</span>
          <textarea
            value={internalNotes}
            onChange={(e) => setInternalNotes(e.target.value)}
            rows={2}
            placeholder="Optional"
            className={TEXTAREA}
          />
        </label>
        <div className="mt-4 flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-600 transition hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onConfirm({ applicantMessage: applicantMessage.trim(), internalNotes: internalNotes.trim() || undefined })}
            disabled={busy || !applicantMessage.trim()}
            className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? 'Rejecting…' : 'Confirm rejection'}
          </button>
        </div>
      </div>
    </div>
  );
}
