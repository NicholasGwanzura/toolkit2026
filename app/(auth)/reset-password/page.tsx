'use client';

import Link from 'next/link';
import { Input } from '@/components/ui/Field';
import { ButtonLink, Button } from '@/components/marketing/Button';
import { FormEvent, Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, Lock } from 'lucide-react';


function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    if (!token) {
      setError('This reset link is invalid or expired. Request another link.');
      return;
    }
    if (password.length < 8) {
      setError('Use at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('The passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const response = await fetch('/api/auth/password-reset/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword: password }),
      });
      const data = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? 'Unable to reset the password.');
      setSuccess(true);
      setPassword('');
      setConfirmPassword('');
      window.history.replaceState(null, '', '/reset-password?complete=1');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to reset the password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-white p-4">
      <section className="w-full max-w-md rounded-lg border border-[#E7E5E4] p-6">
        <h1 className="text-2xl font-semibold tracking-tight text-[#1C1917]">Choose a New Password</h1>
        {success ? (
          <div className="mt-4 space-y-4">
            <p role="status" className="rounded border border-[#5A7D5A]/30 bg-[#EEF3EE] px-3 py-2 text-sm text-[#2F4A2F]">
              Your password was changed. You&apos;ve been signed out elsewhere, so sign in again.
            </p>
            <ButtonLink href="/login">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Go to Sign In
            </ButtonLink>
          </div>
        ) : (
          <>
            <p className="mt-2 text-sm leading-6 text-[#78716C]">The link expires after 30 minutes and can only be used once. Use at least 8 characters.</p>
            <form onSubmit={submit} noValidate className="mt-6 space-y-4">
              <Input id="new-password" type="password" label="New Password" icon={<Lock />} autoComplete="new-password" minLength={8} maxLength={72} required value={password} onChange={(event) => setPassword(event.target.value)} aria-invalid={error && password.length < 8 ? true : undefined} aria-describedby={error ? 'reset-error' : undefined} />
              <Input id="confirm-password" type="password" label="Confirm New Password" autoComplete="new-password" minLength={8} maxLength={72} required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} aria-invalid={error && password !== confirmPassword ? true : undefined} aria-describedby={error ? 'reset-error' : undefined} />
              {error && <p id="reset-error" role="alert" className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
              <Button type="submit" disabled={submitting || !token} fullWidth>
                {submitting ? 'Updating…' : 'Update Password'}
              </Button>
            </form>
          </>
        )}
        {!success && <Link href="/forgot-password" className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-[#78716C] hover:text-[#1C1917]">
          <ArrowLeft className="h-4 w-4" /> Request a New Link
        </Link>}
      </section>
    </main>
  );
}

export default function ResetPasswordPage() {
  return <Suspense fallback={<main className="min-h-screen bg-white" />}><ResetPasswordForm /></Suspense>;
}
