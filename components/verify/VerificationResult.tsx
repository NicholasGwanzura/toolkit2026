'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { AlertCircle, Ban, CheckCircle, Flag, Printer, SearchX, ShieldAlert, ShieldCheck, XCircle } from 'lucide-react';
import { Button } from '@/components/marketing/Button';
import { Card } from '@/components/marketing/Card';
import { describeExpiry, harareDate, type Verdict } from '@/lib/verification-status';

export const COMPLIANCE_EMAIL = 'compliance@hevacraz.co.zw';

export type BannerKind = 'valid' | 'expired' | 'suspended' | 'revoked' | 'replaced' | 'not-found' | 'not-verified' | 'warning';

const BANNERS: Record<BannerKind, { text: string; Icon: typeof CheckCircle; style: string }> = {
  valid: { text: 'VALID', Icon: CheckCircle, style: 'bg-[#3F6B3F] text-white' },
  expired: { text: 'EXPIRED', Icon: XCircle, style: 'bg-[#B91C1C] text-white' },
  suspended: { text: 'SUSPENDED', Icon: Ban, style: 'bg-[#B91C1C] text-white' },
  revoked: { text: 'REVOKED', Icon: Ban, style: 'bg-[#B91C1C] text-white' },
  replaced: { text: 'REPLACED', Icon: Ban, style: 'bg-[#92400E] text-white' },
  'not-found': { text: 'NOT FOUND', Icon: SearchX, style: 'bg-[#44403C] text-white' },
  'not-verified': { text: 'NOT VERIFIED', Icon: AlertCircle, style: 'bg-[#92400E] text-white' },
  warning: { text: 'APPROVED AT TIME OF ISSUE', Icon: ShieldAlert, style: 'bg-[#92400E] text-white' },
};

/** Which banner a verdict earns. The words carry the meaning; colour only backs them up. */
export function bannerKindFor(verdict: Verdict): BannerKind {
  if (verdict.verified) return 'valid';
  const label = verdict.label.toLowerCase();
  if (label.startsWith('approved at time')) return 'warning';
  if (label.includes('suspended')) return 'suspended';
  if (label.includes('revoked')) return 'revoked';
  if (label.includes('replaced')) return 'replaced';
  if (label.includes('expired')) return 'expired';
  return 'not-verified';
}

/** "12 December 2026, 14:05 CAT" (Central Africa Time, Zimbabwe). */
export function formatChecked(date: Date): string {
  const text = new Intl.DateTimeFormat('en-ZW', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Africa/Harare', hour12: false }).format(date);
  return `${text} CAT`;
}

/** A plain date or timestamp as a Zimbabwe calendar date, e.g. "31 December 2026". */
export function formatDay(value?: string | Date | null): string {
  const date = harareDate(value);
  if (!date) return 'Not available';
  return new Intl.DateTimeFormat('en-ZW', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`));
}

/** Exact expiry date plus how far away (or past) it is. */
export function ExpiryLine({ value, now }: { value?: string | Date | null; now: Date }) {
  const relative = describeExpiry(value, now);
  return (
    <>
      {formatDay(value)}
      {relative && <span className="ml-2 text-sm font-normal text-[#57534E]">({relative})</span>}
    </>
  );
}

export function DetailGrid({ items }: { items: Array<[string, ReactNode]> }) {
  return (
    <dl className="grid gap-3 sm:grid-cols-2">
      {items.map(([label, value]) => (
        <div key={label} className="rounded-lg border border-[#E5E0DB] bg-[#FAFAF9] p-4">
          <dt className="text-xs font-semibold uppercase tracking-wider text-[#57534E]">{label}</dt>
          <dd className="mt-1.5 font-semibold text-[#1C1917]">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Same header block on every public verification page. */
export function VerifyPageHeader({ heading, description, centered = true, compact = false }: { heading: string; description: string; centered?: boolean; compact?: boolean }) {
  return (
    <div className={`${compact ? 'mb-8' : 'mb-10'} ${centered ? 'text-center' : ''}`}>
      <div className={`mb-5 flex h-14 w-14 items-center justify-center rounded-lg bg-[#5A7D5A] ${centered ? 'mx-auto' : ''}`}>
        <ShieldCheck className="h-7 w-7 text-white" aria-hidden="true" />
      </div>
      <h1 className={`font-bold tracking-tight text-[#1C1917] ${compact ? 'text-2xl' : 'text-3xl sm:text-4xl'}`}>{heading}</h1>
      <p className={`mt-3 text-[#57534E] ${centered ? 'mx-auto max-w-2xl text-base sm:text-lg' : 'max-w-3xl text-sm'}`}>{description}</p>
    </div>
  );
}

const PRINT_CSS = `@media print {
  body * { visibility: hidden !important; }
  .verify-print, .verify-print * { visibility: visible !important; }
  .verify-print { position: absolute; left: 0; top: 0; width: 100%; box-shadow: none !important; }
}`;

interface VerificationResultProps {
  banner: BannerKind;
  /** One plain sentence under the banner. */
  summary: string;
  /** The person or certificate holder. */
  title?: string;
  /** The number that was checked. */
  reference: string;
  checkedAt: Date;
  /** Move focus here when it appears (after a search), so keyboard and screen reader users land on the verdict. */
  focusOnMount?: boolean;
  actions?: ReactNode;
  children?: ReactNode;
}

/** The one result card for every public check: banner, details, timestamp, issuer, report link, print. */
export function VerificationResult({ banner, summary, title, reference, checkedAt, focusOnMount = true, actions, children }: VerificationResultProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { text, Icon, style } = BANNERS[banner];

  useEffect(() => {
    if (!focusOnMount) return;
    const node = ref.current;
    if (!node) return;
    node.focus({ preventScroll: true });
    node.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [focusOnMount, checkedAt]);

  const subject = `Report a problem or suspected fake: ${reference}`;
  const mailto = `mailto:${COMPLIANCE_EMAIL}?subject=${encodeURIComponent(subject)}`;

  return (
    <>
      <style>{PRINT_CSS}</style>
      <Card as="section" padding="md" className="verify-print scroll-mt-24 overflow-hidden p-0! shadow-sm ">
        <div ref={ref} tabIndex={-1} aria-label={`Result: ${text}`} className="focus:outline-none">
          <div className={`flex items-center gap-4 px-5 py-5 sm:px-8 sm:py-6 ${style}`} role="status">
            <Icon className="h-10 w-10 shrink-0 sm:h-12 sm:w-12" aria-hidden="true" />
            <p className="text-2xl font-bold tracking-wide sm:text-3xl">{text}</p>
          </div>
          <div className="space-y-5 p-5 sm:p-8">
            <div>
              {title && <h2 className="text-2xl font-bold text-[#1C1917]">{title}</h2>}
              <p className="font-mono text-[#57534E]">{reference}</p>
              <p className="mt-3 text-base font-medium text-[#1C1917]">{summary}</p>
            </div>
            {children}
            <div className="space-y-2 border-t border-[#E5E0DB] pt-4 text-sm text-[#57534E]">
              <p>Checked {formatChecked(checkedAt)}</p>
              <p>Issued by HEVACRAZ with the National Ozone Unit</p>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-1 print:hidden">
                <a href={mailto} className="inline-flex min-h-11 items-center gap-2 font-semibold text-[#B45309] underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309]">
                  <Flag className="h-4 w-4" aria-hidden="true" />
                  Report a Problem or Suspected Fake
                </a>
                <Button variant="secondary" onClick={() => window.print()}>
                  <Printer className="h-4 w-4" aria-hidden="true" />
                  Print
                </Button>
                {actions}
              </div>
            </div>
          </div>
        </div>
      </Card>
    </>
  );
}
