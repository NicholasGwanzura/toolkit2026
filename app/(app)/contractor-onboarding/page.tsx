'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { useToast } from '@/components/ui/Toast';
import { submitContractorOnboarding } from '@/lib/api';
import { contractorFormErrors, type ContractorForm } from '@/lib/contractor-onboarding';

const TRADE_SPECIALIZATIONS = [
  'Installation',
  'Ductwork Fabrication',
  'Electrical',
  'Piping / Brazing',
  'Insulation',
  'General Contracting',
  'Other',
];

const YEARS_OPTIONS = ['Under 1 year', '1-3 years', '4-10 years', '11-20 years', '20+ years'];
const TEAM_SIZE_OPTIONS = ['Just me', '2-5', '6-20', '21-50', '50+'];
const CERTIFICATION_OPTIONS = ['Yes', 'No', 'In progress'];

const SERVICE_OPTIONS = [
  'New Installation',
  'Retrofit',
  'Maintenance & Servicing',
  'Emergency Repairs',
  'Refrigerant Recovery',
  'Ductwork',
  'Electrical',
  'Consulting',
];

function Field({ name, label, error, children }: { name: keyof ContractorForm; label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={`contractor-${name}`} className="mb-1 block text-sm font-medium text-gray-700">{label}</label>
      {children}
      {error && <p id={`contractor-${name}-error`} className="mt-1 text-sm text-red-700">{error}</p>}
    </div>
  );
}

export default function ContractorOnboardingPage() {
  const router = useRouter();
  const { user, isLoading } = useAuth();
  const { success, error } = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    companyName: '',
    // null until edited, so the signed-in name can fill it in.
    contactName: null as string | null,
    phone: '',
    tradeSpecialization: '',
    yearsInOperation: '',
    teamSize: '',
    hasSafetyCertification: '',
    biggestChallenge: '',
  });
  const [servicesOffered, setServicesOffered] = useState<string[]>([]);
  const [errors, setErrors] = useState<ReturnType<typeof contractorFormErrors>>({});
  const contactName = form.contactName ?? user?.name ?? '';

  const set = (key: keyof typeof form, value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  };

  const toggleService = (service: string) => {
    setServicesOffered((prev) => (prev.includes(service) ? prev.filter((s) => s !== service) : [...prev, service]));
    setErrors((current) => ({ ...current, servicesOffered: undefined }));
  };

  const control = (name: keyof ContractorForm) => ({
    id: `contractor-${name}`,
    required: true,
    'aria-invalid': Boolean(errors[name]),
    'aria-describedby': errors[name] ? `contractor-${name}-error` : undefined,
    className: 'w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-transparent focus:ring-2 focus:ring-amber-500 aria-[invalid=true]:border-red-600',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const found = contractorFormErrors({ ...form, contactName }, servicesOffered);
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) {
      document.getElementById(`contractor-${first}`)?.focus();
      return;
    }

    setSubmitting(true);
    try {
      await submitContractorOnboarding({ ...form, contactName, servicesOffered });
      success('Profile submitted. HEVACRAZ will follow up if anything further is needed.');
      router.push('/dashboard');
    } catch (err) {
      error(err instanceof Error ? err.message : 'Failed to submit your profile.');
    } finally {
      setSubmitting(false);
    }
  };

  if (isLoading) return <div className="p-8 text-sm text-gray-500">Loading…</div>;
  if (!user || user.role !== 'contractor') {
    return <div className="p-8 text-sm text-gray-600">A contractor invitation is required to access this page.</div>;
  }

  return (
    <main className="mx-auto max-w-3xl p-4 py-10 sm:p-8">
      <div className="mb-7">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-700">Contractor onboarding</p>
        <h1 className="mt-2 text-3xl font-bold text-gray-900">Complete your contractor profile</h1>
        <p className="mt-2 text-gray-600">Tell us about your business and the work you do, so HEVACRAZ and NOU can match you to the right opportunities.</p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field name="companyName" label="Company name *" error={errors.companyName}>
            <input type="text" {...control('companyName')} value={form.companyName} onChange={(e) => set('companyName', e.target.value)} autoComplete="organization" />
          </Field>
          <Field name="contactName" label="Contact name *" error={errors.contactName}>
            <input type="text" {...control('contactName')} value={contactName} onChange={(e) => set('contactName', e.target.value)} autoComplete="name" />
          </Field>
          <Field name="phone" label="Phone *" error={errors.phone}>
            <input type="tel" {...control('phone')} value={form.phone} onChange={(e) => set('phone', e.target.value)} autoComplete="tel" />
          </Field>
          <Field name="tradeSpecialization" label="Trade specialization *" error={errors.tradeSpecialization}>
            <select {...control('tradeSpecialization')} value={form.tradeSpecialization} onChange={(e) => set('tradeSpecialization', e.target.value)}>
              <option value="">Select specialization</option>
              {TRADE_SPECIALIZATIONS.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </Field>
          <Field name="yearsInOperation" label="Years in operation *" error={errors.yearsInOperation}>
            <select {...control('yearsInOperation')} value={form.yearsInOperation} onChange={(e) => set('yearsInOperation', e.target.value)}>
              <option value="">Select range</option>
              {YEARS_OPTIONS.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </Field>
          <Field name="teamSize" label="Team size *" error={errors.teamSize}>
            <select {...control('teamSize')} value={form.teamSize} onChange={(e) => set('teamSize', e.target.value)}>
              <option value="">Select range</option>
              {TEAM_SIZE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </Field>
          <Field name="hasSafetyCertification" label="Safety certification on file? *" error={errors.hasSafetyCertification}>
            <select {...control('hasSafetyCertification')} value={form.hasSafetyCertification} onChange={(e) => set('hasSafetyCertification', e.target.value)}>
              <option value="">Select an answer</option>
              {CERTIFICATION_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </Field>
        </div>

        <fieldset id="contractor-servicesOffered" tabIndex={-1} aria-describedby={errors.servicesOffered ? 'contractor-servicesOffered-error' : undefined}>
          <legend className="mb-2 block text-sm font-medium text-gray-700">Services offered * (select all that apply)</legend>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {SERVICE_OPTIONS.map((service) => (
              <label key={service} className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50">
                <input type="checkbox" checked={servicesOffered.includes(service)} onChange={() => toggleService(service)} className="rounded border-gray-300 text-amber-600 focus:ring-amber-500" />
                {service}
              </label>
            ))}
          </div>
          {errors.servicesOffered && <p id="contractor-servicesOffered-error" className="mt-1 text-sm text-red-700">{errors.servicesOffered}</p>}
        </fieldset>

        <div>
          <label htmlFor="contractor-biggestChallenge" className="mb-1 block text-sm font-medium text-gray-700">Biggest challenge in your work</label>
          <textarea id="contractor-biggestChallenge" rows={3} value={form.biggestChallenge} onChange={(e) => set('biggestChallenge', e.target.value)} placeholder="e.g. access to spare parts, load shedding, finding trained staff" className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-transparent focus:ring-2 focus:ring-amber-500" />
        </div>

        {Object.keys(errors).length > 0 && <p role="alert" className="text-sm font-medium text-red-700">Your profile was not sent. Fix the highlighted fields.</p>}

        <div className="flex justify-end">
          <button type="submit" disabled={submitting} className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-60">
            {submitting ? 'Submitting…' : 'Submit profile'}
          </button>
        </div>
      </form>
    </main>
  );
}
