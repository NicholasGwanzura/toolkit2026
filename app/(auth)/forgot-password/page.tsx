'use client';

import Link from 'next/link';
import { Input } from '@/components/ui/Field';
import { Button } from '@/components/marketing/Button';
import { FormEvent, useState } from 'react';
import { ArrowLeft, Mail } from 'lucide-react';


export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setMessage('');
    setError('');
    try {
      const response = await fetch('/api/auth/password-reset/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await response.json().catch(() => ({})) as { message?: string; error?: string };
      if (!response.ok) throw new Error(data.error ?? 'Unable to process the request. Try again later.');
      setMessage(data.message ?? 'If an active account matches that email, a password reset link will be sent shortly.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to process the request. Try again later.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-white p-4">
      <section className="w-full max-w-md rounded-lg border border-[#E7E5E4] p-6">
        <h1 className="text-2xl font-semibold tracking-tight text-[#1C1917]">Reset Your Password</h1>
        <p className="mt-2 text-sm leading-6 text-[#78716C]">
          Enter your account email. If it matches an active account, we’ll send a secure, single-use reset link.
        </p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <Input
            id="reset-email"
            type="email"
            label="Work Email"
            icon={<Mail />}
            autoComplete="email"
            maxLength={254}
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="name@company.com"
          />
          {message && <p role="status" className="rounded border border-[#7A6A54]/30 bg-[#F1ECE4] px-3 py-2 text-sm text-[#5C4F3C]">{message}</p>}
          {error && <p role="alert" className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          <Button type="submit" disabled={submitting} fullWidth>
            {submitting ? 'Sending…' : 'Send Reset Link'}
          </Button>
        </form>
        <Link href="/login" className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-[#78716C] hover:text-[#1C1917]">
          <ArrowLeft className="h-4 w-4" /> Back to Sign In
        </Link>
      </section>
    </main>
  );
}
