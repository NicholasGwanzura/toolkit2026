'use client';

import { useRef, useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import type { RejectionNotes } from '@/lib/api';

const TEXTAREA =
  'mt-2 w-full rounded-lg border border-[#D6D3D1] px-3 py-2.5 text-sm font-normal focus:border-[#E5E0DB] focus:outline-none focus:ring-1 focus:ring-[#1C1917]';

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
  const messageRef = useRef<HTMLTextAreaElement>(null);

  return (
    <Modal
      open
      onClose={onCancel}
      size="sm"
      title={`Reject ${name}`}
      footer={
        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="rounded-md border border-[#E5E0DB] px-4 py-2 text-sm font-medium text-[#57534E] transition hover:bg-[#F7F4EF]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onConfirm({ applicantMessage: applicantMessage.trim(), internalNotes: internalNotes.trim() || undefined })}
            disabled={busy || !applicantMessage.trim()}
            className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? 'Rejecting…' : 'Confirm Rejection'}
          </button>
        </div>
      }
    >
      <label className="block text-sm font-medium text-[#1C1917]">
        Message to the applicant
        <span className="ml-1 font-normal text-[#78716C]">(required, emailed to them)</span>
        <textarea
          ref={messageRef}
          autoFocus
          value={applicantMessage}
          onChange={(e) => setApplicantMessage(e.target.value)}
          rows={3}
          placeholder="Explain what was missing or why this was not approved..."
          className={TEXTAREA}
        />
      </label>
      <label className="block text-sm font-medium text-[#1C1917]">
        Internal note
        <span className="ml-1 font-normal text-[#78716C]">(admins only, never emailed)</span>
        <textarea
          value={internalNotes}
          onChange={(e) => setInternalNotes(e.target.value)}
          rows={2}
          placeholder="Optional"
          className={TEXTAREA}
        />
      </label>
    </Modal>
  );
}
