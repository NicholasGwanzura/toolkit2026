'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Search, FileText, Loader2 } from 'lucide-react';
import { Button } from '@/components/marketing/Button';
import { Card } from '@/components/marketing/Card';
import { DetailGrid, VerificationResult, VerifyPageHeader, bannerKindFor, formatDay } from '@/components/verify/VerificationResult';
import { cocLookupErrors, cocVerdict } from '@/lib/verification-status';
import { controlClass } from '@/components/ui/field-styles';
import { sectorLabel } from '@/lib/coc-eligibility';

const NOT_FOUND = 'No approved certificate matches that reference.';

interface PublicCocVerification {
  certificateNumber: string;
  technicianName: string;
  equipmentType: string;
  location?: string | null;
  sector?: string | null;
  refrigerantCode?: string | null;
  chargeKg?: number | null;
  installationDate: string;
  status: string;
  issuedDate: string | null;
  /** Standing of the technician who issued it. */
  holder?: { status: string; expiryDate: string } | null;
}

function VerifyCocContent() {
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [token, setToken] = useState(searchParams.get('token') ?? '');
  const [result, setResult] = useState<PublicCocVerification | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [checkedAt, setCheckedAt] = useState<Date | null>(null);
  const [incompleteLink] = useState(() => {
    const q = searchParams.get('q');
    const t = searchParams.get('token');
    return Boolean(q || t) && !(q && t);
  });
  const [fieldErrors, setFieldErrors] = useState<{ number?: string; token?: string }>({});

  const runSearch = async (certificateNumber: string, verificationToken = token) => {
    const missing = cocLookupErrors(certificateNumber, verificationToken);
    setFieldErrors(missing);
    if (missing.number || missing.token) {
      document.getElementById(missing.number ? 'coc-number' : 'coc-token')?.focus();
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);
    setSearched(true);
    try {
      const qs = new URLSearchParams({ q: certificateNumber.trim() });
      qs.set('token', verificationToken.trim());
      const res = await fetch(`/api/public/coc-requests?${qs.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        setResult(null);
        setError(data.error ?? 'Certificate not found.');
      } else {
        setResult(data);
      }
    } catch {
      setResult(null);
      setError('Verification service unavailable. Try again shortly.');
    } finally {
      setCheckedAt(new Date());
      setLoading(false);
    }
  };

  useEffect(() => {
    const initialQuery = searchParams.get('q');
    const initialToken = searchParams.get('token');
    // A link with only half the details still lands on the form, with the missing field flagged.
    if (initialQuery || initialToken) {
      runSearch(initialQuery ?? '', initialToken ?? '');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const now = checkedAt ?? new Date();
  const verdict = result ? cocVerdict({ status: result.status }, result.holder, now) : null;

  return (
    <div className="bg-white pt-20">
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 md:py-14">
        <VerifyPageHeader
          heading="Verify a Certificate of Conformity"
          description="Confirm a HEVACRAZ and National Ozone Unit installation compliance certificate is genuine and was approved at the time of review."
        />

        <Card className="mb-8 h-auto" padding="md">
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              runSearch(query, token);
            }}
            className="flex flex-col gap-5"
          >
            {incompleteLink && !searched && (
              <p role="status" className="rounded-md border border-[#E5E0DB] bg-[#FAFAF9] p-4 text-sm text-[#1C1917]">
                This link is incomplete. A check needs both the certificate number and its verification token. Ask
                whoever sent it for the full link, or enter the missing detail below.
              </p>
            )}
            <div>
              <label htmlFor="coc-number" className="block text-sm font-medium text-[#1C1917] mb-1.5">Certificate Number</label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#78716C]" aria-hidden="true" />
                <input
                  id="coc-number"
                  type="text"
                  required
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Certificate number, e.g. COC-XXXXXXXX"
                  autoComplete="off"
                  aria-invalid={fieldErrors.number ? true : undefined}
                  aria-describedby={fieldErrors.number ? 'coc-number-error' : undefined}
                  className={controlClass('input', { className: 'pl-12 pr-4' })}
                />
              </div>
              {fieldErrors.number && <p id="coc-number-error" role="alert" className="mt-1.5 text-sm text-red-700">{fieldErrors.number}</p>}
            </div>
            <div>
              <label htmlFor="coc-token" className="block text-sm font-medium text-[#1C1917] mb-1.5">Verification Token</label>
              <input
                id="coc-token"
                type="text"
                required
                value={token}
                onChange={(e) => setToken(e.target.value)}
                autoComplete="off"
                aria-invalid={fieldErrors.token ? true : undefined}
                aria-describedby={fieldErrors.token ? 'coc-token-help coc-token-error' : 'coc-token-help'}
                className={controlClass('input', { className: 'font-mono' })}
              />
              <p id="coc-token-help" className="mt-1.5 text-sm text-[#57534E]">
                Scanning the QR code on the certificate fills in both fields for you. To type it, copy the text after
                &ldquo;token=&rdquo; in the verification link printed on the certificate.
              </p>
              {fieldErrors.token && <p id="coc-token-error" role="alert" className="mt-1.5 text-sm text-red-700">{fieldErrors.token}</p>}
            </div>
            <Button type="submit" size="lg" fullWidth disabled={loading}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Search className="h-4 w-4" aria-hidden="true" />}
              {loading ? 'Checking...' : 'Verify'}
            </Button>
          </form>
        </Card>

        <div aria-live="polite" aria-atomic="false" className="space-y-6">
          {searched && !loading && error === NOT_FOUND && checkedAt && (
            <VerificationResult
              banner="not-found"
              summary="Not found. Check the certificate number and token, or this certificate may not be approved."
              reference={query.trim()}
              checkedAt={checkedAt}
            />
          )}
          {searched && !loading && error && error !== NOT_FOUND && (
            <p role="alert" className="rounded-lg border border-[#E5E0DB] bg-[#FAFAF9] p-5 text-[#1C1917]">{error}</p>
          )}

          {result && verdict && checkedAt && (
            <VerificationResult
              banner={bannerKindFor(verdict)}
              summary={verdict.summary}
              title={result.technicianName}
              reference={result.certificateNumber}
              checkedAt={checkedAt}
            >
              <DetailGrid
                items={[
                  ['Equipment Type', result.equipmentType],
                  ['Site Location', result.location ?? 'Not recorded'],
                  ['Sector', sectorLabel(result.sector)],
                  ['Refrigerant', result.refrigerantCode ?? 'Not recorded'],
                  ['Charge', result.chargeKg != null ? `${result.chargeKg.toLocaleString('en-GB')} kg` : 'Not recorded'],
                  ['Installation Date', formatDay(result.installationDate)],
                  ['Issued', formatDay(result.issuedDate)],
                ]}
              />
              <p className="text-sm text-[#57534E]">
                A Certificate of Conformity confirms the installation met compliance requirements at the time of review.
                It does not guarantee the equipment&apos;s condition today.
              </p>
            </VerificationResult>
          )}

          {!searched && (
            <div className="rounded-lg border border-dashed border-[#E5E0DB] p-10 text-center">
              <FileText className="mx-auto mb-3 h-8 w-8 text-[#78716C]" aria-hidden="true" />
              <p className="text-sm text-[#57534E]">Enter the certificate number and its verification token above.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function VerifyCocPage() {
  return (
    <Suspense fallback={null}>
      <VerifyCocContent />
    </Suspense>
  );
}
