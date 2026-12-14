'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight, Clock, Info, Mail, RotateCw, XCircle } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { resendLoggedEmail, useEmailLog } from '@/lib/api';
import { EMAIL_STATUSES, isProblem, relatedLink, STATUS_LABEL, typeLabel, type EmailStatus } from '@/lib/email-status';
import type { EmailLogEntry } from '@/types/index';
import { controlClass } from '@/components/ui/field-styles';
import { SearchInput } from '@/components/ui/Field';

function formatDate(iso: string) {
  return new Intl.DateTimeFormat('en-ZW', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));
}

const STATUS_STYLE: Record<EmailStatus, string> = {
  sent: 'border-[#E5E0DB] bg-[#F5F5F4] text-[#44403C]',
  delayed: 'border-amber-200 bg-amber-50 text-amber-800',
  delivered: 'border-[#5A7D5A]/30 bg-[#EEF3EE] text-[#2F4A2F]',
  failed: 'border-red-200 bg-red-50 text-red-800',
  bounced: 'border-red-200 bg-red-50 text-red-800',
  complained: 'border-red-200 bg-red-50 text-red-800',
};

function StatusBadge({ status }: { status: EmailStatus }) {
  const Icon = status === 'delivered' ? CheckCircle2 : isProblem(status) ? XCircle : status === 'delayed' ? Clock : Mail;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${STATUS_STYLE[status]}`}>
      <Icon className="h-3 w-3" /> {STATUS_LABEL[status]}
    </span>
  );
}

function SummaryCard({ label, value, note, tone }: { label: string; value: number; note: string; tone: 'neutral' | 'good' | 'bad' }) {
  const color = tone === 'good' ? 'text-[#2F4A2F]' : tone === 'bad' && value > 0 ? 'text-red-700' : 'text-[#1C1917]';
  return (
    <div className="rounded-lg border border-[#E5E0DB] bg-white p-4 shadow-sm">
      <p className="text-xs font-semibold text-[#78716C]">{label}</p>
      <p className={`mt-1 text-3xl font-bold ${color}`}>{value.toLocaleString()}</p>
      <p className="mt-1 text-xs text-[#78716C]">{note}</p>
    </div>
  );
}

export default function EmailLogAdminPage() {
  const { user, isLoading: authLoading } = useAuth();
  const [status, setStatus] = useState('');
  const [type, setType] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [resending, setResending] = useState<string | null>(null);
  const [resendNote, setResendNote] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);

  // Wait for a pause in typing before searching.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 400);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const { data, error, isLoading } = useEmailLog({ status, type, q: search, from, to, page });

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="h-8 w-8 border-2 border-[#D6D3D1] border-t-[#1C1917] rounded-full animate-spin" />
      </div>
    );
  }

  if (!user || user.role !== 'org_admin') {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        Access restricted. This page is for HEVACRAZ admins only.
      </div>
    );
  }

  const summary = data?.summary;
  const problems = summary ? summary.failed + summary.bounced + summary.complained : 0;
  const total = data?.total ?? 0;
  const pageSize = data?.pageSize ?? 50;
  const lastPage = Math.max(1, Math.ceil(total / pageSize));
  const firstShown = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const lastShown = Math.min(page * pageSize, total);
  const filtering = Boolean(status || type || search || from || to);
  const trackingMissing = summary ? summary.delivered === 0 && summary.sent > 0 : false;

  function reset() {
    setStatus(''); setType(''); setFrom(''); setTo(''); setSearchInput(''); setSearch(''); setPage(1);
  }
  function change<T>(setter: (value: T) => void) {
    return (value: T) => { setter(value); setPage(1); };
  }

  async function handleResend(entry: EmailLogEntry) {
    setResending(entry.id);
    setResendNote(null);
    try {
      await resendLoggedEmail(entry.id);
      setResendNote({ tone: 'ok', text: `Sent again to ${entry.recipientEmail}.` });
    } catch (err) {
      setResendNote({ tone: 'error', text: err instanceof Error ? err.message : 'Could not send it again.' });
    } finally {
      setResending(null);
    }
  }

  const inputClass = controlClass('input', { size: 'sm', className: 'lg:!w-auto' });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="mt-2 text-2xl font-bold text-[#1C1917]">Email Activity</h1>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-[#57534E]">
          Every email the registry sends, with what happened to it. The page refreshes itself every 30 seconds.
        </p>
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          Could not load the email activity. Refresh the page to try again.
        </div>
      )}

      {summary && (
        <section aria-label={`Last ${summary.days} days`} className="space-y-3">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <SummaryCard label="Emails Sent" value={summary.sent + summary.delivered + summary.delayed + problems} note={`Last ${summary.days} days`} tone="neutral" />
            <SummaryCard label="Delivered" value={summary.delivered} note="Confirmed by the receiving mail server" tone="good" />
            <SummaryCard label="Accepted" value={summary.sent + summary.delayed} note="Taken by the mail service, delivery not confirmed yet" tone="neutral" />
            <SummaryCard label="Needs Attention" value={problems} note={`${summary.failed} failed, ${summary.bounced} bounced, ${summary.complained} spam`} tone="bad" />
          </div>
          {problems > 0 && (
            <button type="button" onClick={() => { setStatus('problems'); setPage(1); }} className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-800 hover:bg-red-100">
              <AlertTriangle className="h-4 w-4" /> Show Only the {problems} That Need Attention
            </button>
          )}
          {trackingMissing && (
            <p className="flex items-start gap-2 rounded-lg border border-[#E5E0DB] bg-[#F5F5F4] p-3 text-xs leading-5 text-[#44403C]">
              <Info className="mt-0.5 h-4 w-4 shrink-0" />
              Delivery tracking is not connected yet, so every email stays at &quot;Accepted&quot;, which only means the mail service took it. To see delivered, bounced and spam reports, add a webhook in the Resend dashboard pointing to <code className="rounded bg-white px-1">/api/webhooks/resend</code> and save its signing secret as <code className="rounded bg-white px-1">RESEND_WEBHOOK_SECRET</code>.
            </p>
          )}
        </section>
      )}

      <div className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-center">
        <SearchInput
          value={searchInput}
          onChange={setSearchInput}
          placeholder="Search recipient, subject or name"
          label="Search emails"
          size="sm"
          wrapperClassName="min-w-[220px] flex-1 lg:max-w-xs"
        />
        <select value={status} onChange={(e) => change(setStatus)(e.target.value)} aria-label="Filter by status" className={inputClass}>
          <option value="">All statuses</option>
          <option value="problems">Needs attention</option>
          {EMAIL_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
        </select>
        <select value={type} onChange={(e) => change(setType)(e.target.value)} aria-label="Filter by email type" className={inputClass}>
          <option value="">All email types</option>
          {(data?.types ?? []).map((t) => <option key={t} value={t}>{typeLabel(t)}</option>)}
        </select>
        <label className="flex items-center gap-2 text-xs text-[#78716C]">
          From <input type="date" value={from} onChange={(e) => change(setFrom)(e.target.value)} className={inputClass} />
        </label>
        <label className="flex items-center gap-2 text-xs text-[#78716C]">
          To <input type="date" value={to} onChange={(e) => change(setTo)(e.target.value)} className={inputClass} />
        </label>
        {filtering && (
          <button type="button" onClick={reset} className="text-sm font-semibold text-[#B45309] hover:underline">Clear Filters</button>
        )}
      </div>

      {resendNote && (
        <p role={resendNote.tone === 'error' ? 'alert' : 'status'} className={`text-sm ${resendNote.tone === 'error' ? 'text-red-700' : 'text-[#2F4A2F]'}`}>{resendNote.text}</p>
      )}

      <div className="rounded-lg border border-[#E5E0DB] bg-white shadow-sm">
        {isLoading && !data ? (
          <p className="p-8 text-center text-sm text-[#78716C]">Loading…</p>
        ) : !data || data.items.length === 0 ? (
          <div className="p-10 text-center">
            <Mail className="mx-auto mb-2 h-8 w-8 text-[#E7E5E4]" />
            <p className="text-sm text-[#78716C]">{filtering ? 'No emails match these filters.' : 'No emails have been sent yet.'}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#E5E0DB] bg-[#FAFAF9] text-left text-xs font-semibold text-[#78716C]">
                  <th className="px-5 py-3">Email</th>
                  <th className="px-5 py-3">Recipient</th>
                  <th className="px-5 py-3">About</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Sent</th>
                  <th className="sticky right-0 bg-[#FAFAF9] px-3 py-3"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E0DB]">
                {data.items.map((e) => {
                  const link = relatedLink(e.relatedEntityType);
                  const aboutText = e.relatedLabel ?? (e.relatedEntityType ? e.relatedEntityType.replace(/_/g, ' ') : '—');
                  return (
                    <tr key={e.id} className="align-top hover:bg-[#FAFAF9]">
                      <td className="px-5 py-3">
                        <p className="font-medium text-[#1C1917]">{typeLabel(e.emailType)}</p>
                        {e.subject && <p className="mt-0.5 max-w-xs truncate text-xs text-[#78716C]" title={e.subject}>{e.subject}</p>}
                      </td>
                      <td className="max-w-[14rem] break-all px-5 py-3 text-[#57534E]">{e.recipientEmail}</td>
                      <td className="px-5 py-3 text-xs text-[#78716C]">
                        {link ? <Link href={link} className="font-semibold text-[#B45309] hover:underline">{aboutText}</Link> : aboutText}
                      </td>
                      <td className="px-5 py-3">
                        <StatusBadge status={e.status as EmailStatus} />
                        {e.errorMessage && isProblem(e.status) && (
                          <details className="mt-1 w-48 text-xs leading-5 text-red-700">
                            <summary className="cursor-pointer truncate">{e.errorMessage}</summary>
                            <p className="mt-1 whitespace-normal break-words">{e.errorMessage}</p>
                          </details>
                        )}
                      </td>
                      <td className="px-5 py-3 whitespace-nowrap text-[#78716C]">{formatDate(e.sentAt)}</td>
                      <td className="sticky right-0 whitespace-nowrap bg-white px-3 py-3 text-right">
                        {e.canResend && (
                          <button
                            type="button"
                            onClick={() => void handleResend(e)}
                            disabled={resending === e.id}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#E5E0DB] px-2.5 py-1.5 text-xs font-semibold text-[#44403C] hover:bg-[#FAFAF9] disabled:opacity-50"
                          >
                            <RotateCw className={`h-3.5 w-3.5 ${resending === e.id ? 'animate-spin' : ''}`} /> Send Again
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {data && total > 0 && (
          <div className="flex flex-col items-center justify-between gap-3 border-t border-[#E5E0DB] px-5 py-3 text-sm text-[#57534E] sm:flex-row">
            <span>Showing {firstShown}–{lastShown} of {total.toLocaleString()}</span>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1} className="inline-flex items-center gap-1 rounded-lg border border-[#E5E0DB] px-3 py-1.5 font-semibold disabled:opacity-40">
                <ChevronLeft className="h-4 w-4" /> Previous
              </button>
              <span className="text-xs text-[#78716C]">Page {page} of {lastPage}</span>
              <button type="button" onClick={() => setPage((p) => Math.min(lastPage, p + 1))} disabled={page >= lastPage} className="inline-flex items-center gap-1 rounded-lg border border-[#E5E0DB] px-3 py-1.5 font-semibold disabled:opacity-40">
                Next <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
