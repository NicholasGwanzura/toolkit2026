'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ShieldCheck, XCircle, Loader2, UserPlus } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { FormField, FormProblems, useFieldErrors } from '@/components/marketing/FormField';
import { MIN_PASSWORD_LENGTH, confirmPasswordError, passwordError, required } from '@/lib/form-validation';

const inputClass = 'block w-full min-h-11 rounded-lg border border-[#D6D3D1] bg-white px-3 py-2.5 text-sm text-[#1C1917] focus:border-[#B45309] focus:outline-none focus:ring-2 focus:ring-[#B45309]';

interface InvitePreview {
  email: string;
  role: string;
  region: string;
  expiresAt: string;
}

function AcceptInviteContent() {
  const router = useRouter();
  const { updateUser } = useAuth();
  const searchParams = useSearchParams();
  const token = searchParams.get('token') ?? '';

  const [invite, setInvite] = useState<InvitePreview | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!token) {
      setLoadError('This invite link is incomplete. Ask for a new one.');
      setLoading(false);
      return;
    }
    fetch(`/api/invites/${encodeURIComponent(token)}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          setLoadError(data.error ?? 'Invite not found.');
        } else {
          setInvite(data);
        }
      })
      .catch(() => setLoadError('Could not load this invite. Try again shortly.'))
      .finally(() => setLoading(false));
  }, [token]);

  const fields = useFieldErrors({
    'invite-name': required(name, 'Enter your full name.'),
    'invite-password': passwordError(password),
    'invite-confirm': confirmPasswordError(password, confirmPassword),
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!fields.check()) return;

    setSubmitting(true);
    try {
      const res = await fetch(`/api/invites/${encodeURIComponent(token)}/accept`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ name: name.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data.error ?? 'Could not accept this invite.');
        return;
      }
      const redirectByRole: Record<string, string> = {
        vendor: '/supplier-onboarding',
        contractor: '/contractor-onboarding',
      };
      // The auth provider loaded before this session cookie existed, and client navigation does not remount it.
      updateUser(data.user);
      router.push(redirectByRole[data.user?.role] ?? '/dashboard');
    } catch {
      setSubmitError('Something went wrong. Try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FAFAF9] px-4">
      <div className="w-full rounded-xl max-w-md border border-[#E5E0DB] bg-white p-8 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <div className="p-2.5" style={{ backgroundColor: 'rgba(180,83,9,0.10)', color: '#B45309' }}>
            <UserPlus className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em]" style={{ color: '#B45309' }}>
              HEVACRAZ / NOU
            </p>
            <h1 className="text-xl font-bold" style={{ color: '#1C1917' }}>Accept your invite</h1>
          </div>
        </div>

        {loading && (
          <div className="flex items-center justify-center gap-2 py-10 text-gray-600">
            <Loader2 className="h-5 w-5 animate-spin" /> Loading invite…
          </div>
        )}

        {!loading && loadError && (
          <div className="border border-rose-200 bg-rose-50 p-5 text-center">
            <XCircle className="mx-auto mb-2 h-7 w-7 text-rose-500" />
            <p className="text-sm font-semibold text-rose-800">{loadError}</p>
            <Link href="/login" className="mt-3 inline-block text-sm font-semibold text-[#B45309]">
              Go to login
            </Link>
          </div>
        )}

        {!loading && invite && (
          <>
            <div className="mb-5 border border-gray-200 bg-gray-50 p-4 text-sm">
              <p className="text-gray-500">You&apos;re accepting an invite for</p>
              <p className="mt-1 font-semibold text-gray-900">{invite.email}</p>
              <p className="mt-0.5 text-xs uppercase tracking-wide text-gray-500">
                {invite.role} · {invite.region}
              </p>
            </div>

            <form onSubmit={handleSubmit} onBlur={fields.onBlur} noValidate className="space-y-4">
              <FormField id="invite-name" label="Full name" required error={fields.errorFor('invite-name')}>
                <input type="text" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
              </FormField>
              <FormField id="invite-password" label="Password" required error={fields.errorFor('invite-password')} hint={`At least ${MIN_PASSWORD_LENGTH} characters.`}>
                <input type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} />
              </FormField>
              <FormField id="invite-confirm" label="Confirm password" required error={fields.errorFor('invite-confirm')}>
                <input type="password" autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className={inputClass} />
              </FormField>

              <FormProblems count={fields.invalidCount} error={submitError} />

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#B45309] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#92400E] disabled:opacity-50"
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                Create account
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

export default function AcceptInvitePage() {
  return (
    <Suspense fallback={null}>
      <AcceptInviteContent />
    </Suspense>
  );
}
