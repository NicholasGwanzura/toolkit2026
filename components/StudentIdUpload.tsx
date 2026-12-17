'use client';

import { useId } from 'react';
import { CheckCircle2, FileText } from 'lucide-react';
import { formatMb, UPLOAD_ACCEPT, UPLOAD_HELP, validateUpload } from '@/lib/upload-limits';
import { STUDENT_ID_HELP, STUDENT_ID_LABEL } from '@/lib/student-id';

/** One file input for the student ID. The file is checked as soon as it is chosen; a bad file is not kept. */
export function StudentIdUpload({
  file,
  error,
  onChange,
  required = true,
  externalError,
}: {
  file: File | null;
  error?: string;
  onChange: (file: File | null, error?: string) => void;
  required?: boolean;
  /** An error from the form-level check (for example "Upload your student ID"). */
  externalError?: string;
}) {
  const id = useId();
  const shown = error ?? externalError;
  return (
    <div id="studentIdDocument" tabIndex={-1}>
      <label htmlFor={id} className="block text-sm font-medium text-[#1C1917]">
        {STUDENT_ID_LABEL}
        {required ? <span className="text-[#B45309]"> *</span> : <span className="font-normal text-[#78716C]"> (optional)</span>}
      </label>
      <p className="mt-0.5 text-xs text-[#78716C]">{STUDENT_ID_HELP} {UPLOAD_HELP}</p>
      <input
        id={id}
        type="file"
        accept={UPLOAD_ACCEPT}
        aria-invalid={shown ? true : undefined}
        aria-describedby={`${id}-status`}
        onChange={(event) => {
          const chosen = event.target.files?.[0];
          if (!chosen) return onChange(null);
          const check = validateUpload({ name: chosen.name, type: chosen.type, size: chosen.size });
          if (!check.ok) {
            event.target.value = '';
            return onChange(null, check.error);
          }
          onChange(chosen);
        }}
        className="mt-2 block w-full text-xs text-[#44403C] file:mr-3 file:border file:border-[#E5E0DB] file:bg-white file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[#44403C] hover:file:bg-[#FAFAF9]"
      />
      <p id={`${id}-status`} className="mt-1.5 min-h-4 text-xs" role={shown ? 'alert' : undefined}>
        {shown ? (
          <span className="text-red-700">{shown}</span>
        ) : file ? (
          <span className="inline-flex items-center gap-1.5 text-[#166534]">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="font-mono">{file.name}</span> ({formatMb(file.size)} MB)
          </span>
        ) : null}
      </p>
    </div>
  );
}
