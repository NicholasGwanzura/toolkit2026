'use client';

import { useRef, useState } from 'react';
import { FileText, Loader2, Trash2, UploadCloud } from 'lucide-react';
import { EmptyState } from '@/components/ui/EmptyState';
import { Meta } from '@/components/ui/DetailList';
import { checkDocumentFile, DOCUMENT_ACCEPT, MAX_DOCUMENT_BYTES } from '@/lib/application-documents';
import {
  removeCertificationDocument,
  uploadCertificationDocument,
  useMyCertificationDocuments,
} from '@/lib/api';

function formatSize(bytes: number) {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/**
 * Lets a signed-in technician attach the documents reviewers need for certification: national ID,
 * trade and training certificates. Uploads are stored against their registry record so trainers and
 * administrators can open them from the technician's profile.
 */
export function CertificationDocumentsPanel() {
  const { data, error, isLoading } = useMyCertificationDocuments();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);

  const documents = data?.documents ?? [];
  const limit = data?.limit ?? 6;
  const full = documents.length >= limit;
  const loadError = error instanceof Error ? error.message : error ? 'Could not load your documents.' : null;

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setMessage(null);
    setBusy(true);
    let added = 0;
    for (const file of Array.from(files)) {
      const problem = checkDocumentFile({ name: file.name, type: file.type, size: file.size });
      if (problem) {
        setMessage({ tone: 'error', text: `${file.name}: ${problem}` });
        continue;
      }
      try {
        await uploadCertificationDocument(file);
        added += 1;
      } catch (err) {
        setMessage({ tone: 'error', text: `${file.name}: ${err instanceof Error ? err.message : 'upload failed.'}` });
        break;
      }
      if (documents.length + added >= limit) break;
    }
    if (inputRef.current) inputRef.current.value = '';
    if (added > 0) {
      setMessage((current) => current ?? { tone: 'ok', text: `${added} document${added === 1 ? '' : 's'} uploaded.` });
    }
    setBusy(false);
  }

  async function handleRemove(id: string) {
    setBusy(true);
    setMessage(null);
    try {
      await removeCertificationDocument(id);
    } catch {
      setMessage({ tone: 'error', text: 'Could not remove that document.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-[#1C1917]">Documents</h2>
          <p className="mt-0.5 text-sm text-[#57534E]">
            {data?.hint ?? 'Upload a copy of your national ID and any trade or training certificates.'} PDF, JPG or PNG,
            up to {MAX_DOCUMENT_BYTES / 1024 / 1024} MB each, {limit} files at most. Only you, your trainer and HEVACRAZ
            administrators can open them.
          </p>
        </div>
        <label
          className={`inline-flex h-8 shrink-0 items-center justify-center gap-1.5 border border-[#E5E0DB] bg-white px-3 text-sm font-semibold text-[#44403C] transition-colors ${
            full || busy ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:border-[#1C1917] hover:bg-[#FAFAF9]'
          }`}
          title={full ? 'You have uploaded the maximum number of files' : undefined}
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <UploadCloud className="h-4 w-4" />}
          {busy ? 'Uploading…' : 'Upload'}
          <input
            ref={inputRef}
            type="file"
            accept={DOCUMENT_ACCEPT}
            multiple
            disabled={full || busy}
            onChange={(e) => void handleFiles(e.target.files)}
            className="sr-only"
          />
        </label>
      </div>

      {isLoading ? (
        <p className="text-sm text-[#78716C]">Loading…</p>
      ) : loadError ? (
        <p className="border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{loadError}</p>
      ) : documents.length === 0 ? (
        <div className="border border-[#E5E0DB] bg-white">
          <EmptyState icon={FileText} title="No documents uploaded" description="Add your national ID and any trade or training certificates." />
        </div>
      ) : (
        <ul className="divide-y divide-[#E5E0DB] border border-[#E5E0DB] bg-white">
          {documents.map((doc) => (
            <li key={doc.id} className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-[#1C1917]">{doc.fileName}</p>
                <Meta>{formatSize(doc.sizeBytes)}</Meta>
              </div>
              <button
                type="button"
                onClick={() => void handleRemove(doc.id)}
                disabled={busy}
                className="shrink-0 p-1 text-[#78716C] transition hover:text-red-600 disabled:opacity-50"
                aria-label={`Remove ${doc.fileName}`}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {message && (
        <p
          role={message.tone === 'error' ? 'alert' : 'status'}
          className={`mt-3 text-sm ${message.tone === 'error' ? 'text-red-600' : 'text-[#2F4A2F]'}`}
        >
          {message.text}
        </p>
      )}
    </section>
  );
}
