'use client';

import { useEffect, useId, useRef, useState } from 'react';

/** Asks for the reason before an issued certificate is revoked. The reason is shown on the public verification page. */
export function RevokeCertificateDialog({
  certificateNumber,
  holder,
  noun = 'Certificate',
  busy = false,
  error,
  onConfirm,
  onCancel,
}: {
  certificateNumber: string;
  holder: string;
  /** What is being revoked, e.g. "Certificate" or "ID Card". */
  noun?: string;
  busy?: boolean;
  error?: string;
  onConfirm: (reason: string) => void;
  onCancel: () => void;
}) {
  const [reason, setReason] = useState('');
  const titleId = useId();
  const ref = useRef<HTMLTextAreaElement>(null);
  const onCancelRef = useRef(onCancel);
  useEffect(() => { onCancelRef.current = onCancel; });

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    ref.current?.focus();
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
        <h3 id={titleId} className="text-base font-semibold text-gray-900">Revoke {noun} {certificateNumber}</h3>
        <p className="mt-2 text-sm text-gray-600">
          This withdraws the {noun.toLowerCase()} held by {holder}. Anyone who checks it will see it as revoked, with the date and this reason.
        </p>
        <label className="mt-4 block text-sm font-semibold text-gray-800">
          Reason
          <span className="ml-1 font-normal text-gray-500">(required, shown publicly)</span>
          <textarea
            ref={ref}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            maxLength={500}
            className="mt-2 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm font-normal focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </label>
        {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
        <div className="mt-4 flex justify-end gap-3">
          <button type="button" onClick={onCancel} disabled={busy} className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-600 transition hover:bg-gray-50">
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onConfirm(reason.trim())}
            disabled={busy || !reason.trim()}
            className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? 'Revoking…' : `Revoke ${noun}`}
          </button>
        </div>
      </div>
    </div>
  );
}
