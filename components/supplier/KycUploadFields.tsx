'use client';

import { useId } from 'react';
import { CheckCircle2, FileText, X } from 'lucide-react';
import { KYC_DOC_TYPES, KYC_HINTS, KYC_LABELS, requiredKycTypes, type KycDocType } from '@/lib/supplier-kyc';
import { formatMb, UPLOAD_ACCEPT, UPLOAD_HELP, validateUpload } from '@/lib/upload-limits';

export type KycFileState = Partial<Record<KycDocType, File>>;
export type KycErrorState = Partial<Record<KycDocType, string>>;

/**
 * One file input per company document. A file is checked the moment it is chosen: a wrong type or an
 * over-size file shows its error at once and is not kept.
 */
export function KycUploadFields({
  supplierType,
  files,
  errors,
  onChange,
}: {
  supplierType: string;
  files: KycFileState;
  errors: KycErrorState;
  onChange: (files: KycFileState, errors: KycErrorState) => void;
}) {
  const baseId = useId();
  const required = requiredKycTypes(supplierType);

  const choose = (type: KycDocType, file: File | undefined) => {
    if (!file) {
      const { [type]: _removed, ...rest } = files;
      const { [type]: _e, ...restErrors } = errors;
      onChange(rest, restErrors);
      return;
    }
    const check = validateUpload({ name: file.name, type: file.type, size: file.size });
    const { [type]: _old, ...rest } = files;
    if (!check.ok) onChange(rest, { ...errors, [type]: check.error });
    else {
      const { [type]: _e, ...restErrors } = errors;
      onChange({ ...rest, [type]: file }, restErrors);
    }
  };

  return (
    <fieldset className="space-y-4 pt-5 border-t border-[#E5E0DB]">
      <legend className="text-xs font-semibold text-[#78716C] mb-1">Company documents (KYC)</legend>
      <p className="text-xs text-[#78716C]">{UPLOAD_HELP}</p>
      <div className="space-y-4">
        {KYC_DOC_TYPES.map((type) => {
          const id = `${baseId}-${type}`;
          const file = files[type];
          const error = errors[type];
          const isRequired = required.includes(type);
          return (
            <div key={type} id={`supplier-kyc-${type}`} tabIndex={-1}>
              <label htmlFor={id} className="block text-sm font-medium text-[#1C1917]">
                {KYC_LABELS[type]}
                {isRequired ? <span className="text-[#B45309]"> *</span> : <span className="font-normal text-[#78716C]"> (optional)</span>}
              </label>
              <p className="mt-0.5 text-xs text-[#78716C]">{KYC_HINTS[type]}</p>
              <input
                id={id}
                type="file"
                accept={UPLOAD_ACCEPT}
                aria-invalid={error ? true : undefined}
                aria-describedby={`${id}-status`}
                onChange={(event) => {
                  choose(type, event.target.files?.[0]);
                  if (event.target.files?.[0] && !validateUpload(event.target.files[0]).ok) event.target.value = '';
                }}
                className="mt-2 block w-full text-xs text-[#44403C] file:mr-3 file:border file:border-[#E5E0DB] file:bg-white file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[#44403C] hover:file:bg-[#F7F4EF]"
              />
              <p id={`${id}-status`} className="mt-1.5 min-h-4 text-xs" role={error ? 'alert' : undefined}>
                {error ? (
                  <span className="text-red-700">{error}</span>
                ) : file ? (
                  <span className="inline-flex items-center gap-1.5 text-[#166534]">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="font-mono text-[12px]">{file.name} · {formatMb(file.size)} MB</span>
                    <button type="button" onClick={() => choose(type, undefined)} className="inline-flex items-center text-[#78716C] hover:text-[#1C1917]" aria-label={`Remove ${file.name}`}>
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </span>
                ) : (
                  <span className="text-[#78716C]">No file chosen.</span>
                )}
              </p>
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}
