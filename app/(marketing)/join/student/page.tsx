'use client';

import Link from 'next/link';
import { useState } from 'react';
import { GraduationCap, ArrowLeft, ArrowRight, Loader2 } from 'lucide-react';
import { createStudentApplication } from '@/lib/api';
import { SELF_SIGNUP_OPEN } from '@/lib/signup-config';
import { ZIMBABWE_PROVINCES } from '@/constants/registry';
import { ApplicationSubmittedNotice } from '@/components/marketing/ApplicationSubmittedNotice';
import { SignupClosedNotice } from '@/components/marketing/SignupClosedNotice';
import { ConsentCheckbox, FormField, FormProblems, RequiredNote, useFieldErrors } from '@/components/marketing/FormField';
import { confirmPasswordError, emailError, passwordError, required } from '@/lib/form-validation';
import type { StudentApplication } from '@/types/index';

const POLYTECHS = [
  'Harare Polytechnic',
  'Bulawayo Polytechnic',
  'Mutare Polytechnic',
  'Gweru Polytechnic',
  'Kwekwe Polytechnic',
  'Masvingo Polytechnic',
  'Kushinga Phikelela Polytechnic',
  'Other',
];

const FIELDS_OF_STUDY = [
  'HVAC-R / Refrigeration',
  'Electrical Engineering',
  'Mechanical Engineering',
  'Building Services',
  'Other',
];

export default function JoinStudentPage() {
  if (!SELF_SIGNUP_OPEN.student) {
    return <SignupClosedNotice title="Student registration is closed" accent="#5A7D5A" />;
  }

  return <JoinStudentForm />;
}

function JoinStudentForm() {
  const [application, setApplication] = useState<StudentApplication | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    polytech: '',
    province: '',
    studentId: '',
    fieldOfStudy: '',
    enrolmentYear: new Date().getFullYear(),
    password: '',
    confirmPassword: '',
    agree: false,
  });

  const maxEnrolmentYear = new Date().getFullYear() + 1;
  const fields = useFieldErrors({
    firstName: required(form.firstName, 'Enter your first name.'),
    lastName: required(form.lastName, 'Enter your last name.'),
    email: emailError(form.email),
    phone: required(form.phone, 'Enter your mobile number.'),
    password: passwordError(form.password),
    confirmPassword: confirmPasswordError(form.password, form.confirmPassword),
    polytech: required(form.polytech, 'Choose your Polytechnic.'),
    province: required(form.province, 'Choose your province.'),
    fieldOfStudy: required(form.fieldOfStudy, 'Choose your field of study.'),
    studentId: required(form.studentId, 'Enter your student ID number.'),
    enrolmentYear:
      form.enrolmentYear >= 2020 && form.enrolmentYear <= maxEnrolmentYear
        ? undefined
        : `Enter a year from 2020 to ${maxEnrolmentYear}.`,
    agree: form.agree ? undefined : 'Tick this box to submit your application.',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || !fields.check()) return;

    setSubmitting(true);
    setError(null);
    try {
      const record = await createStudentApplication({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        phone: form.phone.trim(),
        polytech: form.polytech,
        province: form.province,
        fieldOfStudy: form.fieldOfStudy,
        studentIdNumber: form.studentId.trim(),
        enrolmentYear: Number(form.enrolmentYear),
      });
      setApplication(record);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Submission failed.';
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const update = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
  };

  return (
    <div style={{ backgroundColor: '#ffffff' }}>
      <section className="pt-28 sm:pt-32 pb-10">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <Link
            href="/join"
            className="inline-flex items-center gap-1.5 text-sm text-gray-600 hover:text-[#1C1917] transition-colors mb-5"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to paths
          </Link>
          <div className="flex items-start gap-4">
            <div
              className="shrink-0 p-2.5 mt-1 rounded-lg"
              style={{ backgroundColor: 'rgba(90,125,90,0.12)', color: '#5A7D5A' }}
            >
              <GraduationCap className="h-6 w-6" />
            </div>
            <div>
              <p className="text-[#5A7D5A] text-[11px] font-semibold tracking-[0.22em] uppercase mb-2">
                Student Registration
              </p>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight leading-[1.1]" style={{ color: '#1C1917' }}>
                Verify your Polytechnic
                <br className="hidden sm:block" /> enrolment
              </h1>
              <p className="mt-4 text-gray-600 leading-relaxed">
                The $7/year Student plan is for currently-enrolled Polytechnic students in Zimbabwe.
                After you confirm your email you can upload your student ID; our team verifies within two working days.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="pb-20 sm:pb-24">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white border p-6 sm:p-8 rounded-xl" style={{ borderColor: '#E5E0DB' }}>
            {application ? (
              <ApplicationSubmittedNotice
                name={application.firstName}
                email={application.email}
                reference={application.id}
                role="student"
                accent="#5A7D5A"
                accentTint="rgba(90,125,90,0.12)"
              />
            ) : (
              <form onSubmit={handleSubmit} onBlur={fields.onBlur} noValidate className="space-y-6">
                <RequiredNote />
                <fieldset className="space-y-5">
                  <legend className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-500 mb-3">
                    Your details
                  </legend>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <FormField id="firstName" label="First name" required error={fields.errorFor('firstName')}>
                      <input
                        autoComplete="given-name"
                        type="text"
                        value={form.firstName}
                        onChange={(e) => update('firstName', e.target.value)}
                        className="w-full px-4 py-3 border text-sm focus:outline-none focus:ring-2 focus:ring-[#5A7D5A] focus:border-transparent rounded-lg"
                        style={{ borderColor: '#E5E0DB' }}
                      />
                    </FormField>
                    <FormField id="lastName" label="Last name" required error={fields.errorFor('lastName')}>
                      <input
                        autoComplete="family-name"
                        type="text"
                        value={form.lastName}
                        onChange={(e) => update('lastName', e.target.value)}
                        className="w-full px-4 py-3 border text-sm focus:outline-none focus:ring-2 focus:ring-[#5A7D5A] focus:border-transparent rounded-lg"
                        style={{ borderColor: '#E5E0DB' }}
                      />
                    </FormField>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <FormField id="email" label="Email" required error={fields.errorFor('email')}>
                      <input
                        autoComplete="email"
                        type="email"
                        value={form.email}
                        onChange={(e) => update('email', e.target.value)}
                        className="w-full px-4 py-3 border text-sm focus:outline-none focus:ring-2 focus:ring-[#5A7D5A] focus:border-transparent rounded-lg"
                        style={{ borderColor: '#E5E0DB' }}
                      />
                    </FormField>
                    <FormField id="phone" label="Mobile" required error={fields.errorFor('phone')}>
                      <input
                        autoComplete="tel"
                        type="tel"
                        placeholder="+263..."
                        value={form.phone}
                        onChange={(e) => update('phone', e.target.value)}
                        className="w-full px-4 py-3 border text-sm focus:outline-none focus:ring-2 focus:ring-[#5A7D5A] focus:border-transparent rounded-lg"
                        style={{ borderColor: '#E5E0DB' }}
                      />
                    </FormField>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <FormField id="password" label="Password" required error={fields.errorFor('password')}>
                      <input
                        autoComplete="new-password"
                        type="password"
                        minLength={8}
                        value={form.password}
                        onChange={(e) => update('password', e.target.value)}
                        className="w-full px-4 py-3 border text-sm focus:outline-none focus:ring-2 focus:ring-[#5A7D5A] focus:border-transparent rounded-lg"
                        style={{ borderColor: '#E5E0DB' }}
                      />
                    </FormField>
                    <FormField id="confirmPassword" label="Confirm password" required error={fields.errorFor('confirmPassword')}>
                      <input
                        autoComplete="new-password"
                        type="password"
                        minLength={8}
                        value={form.confirmPassword}
                        onChange={(e) => update('confirmPassword', e.target.value)}
                        className="w-full px-4 py-3 border text-sm focus:outline-none focus:ring-2 focus:ring-[#5A7D5A] focus:border-transparent rounded-lg"
                        style={{ borderColor: '#E5E0DB' }}
                      />
                    </FormField>
                  </div>
                  <p className="text-xs text-gray-500">
                    This will be your sign-in password once your application is approved. Minimum 8 characters.
                  </p>
                </fieldset>

                <fieldset className="space-y-5 pt-5 border-t" style={{ borderColor: '#E5E0DB' }}>
                  <legend className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-500 mb-3">
                    Enrolment
                  </legend>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <FormField id="polytech" label="Polytechnic" required error={fields.errorFor('polytech')}>
                      <select
                        value={form.polytech}
                        onChange={(e) => update('polytech', e.target.value)}
                        className="w-full px-4 py-3 border text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#5A7D5A] focus:border-transparent rounded-lg"
                        style={{ borderColor: '#E5E0DB' }}
                      >
                        <option value="">Select...</option>
                        {POLYTECHS.map((p) => (
                          <option key={p}>{p}</option>
                        ))}
                      </select>
                    </FormField>
                    <FormField id="fieldOfStudy" label="Field of study" required error={fields.errorFor('fieldOfStudy')}>
                      <select
                        value={form.fieldOfStudy}
                        onChange={(e) => update('fieldOfStudy', e.target.value)}
                        className="w-full px-4 py-3 border text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#5A7D5A] focus:border-transparent rounded-lg"
                        style={{ borderColor: '#E5E0DB' }}
                      >
                        <option value="">Select...</option>
                        {FIELDS_OF_STUDY.map((f) => (
                          <option key={f}>{f}</option>
                        ))}
                      </select>
                    </FormField>
                  </div>
                  <FormField id="province" label="Province" required error={fields.errorFor('province')}>
                    <select
                      value={form.province}
                      onChange={(e) => update('province', e.target.value)}
                      className="w-full px-4 py-3 border text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#5A7D5A] focus:border-transparent rounded-lg"
                      style={{ borderColor: '#E5E0DB' }}
                    >
                      <option value="">Select...</option>
                      {ZIMBABWE_PROVINCES.map((p) => (
                        <option key={p.id}>{p.name}</option>
                      ))}
                    </select>
                  </FormField>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <FormField id="studentId" label="Student ID number" required error={fields.errorFor('studentId')}>
                      <input
                        type="text"
                        value={form.studentId}
                        onChange={(e) => update('studentId', e.target.value)}
                        className="w-full px-4 py-3 border text-sm focus:outline-none focus:ring-2 focus:ring-[#5A7D5A] focus:border-transparent rounded-lg"
                        style={{ borderColor: '#E5E0DB' }}
                      />
                    </FormField>
                    <FormField id="enrolmentYear" label="Enrolment year" required error={fields.errorFor('enrolmentYear')}>
                      <input
                        type="number"
                        min={2020}
                        max={new Date().getFullYear() + 1}
                        value={form.enrolmentYear}
                        onChange={(e) => update('enrolmentYear', Number(e.target.value))}
                        className="w-full px-4 py-3 border text-sm focus:outline-none focus:ring-2 focus:ring-[#5A7D5A] focus:border-transparent rounded-lg"
                        style={{ borderColor: '#E5E0DB' }}
                      />
                    </FormField>
                  </div>
                  <div className="rounded-lg border p-4 text-sm leading-6" style={{ borderColor: '#E5E0DB', backgroundColor: '#FAFAF9', color: '#44403C' }}>
                    <strong style={{ color: '#1C1917' }}>Your student ID comes next.</strong> After you submit, we email you a link. When you
                    confirm your email you can upload your student ID or enrolment letter (PDF, JPG or PNG, up to 5 MB).
                  </div>
                </fieldset>

                <div className="pt-5 border-t" style={{ borderColor: '#E5E0DB' }}>
                  <ConsentCheckbox id="agree" checked={form.agree} onChange={(agree) => update('agree', agree)} error={fields.errorFor('agree')}>
                    I confirm the information above is accurate and consent to HEVACRAZ verifying my
                    enrolment with the Polytechnic. I understand that my account will be suspended if
                    verification fails or expires.
                  </ConsentCheckbox>
                </div>

                <FormProblems count={fields.invalidCount} error={error} />

                <div className="pt-4 flex flex-col sm:flex-row items-start sm:items-center gap-4">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="group inline-flex items-center justify-center gap-2 font-semibold py-3.5 px-8 text-white text-sm transition-all duration-200 hover:brightness-110 shadow-sm hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:brightness-100 rounded-lg"
                    style={{ backgroundColor: '#5A7D5A' }}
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
                  <p className="text-xs text-gray-500">
                    No payment is taken through this form. The HEVACRAZ team reviews every application.
                  </p>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
