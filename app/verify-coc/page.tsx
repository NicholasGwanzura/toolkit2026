'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Search, ShieldCheck, XCircle, FileText, Loader2 } from 'lucide-react';
import { cocLookupErrors } from '@/lib/verification-status';

interface PublicCocVerification {
  certificateNumber: string;
  technicianName: string;
  equipmentType: string;
  installationDate: string;
  status: string;
  issuedDate: string | null;
}

function formatDate(value: string | null) {
  if (!value) return 'Not available';
  return new Intl.DateTimeFormat('en-ZW', { dateStyle: 'medium' }).format(new Date(value));
}

function VerifyCocContent() {
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [token, setToken] = useState(searchParams.get('token') ?? '');
  const [result, setResult] = useState<PublicCocVerification | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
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

  return (
    <div className="min-h-screen bg-white">
      <section className="pt-28 sm:pt-32 pb-14">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="text-[#B45309] text-xs font-semibold tracking-[0.24em] uppercase mb-3">Public Verification</p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight" style={{ color: '#1C1917' }}>
            Verify a Certificate of Conformity
          </h1>
          <p className="mt-4 text-gray-600 leading-relaxed">
            Confirm a HEVACRAZ/NOU-issued installation compliance certificate is genuine and currently approved.
          </p>

          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              runSearch(query, token);
            }}
            className="mt-8 space-y-4 text-left"
          >
            <div>
              <label htmlFor="coc-number" className="mb-2 block text-sm font-medium text-[#1C1917]">Certificate number (required)</label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]" aria-hidden="true" />
                <input
                  id="coc-number"
                  type="text"
                  required
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Certificate number, e.g. COC-XXXXXXXX"
                  aria-invalid={fieldErrors.number ? true : undefined}
                  aria-describedby={fieldErrors.number ? 'coc-number-error' : undefined}
                  className="w-full rounded-lg border border-[#D6D3D1] py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#B45309] focus:border-transparent pl-10 pr-4"
                />
              </div>
              {fieldErrors.number && <p id="coc-number-error" role="alert" className="mt-1.5 text-sm text-red-700">{fieldErrors.number}</p>}
            </div>
            <div>
              <label htmlFor="coc-token" className="mb-2 block text-sm font-medium text-[#1C1917]">Verification token (required)</label>
              <input
                id="coc-token"
                type="text"
                required
                value={token}
                onChange={(e) => setToken(e.target.value)}
                aria-label="Verification token"
                aria-invalid={fieldErrors.token ? true : undefined}
                aria-describedby={fieldErrors.token ? 'coc-token-help coc-token-error' : 'coc-token-help'}
                className="w-full rounded-lg border border-[#D6D3D1] py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#B45309] focus:border-transparent px-4 font-mono"
              />
              <p id="coc-token-help" className="mt-1.5 text-sm text-[#57534E]">
                Scanning the QR code on the certificate fills in both fields for you. To type it, copy the text after
                &ldquo;token=&rdquo; in the verification link printed on the certificate.
              </p>
              {fieldErrors.token && <p id="coc-token-error" role="alert" className="mt-1.5 text-sm text-red-700">{fieldErrors.token}</p>}
            </div>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#B45309] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#92400E] disabled:opacity-50"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              Verify
            </button>
          </form>
        </div>
      </section>

      <section className="pb-20">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
          {searched && !loading && error && (
            <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-6 text-center">
              <XCircle className="mx-auto mb-3 h-8 w-8 text-rose-500" />
              <p className="font-semibold text-rose-800">{error}</p>
              <p className="mt-1 text-sm text-rose-700">
                Only approved certificates can be verified here. Check the certificate number and try again.
              </p>
            </div>
          )}

          {result && (
            <div className="overflow-hidden rounded-lg border border-emerald-200 bg-white shadow-sm">
              <div className="flex items-center gap-3 border-b border-emerald-100 bg-emerald-50 px-6 py-4">
                <ShieldCheck className="h-6 w-6 text-emerald-600" />
                <div>
                  <p className="font-bold text-emerald-900">Valid, Approved Certificate</p>
                  <p className="text-xs text-emerald-700">Issued by HEVACRAZ / National Ozone Unit Zimbabwe</p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-6 text-sm">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-600">Certificate Number</p>
                  <p className="mt-1 font-mono font-semibold text-gray-900">{result.certificateNumber}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-600">Technician</p>
                  <p className="mt-1 font-medium text-gray-900">{result.technicianName}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-600">Equipment Type</p>
                  <p className="mt-1 font-medium text-gray-900">{result.equipmentType}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-600">Installation Date</p>
                  <p className="mt-1 font-medium text-gray-900">{formatDate(result.installationDate)}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-600">Issued</p>
                  <p className="mt-1 font-medium text-gray-900">{formatDate(result.issuedDate)}</p>
                </div>
              </div>
            </div>
          )}

          {!searched && (
            <div className="rounded-lg border border-dashed border-gray-200 p-10 text-center">
              <FileText className="mx-auto mb-3 h-8 w-8 text-gray-200" />
              <p className="text-sm text-gray-600">Enter the certificate number and its verification token above.</p>
            </div>
          )}
        </div>
      </section>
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
