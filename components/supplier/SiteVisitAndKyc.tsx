'use client';

import { useState, type FormEvent } from 'react';
import { ClipboardList, FileText, Plus } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Field, Input, Select, Textarea } from '@/components/ui/Field';
import { DetailList, type DetailItem } from '@/components/ui/DetailList';
import { COMPACT_BUTTON, COMPACT_ICON, COMPACT_PRIMARY, BADGE_SIZE } from '@/components/ui/compact';
import { useAuth } from '@/lib/auth';
import { recordSupplierSiteVisit, useApplicationDocumentList, useSupplierSiteVisits } from '@/lib/api';
import { KYC_LABELS, isKycDocType } from '@/lib/supplier-kyc';
import { MAX_SITE_VISIT_FILES, OUTCOME_LABELS, SITE_VISIT_OUTCOMES, type SiteVisitOutcomeValue, type SiteVisitView } from '@/lib/site-visits';
import { formatMb, UPLOAD_ACCEPT, UPLOAD_HELP, validateUpload } from '@/lib/upload-limits';
import { formatDate } from '@/components/supplier/styles';

const OUTCOME_STYLE: Record<SiteVisitOutcomeValue, string> = {
  satisfactory: 'border-green-200 bg-green-50 text-green-800',
  'issues-found': 'border-amber-200 bg-amber-50 text-amber-800',
  failed: 'border-red-200 bg-red-50 text-red-800',
};

const fileLink = (file: { id: string; fileName: string; sizeBytes: number }) => (
  <a key={file.id} href={`/api/admin/application-documents/${file.id}`} className="flex items-center gap-2 text-sm text-[#1C1917] underline-offset-2 hover:underline">
    <FileText className="h-3.5 w-3.5 shrink-0 text-[#A8A29E]" aria-hidden="true" />
    <span className="truncate">{file.fileName}</span>
    <span className="shrink-0 font-mono text-xs text-[#78716C]">{formatMb(file.sizeBytes)} MB</span>
  </a>
);

/** The company documents the supplier uploaded when registering, one link each. */
export function KycDocumentList({ applicationId }: { applicationId: string }) {
  const { data, error } = useApplicationDocumentList('supplier_application', applicationId);
  if (error) return <p className="text-sm text-red-700">{error.message}</p>;
  if (!data) return <p className="text-sm text-[#78716C]">Loading…</p>;
  const kyc = data.filter((doc) => doc.docType && isKycDocType(doc.docType));
  if (kyc.length === 0) return <p className="text-sm text-[#78716C]">No company documents were uploaded.</p>;
  return (
    <dl className="space-y-3">
      {kyc.map((doc) => (
        <div key={doc.id}>
          <dt className="text-xs font-medium text-[#78716C]">{KYC_LABELS[doc.docType as keyof typeof KYC_LABELS]}</dt>
          <dd className="mt-1">{fileLink(doc)}</dd>
        </div>
      ))}
    </dl>
  );
}

export function siteVisitItems(visit: SiteVisitView): DetailItem[] {
  return [
    { label: 'Visit Date', value: formatDate(visit.visitDate, false), mono: true },
    { label: 'Officer', value: visit.officerName },
    { label: 'Outcome', value: <span className={`${BADGE_SIZE} ${OUTCOME_STYLE[visit.outcome]}`}>{OUTCOME_LABELS[visit.outcome]}</span> },
    { label: 'Recorded By', value: visit.recordedBy },
    { label: 'Notes', value: <span className="whitespace-pre-line">{visit.notes}</span> },
    ...(visit.files.length ? [{ label: 'Photos And Reports', value: <div className="space-y-1.5">{visit.files.map(fileLink)}</div> }] : []),
  ];
}

/** One-line state of the visit for lists and modals. */
export function siteVisitSummary(visits: SiteVisitView[] | undefined): string {
  if (!visits) return 'Loading…';
  const latest = visits[0];
  if (!latest) return 'Not recorded yet';
  return `${OUTCOME_LABELS[latest.outcome]} · ${formatDate(latest.visitDate, false)} · ${latest.officerName}`;
}

/** The latest site visit for a supplier. HEVACRAZ gets a button to record one (or another). */
export function SiteVisitBlock({ applicationId, canRecord }: { applicationId: string; canRecord: boolean }) {
  const { data: visits, error } = useSupplierSiteVisits(applicationId);
  const [recording, setRecording] = useState(false);
  const latest = visits?.[0];

  return (
    <section aria-labelledby="site-visit-heading">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 id="site-visit-heading" className="text-sm font-semibold text-[#1C1917]">Site Visit</h3>
        {canRecord && latest && (
          <button type="button" onClick={() => setRecording(true)} className={COMPACT_BUTTON}>
            <Plus className={COMPACT_ICON} aria-hidden="true" />
            Record Another
          </button>
        )}
      </div>
      {error ? (
        <p className="text-sm text-red-700">{error.message}</p>
      ) : !visits ? (
        <p className="text-sm text-[#78716C]">Loading…</p>
      ) : latest ? (
        <DetailList items={siteVisitItems(latest)} columns={2} />
      ) : (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <p className="font-semibold">No site visit recorded</p>
          <p className="mt-1">A site visit must be recorded before this supplier can be recommended to the National Ozone Unit.</p>
          {canRecord && (
            <button type="button" onClick={() => setRecording(true)} className={`${COMPACT_PRIMARY} mt-3`}>
              <ClipboardList className={COMPACT_ICON} aria-hidden="true" />
              Record Site Visit
            </button>
          )}
        </div>
      )}
      {recording && <RecordSiteVisitModal applicationId={applicationId} onClose={() => setRecording(false)} />}
    </section>
  );
}

const today = () => new Date().toISOString().slice(0, 10);

/** HEVACRAZ records a visit: date, officer, outcome, notes, and optional photos and reports. */
export function RecordSiteVisitModal({ applicationId, onClose }: { applicationId: string; onClose: () => void }) {
  const { user } = useAuth();
  const [visitDate, setVisitDate] = useState(today());
  const [officerName, setOfficerName] = useState(user?.name ?? '');
  const [outcome, setOutcome] = useState<SiteVisitOutcomeValue | ''>('');
  const [notes, setNotes] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const addFiles = (list: FileList | null) => {
    if (!list) return;
    const next = [...files];
    setFileError(null);
    for (const file of Array.from(list)) {
      const check = validateUpload({ name: file.name, type: file.type, size: file.size });
      if (!check.ok) { setFileError(check.error); continue; }
      if (next.length >= MAX_SITE_VISIT_FILES) { setFileError(`Attach at most ${MAX_SITE_VISIT_FILES} files.`); break; }
      next.push(file);
    }
    setFiles(next);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;
    if (!visitDate) return setError('Enter the date of the visit.');
    if (!officerName.trim()) return setError('Enter the name of the officer who visited.');
    if (!outcome) return setError('Choose the outcome of the visit.');
    if (!notes.trim()) return setError('Add notes on what you found at the site.');
    setSaving(true);
    setError(null);
    try {
      const form = new FormData();
      form.set('visitDate', visitDate);
      form.set('officerName', officerName.trim());
      form.set('outcome', outcome);
      form.set('notes', notes.trim());
      for (const file of files) form.append('files', file);
      await recordSupplierSiteVisit(applicationId, form);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the site visit.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      title="Record Site Visit"
      description="Record what you found at the supplier's premises."
      footer={
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className={COMPACT_BUTTON}>Cancel</button>
          <button type="submit" form="site-visit-form" disabled={saving} className={COMPACT_PRIMARY}>{saving ? 'Saving…' : 'Save Visit'}</button>
        </div>
      }
    >
      <form id="site-visit-form" onSubmit={submit} noValidate className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Visit Date" required>
            {(a11y) => <Input {...a11y} type="date" max={today()} value={visitDate} onChange={(e) => setVisitDate(e.target.value)} />}
          </Field>
          <Field label="Officer" required>
            {(a11y) => <Input {...a11y} value={officerName} onChange={(e) => setOfficerName(e.target.value)} />}
          </Field>
        </div>
        <Field label="Outcome" required>
          {(a11y) => (
            <Select {...a11y} value={outcome} onChange={(e) => setOutcome(e.target.value as SiteVisitOutcomeValue | '')}>
              <option value="">Choose…</option>
              {SITE_VISIT_OUTCOMES.map((value) => <option key={value} value={value}>{OUTCOME_LABELS[value]}</option>)}
            </Select>
          )}
        </Field>
        <Field label="Notes" required>
          {(a11y) => <Textarea {...a11y} rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Premises, storage, equipment, anything that did not match the application" />}
        </Field>
        <Field label="Photos And Reports" optional hint={UPLOAD_HELP} error={fileError}>
          {(a11y) => (
            <input
              {...a11y}
              type="file"
              multiple
              accept={UPLOAD_ACCEPT}
              onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }}
              className="block w-full text-xs text-[#44403C] file:mr-3 file:border file:border-[#E5E0DB] file:bg-white file:px-3 file:py-1.5 file:text-xs file:font-semibold"
            />
          )}
        </Field>
        {files.length > 0 && (
          <ul className="space-y-1">
            {files.map((file, i) => (
              <li key={`${file.name}-${i}`} className="flex items-center gap-2 text-xs text-[#44403C]">
                <span className="truncate font-mono">{file.name}</span>
                <span className="shrink-0 font-mono text-[#78716C]">{formatMb(file.size)} MB</span>
                <button type="button" onClick={() => setFiles(files.filter((_, j) => j !== i))} className="ml-auto shrink-0 text-[#78716C] hover:text-[#1C1917]">Remove</button>
              </li>
            ))}
          </ul>
        )}
        {error && <p role="alert" className="text-sm font-medium text-[#B91C1C]">{error}</p>}
      </form>
    </Modal>
  );
}
