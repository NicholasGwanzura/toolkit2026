'use client';

import { useState } from 'react';
import { mutate } from 'swr';
import { Award, CreditCard, Download, Loader2, Mail, RefreshCw } from 'lucide-react';
import { RevokeCertificateDialog } from '@/components/admin/RevokeCertificateDialog';
import { useConfirm } from '@/components/admin/useConfirm';
import { useToast } from '@/components/ui/Toast';
import { useNationalCertificates, type NationalCertificateEntry } from '@/lib/api';
import { KIND_LABEL, formatLongDate, type NationalCertificateKind } from '@/lib/national-certificate';
import { describeExpiry } from '@/lib/verification-status';

const STATUS_STYLE: Record<NationalCertificateEntry['status'], string> = {
  valid: 'bg-[#EEF3EE] text-[#2F4A2F]',
  expired: 'bg-red-100 text-red-800',
  revoked: 'bg-red-100 text-red-800',
  superseded: 'bg-[#F5F5F4] text-[#44403C]',
};
const STATUS_LABEL: Record<NationalCertificateEntry['status'], string> = {
  valid: 'Valid',
  expired: 'Expired',
  revoked: 'Revoked',
  superseded: 'Replaced',
};

async function readError(res: Response, fallback: string) {
  const body = await res.json().catch(() => ({})) as { error?: string };
  return body.error ?? fallback;
}

type Group = { current: NationalCertificateEntry | null; history: NationalCertificateEntry[] };

/** The technician's current National Certificate and ID card: issue, reissue, download, email, revoke. */
export function NationalCertificatesPanel({
  technicianId,
  technicianName,
  hasEmail,
  canIssue,
  canRevoke,
}: {
  technicianId: string;
  technicianName: string;
  hasEmail: boolean;
  canIssue: boolean;
  canRevoke: boolean;
}) {
  const { data, error, isLoading } = useNationalCertificates(technicianId);
  const { success, error: toastError } = useToast();
  const { confirm, dialog } = useConfirm();
  const [busy, setBusy] = useState<string | null>(null);
  const [revoking, setRevoking] = useState<NationalCertificateEntry | null>(null);
  const [revokeError, setRevokeError] = useState('');
  const url = `/api/technicians/${technicianId}/national-certificate`;
  const refresh = () => mutate(url);
  const blocked = data?.blockedReason ?? null;

  const issue = async (kind: NationalCertificateKind, replacing: boolean) => {
    const label = KIND_LABEL[kind];
    if (replacing && !(await confirm({
      title: `Reissue the ${label}?`,
      description: `${technicianName}'s current ${label.toLowerCase()} will be marked as replaced and stop verifying. A new number is issued.`,
      confirmLabel: 'Reissue',
      variant: 'warning',
    }))) return;
    setBusy(`issue-${kind}`);
    try {
      const res = await fetch(url, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind }) });
      if (!res.ok) throw new Error(await readError(res, `Could not issue the ${label.toLowerCase()}.`));
      success(`${label} issued`);
      await refresh();
    } catch (cause) {
      toastError(cause instanceof Error ? cause.message : 'Could not issue.');
    } finally {
      setBusy(null);
    }
  };

  const download = async (entry: NationalCertificateEntry) => {
    setBusy(`download-${entry.kind}`);
    try {
      const res = await fetch(`${url}/pdf?kind=${entry.kind}`, { credentials: 'same-origin' });
      if (!res.ok) throw new Error(await readError(res, 'Could not download the PDF.'));
      const href = URL.createObjectURL(await res.blob());
      const link = document.createElement('a');
      link.href = href;
      link.download = `${entry.certificateNumber}.pdf`;
      link.click();
      URL.revokeObjectURL(href);
    } catch (cause) {
      toastError(cause instanceof Error ? cause.message : 'Could not download the PDF.');
    } finally {
      setBusy(null);
    }
  };

  const send = async (entry: NationalCertificateEntry) => {
    if (!(await confirm({
      title: `Email the certificate to ${technicianName}?`,
      description: `${entry.certificateNumber} will be sent to the email on file. It cannot be recalled.`,
      confirmLabel: 'Send Certificate',
    }))) return;
    setBusy('send');
    try {
      const res = await fetch(`/api/technicians/${technicianId}/send-certificate`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ certificateNumber: entry.certificateNumber }),
      });
      if (!res.ok) throw new Error(await readError(res, 'Failed to send the certificate.'));
      success('Certificate emailed');
    } catch (cause) {
      toastError(cause instanceof Error ? cause.message : 'Failed to send the certificate.');
    } finally {
      setBusy(null);
    }
  };

  const revoke = async (reason: string) => {
    if (!revoking) return;
    setBusy('revoke');
    setRevokeError('');
    try {
      const res = await fetch(`/api/national-certificates/${revoking.id}/revoke`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason }),
      });
      if (!res.ok) throw new Error(await readError(res, 'Could not revoke.'));
      success('Revoked');
      setRevoking(null);
      await refresh();
    } catch (cause) {
      setRevokeError(cause instanceof Error ? cause.message : 'Could not revoke.');
    } finally {
      setBusy(null);
    }
  };

  const section = (kind: NationalCertificateKind, group: Group) => {
    const Icon = kind === 'certificate' ? Award : CreditCard;
    const label = KIND_LABEL[kind];
    const { current, history } = group;
    const usable = current && current.status === 'valid' ? current : null;
    return (
      <div key={kind} className="border border-[#E5E0DB] p-4" data-testid={`panel-${kind}`}>
        <div className="flex items-start justify-between gap-3">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-[#1C1917]">
            <Icon className="h-4 w-4 text-[#78716C]" aria-hidden="true" />
            {label}
          </h3>
          {current && (
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_STYLE[current.status]}`}>{STATUS_LABEL[current.status]}</span>
          )}
        </div>

        {current ? (
          <dl className="mt-3 space-y-1.5 text-sm">
            <div className="flex justify-between gap-3"><dt className="text-[#78716C]">{kind === 'id_card' ? 'Serial' : 'Number'}</dt><dd className="font-mono text-[#1C1917]">{current.certificateNumber}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-[#78716C]">Issued</dt><dd className="text-[#1C1917]">{formatLongDate(current.issuedAt)}</dd></div>
            <div className="flex justify-between gap-3">
              <dt className="text-[#78716C]">Valid Until</dt>
              <dd className="text-right text-[#1C1917]">
                {formatLongDate(current.expiresAt)}
                {describeExpiry(current.expiresAt) && <span className="block text-xs text-[#78716C]">{describeExpiry(current.expiresAt)}</span>}
              </dd>
            </div>
            {current.status === 'revoked' && (
              <p className="pt-1 text-xs text-red-700">Revoked {formatLongDate(current.revokedAt)}{current.revokedReason ? `: ${current.revokedReason}` : ''}</p>
            )}
          </dl>
        ) : (
          <p className="mt-3 text-sm text-[#78716C]">None issued yet.</p>
        )}

        <div className="mt-4 flex flex-wrap gap-2">
          {canIssue && (
            <button
              type="button"
              disabled={Boolean(blocked) || busy !== null}
              onClick={() => issue(kind, Boolean(current))}
              className="inline-flex items-center gap-1.5 bg-[#1C1917] px-3 py-2 text-sm font-semibold text-white hover:bg-[#44403C] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy === `issue-${kind}` ? <Loader2 className="h-4 w-4 animate-spin" /> : current ? <RefreshCw className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
              {current ? 'Reissue' : 'Issue'}
            </button>
          )}
          {usable && (
            <button
              type="button"
              disabled={Boolean(blocked) || busy !== null}
              onClick={() => download(usable)}
              className="inline-flex items-center gap-1.5 border border-[#E5E0DB] bg-white px-3 py-2 text-sm font-semibold text-[#5A7D5A] hover:bg-[#F5F5F4] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy === `download-${kind}` ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              Download
            </button>
          )}
          {usable && kind === 'certificate' && canIssue && (
            <button
              type="button"
              disabled={Boolean(blocked) || !hasEmail || busy !== null}
              title={hasEmail ? undefined : 'This technician has no email on file'}
              onClick={() => send(usable)}
              className="inline-flex items-center gap-1.5 border border-[#E5E0DB] bg-white px-3 py-2 text-sm font-semibold text-[#5A7D5A] hover:bg-[#F5F5F4] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy === 'send' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
              Send
            </button>
          )}
          {current && current.status !== 'revoked' && canRevoke && (
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => { setRevokeError(''); setRevoking(current); }}
              className="inline-flex items-center gap-1.5 border border-red-300 bg-white px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
            >
              Revoke
            </button>
          )}
        </div>

        {history.length > 0 && (
          <details className="mt-4 text-sm">
            <summary className="cursor-pointer text-[#57534E]">History ({history.length})</summary>
            <ul className="mt-2 divide-y divide-[#E5E0DB]">
              {history.map((entry) => (
                <li key={entry.id} className="flex items-center justify-between gap-3 py-1.5">
                  <span className="font-mono text-xs text-[#44403C]">{entry.certificateNumber}</span>
                  <span className="text-xs text-[#78716C]">{formatLongDate(entry.issuedAt)} · {entry.revokedAt ? 'Revoked' : STATUS_LABEL[entry.status]}</span>
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
    );
  };

  return (
    <div className="bg-white border border-[#E5E0DB] shadow-sm p-6" id="certificates-and-id">
      {dialog}
      <h2 className="text-lg font-semibold text-[#1C1917] mb-1">Certificates &amp; ID</h2>
      <p className="mb-4 text-sm text-[#78716C]">Each document has its own number and QR code, and stops verifying when it is revoked or replaced.</p>
      {blocked && (
        <p id="certificate-blocked" role="note" className="mb-4 border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">{blocked}</p>
      )}
      {isLoading ? (
        <p className="text-sm text-[#78716C]">Loading…</p>
      ) : error ? (
        <p className="text-sm text-red-600">Could not load certificates. {error.message}</p>
      ) : data ? (
        <div className="space-y-4">
          {section('certificate', data.certificate)}
          {section('id_card', data.idCard)}
        </div>
      ) : null}
      {revoking && (
        <RevokeCertificateDialog
          certificateNumber={revoking.certificateNumber}
          holder={technicianName}
          noun={revoking.kind === 'id_card' ? 'ID Card' : 'Certificate'}
          busy={busy === 'revoke'}
          error={revokeError}
          onConfirm={revoke}
          onCancel={() => setRevoking(null)}
        />
      )}
    </div>
  );
}
