'use client';

import { ApplicationSubmittedNotice } from '@/components/marketing/ApplicationSubmittedNotice';
import { useState, type FormEvent, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { ArrowRight, Loader2, ShieldCheck } from 'lucide-react';
import { ZIMBABWE_PROVINCES } from '@/constants/registry';
import type { SupplierRegistration, SupplierSurveyData } from '@/types/index';
import { completeInvitedSupplierApplication, createSupplierApplication } from '@/lib/api';
import { RefrigerantsSuppliedPicker } from '@/components/supplier/RefrigerantsSuppliedPicker';
import { SupplierSurveyFields } from '@/components/supplier/SupplierSurveyFields';
import { ConsentCheckbox, FieldError, FormField, FormProblems, RequiredNote, useFieldErrors } from '@/components/marketing/FormField';
import { confirmPasswordError, emailError, missingAnswersError, passwordError, required } from '@/lib/form-validation';
import { controlClass } from '@/components/ui/field-styles';
import { KycUploadFields, type KycErrorState, type KycFileState } from '@/components/supplier/KycUploadFields';
import { missingKycMessage } from '@/lib/supplier-kyc';

const ACCENT = '#B45309';
const ACCENT_TINT = 'rgba(180,83,9,0.10)';
const BORDER = '#E5E0DB';

const SURVEY_QUESTIONS: Record<string, string> = {
  employeeCountBand: 'Business size',
  yearsInOperation: 'Years in operation',
  recoveryEquipmentAccess: 'Access to recovery equipment',
  loadSheddingFrequency: 'Load shedding',
  preferredLanguage: 'Preferred language',
  biggestDistributionChallenge: 'Biggest supply challenge',
  storageComplianceConfidence: 'Storage compliance confidence',
  lowGwpRegulationConfidence: 'Low-GWP regulation confidence',
};

const SUPPLIER_TYPES: Array<SupplierRegistration['supplierType']> = [
  'importer',
  'wholesaler',
  'distributor',
  'manufacturer',
  'service-partner',
];

type SupplierFormState = {
  companyName: string;
  tradingName: string;
  supplierType: SupplierRegistration['supplierType'];
  contactName: string;
  email: string;
  password: string;
  confirmPassword: string;
  phone: string;
  province: string;
  city: string;
  address: string;
  refrigerantsSupplied: string[];
  taxNumber: string;
  website: string;
  notes: string;
  surveyData: SupplierSurveyData;
  agree: boolean;
};

const INITIAL: SupplierFormState = {
  companyName: '',
  tradingName: '',
  supplierType: 'distributor',
  contactName: '',
  email: '',
  password: '',
  confirmPassword: '',
  phone: '',
  province: 'Harare',
  city: '',
  address: '',
  refrigerantsSupplied: [],
  taxNumber: '',
  website: '',
  notes: '',
  surveyData: {},
  agree: false,
};

export default function SupplierRegistrationForm({ inviteOnly = false, invitedEmail }: { inviteOnly?: boolean; invitedEmail?: string }) {
  const [form, setForm] = useState<SupplierFormState>(() => ({ ...INITIAL, email: invitedEmail ?? '' }));
  const [submitted, setSubmitted] = useState<SupplierRegistration | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [kycFiles, setKycFiles] = useState<KycFileState>({});
  const [kycErrors, setKycErrors] = useState<KycErrorState>({});

  const update = <K extends keyof SupplierFormState>(key: K, value: SupplierFormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const toggleRefrigerant = (code: string) =>
    setForm((f) => ({
      ...f,
      refrigerantsSupplied: f.refrigerantsSupplied.includes(code)
        ? f.refrigerantsSupplied.filter((c) => c !== code)
        : [...f.refrigerantsSupplied, code],
    }));

  const fields = useFieldErrors({
    'supplier-companyName': required(form.companyName, 'Enter the company name.'),
    'supplier-contactName': required(form.contactName, 'Enter a contact name.'),
    'supplier-email': emailError(form.email),
    'supplier-phone': required(form.phone, 'Enter a phone number.'),
    'supplier-password': inviteOnly ? undefined : passwordError(form.password),
    'supplier-confirmPassword': inviteOnly ? undefined : confirmPasswordError(form.password, form.confirmPassword),
    'supplier-city': required(form.city, 'Enter the city or town.'),
    'supplier-address': required(form.address, 'Enter the physical address.'),
    'supplier-refrigerants': form.refrigerantsSupplied.length ? undefined : 'Tick or add at least one refrigerant you supply.',
    'supplier-kyc': Object.keys(kycErrors).length ? 'Fix the highlighted document errors.' : missingKycMessage(form.supplierType, Object.keys(kycFiles)) ?? undefined,
    'supplier-survey': missingAnswersError(form.surveyData, SURVEY_QUESTIONS),
    'supplier-agree': form.agree ? undefined : 'Tick this box to submit your application.',
  });
  const field = (id: string) => ({ id, required: true, error: fields.errorFor(id) });

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting || !fields.check()) return;

    setSubmitting(true);
    setError(null);
    try {
      const application = {
        companyName: form.companyName.trim(),
        tradingName: form.tradingName.trim() || undefined,
        supplierType: form.supplierType,
        contactName: form.contactName.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
        province: form.province,
        city: form.city.trim(),
        address: form.address.trim(),
        refrigerantsSupplied: form.refrigerantsSupplied,
        taxNumber: form.taxNumber.trim() || undefined,
        website: form.website.trim() || undefined,
        notes: form.notes.trim() || undefined,
        surveyData: form.surveyData,
      };
      const record = inviteOnly
        ? await completeInvitedSupplierApplication(application, kycFiles)
        : await createSupplierApplication({ ...application, password: form.password }, kycFiles);
      setSubmitted(record);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Submission failed. Please try again.';
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="rounded-xl bg-white border p-6 sm:p-8" style={{ borderColor: BORDER }}>
        <ApplicationSubmittedNotice
          name={submitted.contactName}
          email={submitted.email}
          reference={submitted.id}
          role="supplier"
          accent={ACCENT}
          accentTint={ACCENT_TINT}
        />
      </div>
    );
  }

  return (
    <div className="rounded-xl bg-white border p-6 sm:p-8" style={{ borderColor: BORDER }}>
      <form onSubmit={handleSubmit} onBlur={fields.onBlur} noValidate className="space-y-6">
        <RequiredNote />
        <fieldset className="space-y-5">
          <legend className="text-xs font-semibold text-[#78716C] mb-3">
            Company Details
          </legend>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <FormField {...field('supplier-companyName')} label="Company Name">
              <Input
                autoComplete="organization"
                value={form.companyName}
                onChange={(v) => update('companyName', v)}
                required
                placeholder="Zimbabwe Refrigeration Supplies"
              />
            </FormField>
            <FormField id="supplier-tradingName" label="Trading Name">
              <Input
                value={form.tradingName}
                onChange={(v) => update('tradingName', v)}
                placeholder="Optional"
              />
            </FormField>
            <FormField id="supplier-type" label="Supplier Type" required>
              <Select
                value={form.supplierType}
                onChange={(v) => update('supplierType', v as SupplierRegistration['supplierType'])}
                required
              >
                {SUPPLIER_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type.replace('-', ' ')}
                  </option>
                ))}
              </Select>
            </FormField>
          </div>
          <p className="text-xs text-[#78716C]">
            Your HEVACRAZ supplier registration number is issued automatically once your application is
            submitted — you don&apos;t need to supply one.
          </p>
        </fieldset>

        <fieldset className="space-y-5 pt-5 border-t" style={{ borderColor: BORDER }}>
          <legend className="text-xs font-semibold text-[#78716C] mb-3">
            Contact
          </legend>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <FormField {...field('supplier-contactName')} label="Contact Name">
              <Input
                autoComplete="name"
                value={form.contactName}
                onChange={(v) => update('contactName', v)}
                required
                placeholder="Primary contact"
              />
            </FormField>
            <FormField {...field('supplier-email')} label="Email">
              <Input
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={(v) => update('email', v)}
                required
                placeholder="supplier@example.co.zw"
                readOnly={inviteOnly}
              />
            </FormField>
            <FormField {...field('supplier-phone')} label="Phone">
              <Input
                type="tel"
                autoComplete="tel"
                value={form.phone}
                onChange={(v) => update('phone', v)}
                required
                placeholder="+263 77 000 0000"
              />
            </FormField>
            {!inviteOnly && <FormField {...field('supplier-password')} label="Password">
              <Input
                type="password"
                autoComplete="new-password"
                value={form.password}
                onChange={(v) => update('password', v)}
                required
              />
            </FormField>}
            {!inviteOnly && <FormField {...field('supplier-confirmPassword')} label="Confirm Password">
              <Input
                type="password"
                autoComplete="new-password"
                value={form.confirmPassword}
                onChange={(v) => update('confirmPassword', v)}
                required
              />
            </FormField>}
            <FormField id="supplier-province" label="Province" required>
              <Select
                value={form.province}
                onChange={(v) => update('province', v)}
                required
              >
                {ZIMBABWE_PROVINCES.map((province) => (
                  <option key={province.id} value={province.name}>
                    {province.name}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField {...field('supplier-city')} label="City / Town">
              <Input
                autoComplete="address-level2"
                value={form.city}
                onChange={(v) => update('city', v)}
                required
                placeholder="Harare, Bulawayo, Mutare..."
              />
            </FormField>
          </div>
          <FormField {...field('supplier-address')} label="Physical Address">
            <Textarea
              autoComplete="street-address"
                value={form.address}
              onChange={(v) => update('address', v)}
              required
              rows={3}
              placeholder="Warehouse or office address"
            />
          </FormField>
        </fieldset>

        <fieldset className="space-y-3 pt-5 border-t" style={{ borderColor: BORDER }}>
          <div className="flex items-baseline justify-between gap-2">
            <legend className="text-xs font-semibold text-[#78716C]">
              Refrigerants Supplied
            </legend>
            <span className="text-[11px] font-medium" style={{ color: ACCENT }}>
              Choose at least one
            </span>
          </div>
          <div id="supplier-refrigerants" tabIndex={-1}>
            <RefrigerantsSuppliedPicker
              value={form.refrigerantsSupplied}
              onToggle={toggleRefrigerant}
              invalid={Boolean(fields.errorFor('supplier-refrigerants'))}
            />
          </div>
          <FieldError id="supplier-refrigerants-error" message={fields.errorFor('supplier-refrigerants')} />
        </fieldset>

        <div id="supplier-survey" tabIndex={-1} className="pt-5 border-t" style={{ borderColor: BORDER }}>
          <SupplierSurveyFields
            value={form.surveyData}
            onChange={(surveyData) => update('surveyData', surveyData)}
            required
          />
          <FieldError id="supplier-survey-error" message={fields.errorFor('supplier-survey')} />
        </div>

        <fieldset className="space-y-5 pt-5 border-t" style={{ borderColor: BORDER }}>
          <legend className="text-xs font-semibold text-[#78716C] mb-3">
            Optional
          </legend>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <FormField id="supplier-taxNumber" label="TIN Number">
              <Input
                value={form.taxNumber}
                onChange={(v) => update('taxNumber', v)}
                placeholder="ZIMRA TIN"
              />
            </FormField>
          </div>
          <FormField id="supplier-notes" label="Website / Notes">
            <Textarea
              value={form.notes}
              onChange={(v) => update('notes', v)}
              rows={3}
              placeholder="Website, business notes, branch locations"
            />
          </FormField>
        </fieldset>

        <div id="supplier-kyc" tabIndex={-1}>
          <KycUploadFields
            supplierType={form.supplierType}
            files={kycFiles}
            errors={kycErrors}
            onChange={(files, errors) => { setKycFiles(files); setKycErrors(errors); }}
          />
          <FieldError id="supplier-kyc-error" message={fields.errorFor('supplier-kyc')} />
        </div>

        <div className="pt-5 border-t" style={{ borderColor: BORDER }}>
          <ConsentCheckbox id="supplier-agree" checked={form.agree} onChange={(agree) => update('agree', agree)} error={fields.errorFor('supplier-agree')}>
            I confirm the information above is accurate. I consent to HEVACRAZ verifying my
            business credentials with the registrar and listing my approved supplier profile in
            the supplier directory.
          </ConsentCheckbox>
        </div>

        <FormProblems count={fields.invalidCount} error={error} />

        <div className="pt-4 flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <button
            type="submit"
            disabled={submitting}
            className="group inline-flex items-center justify-center gap-2 font-semibold py-3.5 px-8 text-white text-sm transition-all duration-200 hover:brightness-110 shadow-sm  focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:brightness-100 rounded-lg"
            style={{ backgroundColor: ACCENT }}
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Submitting...
              </>
            ) : (
              <>
                Submit application
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
              </>
            )}
          </button>
          <p className="inline-flex items-center gap-1.5 text-xs text-[#78716C]">
            <ShieldCheck className="h-4 w-4" style={{ color: ACCENT }} />
            HEVACRAZ verifies all submissions before publication.
          </p>
        </div>
      </form>
    </div>
  );
}

function Input({
  value,
  onChange,
  type = 'text',
  ...rest
}: Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'> & {
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <input
      {...rest}
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={controlClass('input')}
    />
  );
}

function Select({
  value,
  onChange,
  children,
  ...rest
}: Omit<SelectHTMLAttributes<HTMLSelectElement>, 'value' | 'onChange'> & {
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <select
      {...rest}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={controlClass('select')}
    >
      {children}
    </select>
  );
}

function Textarea({
  value,
  onChange,
  rows = 3,
  ...rest
}: Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'value' | 'onChange'> & {
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <textarea
      {...rest}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      rows={rows}
      className={controlClass('textarea')}
    />
  );
}
