"use client";

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import { loginByEmail } from '@/lib/auth';
import { Lock, Mail, ArrowRight } from 'lucide-react';
import { SELF_SIGNUP_OPEN } from '@/lib/signup-config';
import { loginDestination } from '@/lib/login-destination';

const inputCls = 'block w-full min-h-11 px-3 py-2.5 rounded-lg bg-white border border-[#E7E5E4] text-[#1C1917] placeholder:text-[#78716C] focus:outline-none focus:border-[#B45309] focus:ring-2 focus:ring-[#B45309]/20 text-sm transition-colors';

function LoginPageContent() {
  const searchParams = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleNormalLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: Record<string, string> = {};
    if (!email) errors.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Enter a valid email address';
    if (!password) errors.password = 'Password is required';
    if (Object.keys(errors).length > 0) { setFieldErrors(errors); return; }
    setFieldErrors({});
    setIsLoading(true);
    try {
      const user = await loginByEmail(email, password);
      // Hard navigation to avoid any stale client bundle / SWR cache.
      window.location.assign(loginDestination(searchParams.get('next'), user.role));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Login failed.';
      setFieldErrors({ form: message });
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white lg:grid lg:grid-cols-2">
      {/* Hero */}
      <div className="relative h-56 overflow-hidden sm:h-72 lg:sticky lg:top-0 lg:h-screen">
        <Image
          src="/images/hero/zimbabwe-hvac-rooftop.webp"
          alt="A technician servicing rooftop air-conditioning units in Harare"
          fill
          priority
          sizes="(min-width: 1024px) 50vw, 100vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-black/10" aria-hidden="true" />
        <div className="absolute inset-x-0 bottom-0 p-6 sm:p-10">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#f5b66b]">National Ozone Unit platform</p>
          <p className="mt-2 max-w-md text-lg font-semibold leading-snug text-white sm:text-2xl">
            Operated by the National Ozone Unit. Supported by HEVACRAZ.
          </p>
        </div>
      </div>

      {/* Sign in */}
      <div className="flex items-center justify-center p-4 py-10 sm:p-8 lg:p-12">
        <div className="w-full max-w-md">
          <div className="mb-8 text-center">
            <Link href="/" aria-label="HEVACRAZ home" className="mb-4 inline-flex items-center gap-2.5 rounded-lg">
              <Image
                src="/logos/ministry-of-environment.jpeg"
                alt="Ministry of Environment, Climate and Wildlife"
                width={56}
                height={56}
                className="h-14 w-14 rounded-full object-cover"
              />
              <span className="h-9 w-px bg-[#D6D3D1]" aria-hidden="true" />
              <Image
                src="/logos/hevacraz-logo.jpeg"
                alt="HEVACRAZ"
                width={56}
                height={56}
                className="h-14 w-14 rounded-full object-cover"
              />
            </Link>
            <p className="text-sm font-semibold text-[#57534E]">Zimbabwe&rsquo;s Digital <span className="whitespace-nowrap">HVAC-R</span> Registration System</p>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-[#1C1917]">Sign In</h1>
          </div>

          <div className="rounded-xl border border-[#E7E5E4] bg-white shadow-sm">
            <div className="space-y-5 p-6">
              {fieldErrors.form && (
                <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
                  {fieldErrors.form}
                </div>
              )}

              <form onSubmit={handleNormalLogin} className="space-y-4" noValidate>
                <div className="space-y-1.5">
                  <label htmlFor="email" className="block text-xs font-semibold uppercase tracking-wide text-[#78716C]">
                    Work or company email
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]" aria-hidden="true" />
                    <input
                      id="email" type="email" autoComplete="email" required value={email}
                      aria-invalid={fieldErrors.email ? true : undefined}
                      aria-describedby={fieldErrors.email ? 'email-error' : undefined}
                      onChange={e => { setEmail(e.target.value); setFieldErrors(p => ({ ...p, email: '' })); }}
                      placeholder="name@company.com"
                      className={`${inputCls} pl-9 ${fieldErrors.email ? 'border-red-400' : ''}`}
                    />
                  </div>
                  {fieldErrors.email && <p id="email-error" className="text-xs text-red-700">{fieldErrors.email}</p>}
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label htmlFor="password" className="block text-xs font-semibold uppercase tracking-wide text-[#78716C]">Password</label>
                    <Link href="/forgot-password" className="text-xs font-medium text-[#B45309] hover:text-[#92400E]">Forgot?</Link>
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]" aria-hidden="true" />
                    <input
                      id="password" type="password" autoComplete="current-password" required value={password}
                      aria-invalid={fieldErrors.password ? true : undefined}
                      aria-describedby={fieldErrors.password ? 'password-error' : undefined}
                      onChange={e => { setPassword(e.target.value); setFieldErrors(p => ({ ...p, password: '' })); }}
                      placeholder="••••••••"
                      className={`${inputCls} pl-9 ${fieldErrors.password ? 'border-red-400' : ''}`}
                    />
                  </div>
                  {fieldErrors.password && <p id="password-error" className="text-xs text-red-700">{fieldErrors.password}</p>}
                </div>

                <button
                  type="submit" disabled={isLoading}
                  className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#B45309] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#92400E] disabled:opacity-50"
                >
                  {isLoading
                    ? <div role="status" aria-label="Signing in" className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    : <><span>Sign in</span><ArrowRight className="h-4 w-4" aria-hidden="true" /></>
                  }
                </button>
              </form>

              <div className="space-y-2 border-t border-[#E7E5E4] pt-4 text-center text-sm leading-6 text-[#57534E]">
                <p>
                  New here?{' '}
                  <Link href="/join" className="font-semibold text-[#B45309] hover:text-[#92400E]">Join and create an account</Link>
                </p>
                {SELF_SIGNUP_OPEN.supplier && (
                  <p>
                    Selling refrigerants?{' '}
                    <Link href="/supplier-register" className="font-semibold text-[#B45309] hover:text-[#92400E]">Register as a supplier</Link>
                  </p>
                )}
                <p>
                  On the technician registry but never signed in?{' '}
                  <Link href="/activate-account" className="font-semibold text-[#B45309] hover:text-[#92400E]">Activate your account</Link>
                </p>
              </div>
            </div>
          </div>

          <p className="mt-6 text-center text-xs text-[#78716C]">
            HEVACRAZ Compliance Platform · v1.4
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginPageContent />
    </Suspense>
  );
}
