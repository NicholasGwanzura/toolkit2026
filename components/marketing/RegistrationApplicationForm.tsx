'use client';

import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { ZIMBABWE_PROVINCES } from '@/constants/registry';
import { createRegistrationApplication } from '@/lib/api';
import { APPLICANT_ROLES, type RegistrationApplicationRole } from '@/lib/application-roles';
import { ApplicationSubmittedNotice } from '@/components/marketing/ApplicationSubmittedNotice';
import { ConsentCheckbox, FormField, FormProblems, RequiredNote, useFieldErrors } from '@/components/marketing/FormField';
import { confirmPasswordError, emailError, passwordError, required } from '@/lib/form-validation';
import {
  CONTRACTOR_SERVICES,
  CONTRACTOR_TRADES,
  MIN_EXPERIENCE_LENGTH,
  SAFETY_CERTIFICATION_ANSWERS,
  TEAM_SIZES,
  YEARS_IN_OPERATION,
} from '@/lib/registration-options';

const BORDER = '#E5E0DB';
const INPUT_CLASS = 'w-full rounded-lg border bg-[#FAFAF9] px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-[#1C1917]/20';

const COPY: Record<RegistrationApplicationRole, { organisationLabel: string; organisationHint: string; summaryLabel: string; summaryHint: string }> = {
  trainer: {
    organisationLabel: 'Training provider or employer',
    organisationHint: 'The organisation you train or assess for',
    summaryLabel: 'Qualifications and assessment experience',
    summaryHint: 'Your trade or assessor qualifications, accreditations, and how long you have trained or assessed.',
  },
  lecturer: {
    organisationLabel: 'College or polytechnic',
    organisationHint: 'Where you teach',
    summaryLabel: 'Teaching background',
    summaryHint: 'The subjects you teach, your qualifications, and how long you have lectured.',
  },
  contractor: {
    organisationLabel: 'Company name',
    organisationHint: 'Your registered business name',
    summaryLabel: 'About your business',
    summaryHint: 'What you do, the kind of sites you work on, and how long you have been in business.',
  },
};

/** Applicants are asked for their details, shown a confirm-your-email screen, and wait for approval. */
export function RegistrationApplicationForm({
  role,
  accent,
  accentTint,
}: {
  role: RegistrationApplicationRole;
  accent: string;
  accentTint: string;
}) {
  const copy = COPY[role];
  const [openedAt] = useState(() => Date.now());
  const [done, setDone] = useState<{ id: string; name: string; email: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    region: '',
    organisation: '',
    experienceSummary: '',
    password: '',
    confirmPassword: '',
    website: '', // honeypot: real people never see or fill this
    agree: false,
  });
  const [contractor, setContractor] = useState({
    tradeSpecialization: '',
    yearsInOperation: '',
    teamSize: '',
    hasSafetyCertification: '',
    servicesOffered: [] as string[],
  });

  const update = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => setForm((f) => ({ ...f, [key]: value }));
  const toggleService = (service: string) =>
    setContractor((c) => ({
      ...c,
      servicesOffered: c.servicesOffered.includes(service) ? c.servicesOffered.filter((s) => s !== service) : [...c.servicesOffered, service],
    }));

  const choose = (value: string) => (role === 'contractor' ? required(value, 'Choose an answer.') : undefined);
  const fields = useFieldErrors({
    firstName: required(form.firstName, 'Enter your first name.'),
    lastName: required(form.lastName, 'Enter your last name.'),
    email: emailError(form.email),
    phone: required(form.phone, 'Enter your phone number.'),
    region: required(form.region, 'Choose a province.'),
    organisation: required(form.organisation, `Enter your ${copy.organisationLabel.toLowerCase()}.`),
    trade: choose(contractor.tradeSpecialization),
    years: choose(contractor.yearsInOperation),
    team: choose(contractor.teamSize),
    safety: choose(contractor.hasSafetyCertification),
    summary:
      form.experienceSummary.trim().length < MIN_EXPERIENCE_LENGTH
        ? `Please write at least ${MIN_EXPERIENCE_LENGTH} characters.`
        : undefined,
    password: passwordError(form.password),
    confirmPassword: confirmPasswordError(form.password, form.confirmPassword),
    agree: form.agree ? undefined : 'Tick this box to submit your application.',
  });
  const field = (id: string) => ({ id, required: true, error: fields.errorFor(id) });

  if (done) {
    return (
      <div className="bg-white border p-6 sm:p-8 rounded-xl" style={{ borderColor: BORDER }}>
        <ApplicationSubmittedNotice
          name={done.name}
          email={done.email}
          reference={done.id}
          role={role}
          accent={accent}
          accentTint={accentTint}
        />
      </div>
    );
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (submitting || !fields.check()) return;
    setSubmitting(true);
    setError(null);
    try {
      const record = await createRegistrationApplication({
        role,
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        phone: form.phone.trim(),
        region: form.region,
        organisation: form.organisation.trim(),
        experienceSummary: form.experienceSummary.trim(),
        details: role === 'contractor' ? contractor : undefined,
        website: form.website,
        formStartedAt: openedAt,
      });
      setDone({ id: record.id, name: form.firstName.trim(), email: form.email.trim().toLowerCase() });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  const label = 'block text-sm font-medium mb-2';
  const labelStyle = { color: '#1C1917' };
  const inputStyle = { borderColor: BORDER };

  return (
    <form onSubmit={handleSubmit} onBlur={fields.onBlur} noValidate className="bg-white border p-6 sm:p-8 rounded-xl space-y-6" style={{ borderColor: BORDER }}>
      <RequiredNote />
      <fieldset className="space-y-5">
        <legend className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-500 mb-3">Your details</legend>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <FormField {...field('firstName')} label="First name">
            <input autoComplete="given-name" value={form.firstName} onChange={(e) => update('firstName', e.target.value)} className={INPUT_CLASS} style={inputStyle} />
          </FormField>
          <FormField {...field('lastName')} label="Last name">
            <input autoComplete="family-name" value={form.lastName} onChange={(e) => update('lastName', e.target.value)} className={INPUT_CLASS} style={inputStyle} />
          </FormField>
          <FormField {...field('email')} label="Email address" hint="We will send a confirmation link here.">
            <input type="email" autoComplete="email" value={form.email} onChange={(e) => update('email', e.target.value)} className={INPUT_CLASS} style={inputStyle} />
          </FormField>
          <FormField {...field('phone')} label="Phone number">
            <input type="tel" autoComplete="tel" value={form.phone} onChange={(e) => update('phone', e.target.value)} className={INPUT_CLASS} style={inputStyle} />
          </FormField>
          <FormField {...field('region')} label="Province">
            <select value={form.region} onChange={(e) => update('region', e.target.value)} className={INPUT_CLASS} style={inputStyle}>
              <option value="">Choose a province</option>
              {ZIMBABWE_PROVINCES.map((province) => (
                <option key={province.name} value={province.name}>{province.name}</option>
              ))}
            </select>
          </FormField>
          <FormField {...field('organisation')} label={copy.organisationLabel} hint={copy.organisationHint}>
            <input value={form.organisation} onChange={(e) => update('organisation', e.target.value)} className={INPUT_CLASS} style={inputStyle} />
          </FormField>
        </div>
      </fieldset>

      {role === 'contractor' && (
        <fieldset className="space-y-5">
          <legend className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-500 mb-3">Your business</legend>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <FormField {...field('trade')} label="Main trade">
              <select value={contractor.tradeSpecialization} onChange={(e) => setContractor((c) => ({ ...c, tradeSpecialization: e.target.value }))} className={INPUT_CLASS} style={inputStyle}>
                <option value="">Choose a trade</option>
                {CONTRACTOR_TRADES.map((trade) => <option key={trade} value={trade}>{trade}</option>)}
              </select>
            </FormField>
            <FormField {...field('years')} label="Years in operation">
              <select value={contractor.yearsInOperation} onChange={(e) => setContractor((c) => ({ ...c, yearsInOperation: e.target.value }))} className={INPUT_CLASS} style={inputStyle}>
                <option value="">Choose</option>
                {YEARS_IN_OPERATION.map((years) => <option key={years} value={years}>{years}</option>)}
              </select>
            </FormField>
            <FormField {...field('team')} label="Team size">
              <select value={contractor.teamSize} onChange={(e) => setContractor((c) => ({ ...c, teamSize: e.target.value }))} className={INPUT_CLASS} style={inputStyle}>
                <option value="">Choose</option>
                {TEAM_SIZES.map((size) => <option key={size} value={size}>{size}</option>)}
              </select>
            </FormField>
            <FormField {...field('safety')} label="Do you hold a safety certification?">
              <select value={contractor.hasSafetyCertification} onChange={(e) => setContractor((c) => ({ ...c, hasSafetyCertification: e.target.value }))} className={INPUT_CLASS} style={inputStyle}>
                <option value="">Choose</option>
                {SAFETY_CERTIFICATION_ANSWERS.map((answer) => <option key={answer} value={answer}>{answer}</option>)}
              </select>
            </FormField>
          </div>
          <div>
            <p className={label} style={labelStyle}>Services you offer</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {CONTRACTOR_SERVICES.map((service) => (
                <label key={service} className="flex items-center gap-2 text-sm text-gray-700">
                  <input type="checkbox" checked={contractor.servicesOffered.includes(service)} onChange={() => toggleService(service)} className="h-4 w-4" />
                  {service}
                </label>
              ))}
            </div>
          </div>
        </fieldset>
      )}

      <FormField {...field('summary')} label={copy.summaryLabel} hint={copy.summaryHint}>
        <textarea
          rows={5}
          value={form.experienceSummary}
          onChange={(e) => update('experienceSummary', e.target.value)}
          className={INPUT_CLASS}
          style={inputStyle}
        />
      </FormField>

      <fieldset className="space-y-5">
        <legend className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-500 mb-3">Choose a password</legend>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <FormField {...field('password')} label="Password" hint="At least 8 characters. You will use it to log in once approved.">
            <input type="password" minLength={8} autoComplete="new-password" value={form.password} onChange={(e) => update('password', e.target.value)} className={INPUT_CLASS} style={inputStyle} />
          </FormField>
          <FormField {...field('confirmPassword')} label="Confirm password">
            <input type="password" autoComplete="new-password" value={form.confirmPassword} onChange={(e) => update('confirmPassword', e.target.value)} className={INPUT_CLASS} style={inputStyle} />
          </FormField>
        </div>
      </fieldset>

      {/* Honeypot: hidden from people and screen readers, bots tend to fill it in. */}
      <div aria-hidden="true" style={{ position: 'absolute', left: '-9999px', height: 0, overflow: 'hidden' }}>
        <label htmlFor="website">Website</label>
        <input id="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => update('website', e.target.value)} />
      </div>

      <ConsentCheckbox id="agree" checked={form.agree} onChange={(agree) => update('agree', agree)} error={fields.errorFor('agree')}>
        I confirm the details above are accurate, and I understand an administrator will review my application before my account is created.
      </ConsentCheckbox>

      <FormProblems count={fields.invalidCount} error={error} />

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex w-full items-center justify-center gap-2 rounded-lg px-5 py-3.5 text-sm font-bold text-white transition hover:brightness-110 disabled:opacity-60"
        style={{ backgroundColor: accent }}
      >
        {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
        {submitting ? 'Submitting…' : `Submit ${APPLICANT_ROLES[role].label.toLowerCase()} application`}
      </button>
    </form>
  );
}
