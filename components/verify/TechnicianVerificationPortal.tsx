'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Award,
  Calendar,
  CheckCircle,
  ExternalLink,
  Info,
  MapPin,
  Search,
  ShieldCheck,
  User,
  XCircle,
} from 'lucide-react';
import { CertificateQRCode } from '@/components/CertificateQRCode';
import { SITE_URL } from '@/lib/site-url';
import { certificateVerdict, matchTechnicians, technicianVerdict, type VerdictTone } from '@/lib/verification-status';
import type { CertificateRecord, Technician } from '@/types/index';

type SearchMode = 'registration' | 'name' | 'certificate';

type CertificateLookup = CertificateRecord & { holder?: { status: string; expiryDate: string } | null };

type SearchOutcome =
  | { kind: 'technicians'; matches: Technician[]; selected: Technician | null }
  | { kind: 'certificate'; certificate: CertificateLookup }
  | { kind: 'none' }
  | { kind: 'error'; message: string };

/** The public API returns at most this many name matches. */
const MAX_RESULTS = 20;

const VERDICT_STYLES: Record<VerdictTone, { badge: string; panel: string; Icon: typeof CheckCircle }> = {
  verified: { badge: 'bg-[#3F6B3F] text-white', panel: 'border-emerald-200 bg-emerald-50 text-emerald-900', Icon: CheckCircle },
  warning: { badge: 'bg-[#92400E] text-white', panel: 'border-amber-200 bg-amber-50 text-amber-900', Icon: AlertCircle },
  invalid: { badge: 'bg-[#B91C1C] text-white', panel: 'border-red-200 bg-red-50 text-red-900', Icon: XCircle },
};

function formatDate(value?: string) {
  if (!value || Number.isNaN(new Date(value).getTime())) return 'Not available';
  return new Intl.DateTimeFormat('en-ZW', { dateStyle: 'medium' }).format(new Date(value));
}

function getInitialPortalState() {
  if (typeof window === 'undefined') {
    return { searchMode: 'registration' as SearchMode, searchQuery: '', verificationToken: '' };
  }

  const params = new URLSearchParams(window.location.search);
  const mode = params.get('mode');
  const searchMode: SearchMode =
    mode === 'name' || mode === 'certificate' || mode === 'registration' ? mode : 'registration';

  return {
    searchMode,
    searchQuery: params.get('q') ?? '',
    verificationToken: params.get('token') ?? '',
  };
}

async function readError(response: Response) {
  const body = await response.json().catch(() => ({})) as { error?: string };
  return body.error ?? 'Verification is unavailable right now. Try again shortly.';
}

async function runLookup(query: string, mode: SearchMode, token: string): Promise<SearchOutcome> {
  try {
    if (mode === 'certificate') {
      const params = new URLSearchParams({ q: query.trim(), token: token.trim() });
      const response = await fetch(`/api/public/certificates?${params}`);
      if (!response.ok) return { kind: 'error', message: await readError(response) };
      const [certificate] = await response.json() as CertificateLookup[];
      return certificate ? { kind: 'certificate', certificate } : { kind: 'none' };
    }
    const response = await fetch(`/api/public/technicians?q=${encodeURIComponent(query.trim())}`);
    if (!response.ok) return { kind: 'error', message: await readError(response) };
    const matches = matchTechnicians(query, mode, await response.json() as Technician[]);
    if (matches.length === 0) return { kind: 'none' };
    return { kind: 'technicians', matches, selected: matches.length === 1 ? matches[0] : null };
  } catch {
    return { kind: 'error', message: 'Verification is unavailable right now. Check your connection and try again.' };
  }
}

function VerdictBadge({ tone, label }: { tone: VerdictTone; label: string }) {
  const { badge, Icon } = VERDICT_STYLES[tone];
  return (
    <span className={`inline-flex w-fit items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-semibold ${badge}`}>
      <Icon className="h-4 w-4" aria-hidden="true" />
      {label}
    </span>
  );
}

interface TechnicianVerificationPortalProps {
  /** "public" is the standalone page inside the site layout; "embedded" renders inside the app shell. */
  variant?: 'public' | 'embedded';
  heading?: string;
  description?: string;
}

export default function TechnicianVerificationPortal({
  variant = 'public',
  heading = 'Public Verification Portal',
  description = 'Check that a technician is registered, by registration number or name. A HEVACRAZ / CertifyZim training certificate can also be checked by its number or QR share link.',
}: TechnicianVerificationPortalProps) {
  const [initialState] = useState(getInitialPortalState);
  const [searchQuery, setSearchQuery] = useState(initialState.searchQuery);
  const [searchMode, setSearchMode] = useState<SearchMode>(initialState.searchMode);
  const [verificationToken, setVerificationToken] = useState(initialState.verificationToken);
  const [outcome, setOutcome] = useState<SearchOutcome | null>(null);
  const [searchedFor, setSearchedFor] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ query?: string; token?: string }>({});

  const isPublic = variant === 'public';

  // Certificate records are fetched only for an exact number + secret token. Never
  // download the full issued-certificate registry into a public browser.
  const search = useCallback(async (query: string, mode: SearchMode, token: string) => {
    setIsSearching(true);
    setOutcome(null);
    const next = await runLookup(query, mode, token);
    setSearchedFor(query.trim());
    setOutcome(next);
    setIsSearching(false);
  }, []);

  useEffect(() => {
    const { searchQuery: query, searchMode: mode, verificationToken: token } = initialState;
    if (query && (mode !== 'certificate' || token)) void search(query, mode, token);
  }, [initialState, search]);

  const handleSearch = (event: React.FormEvent) => {
    event.preventDefault();
    const errors: { query?: string; token?: string } = {};
    if (!searchQuery.trim()) {
      errors.query = searchMode === 'name' ? 'Enter a technician name.' : searchMode === 'registration' ? 'Enter a registration number.' : 'Enter the certificate number.';
    }
    if (searchMode === 'certificate' && !verificationToken.trim()) {
      errors.token = 'Enter the verification token from the certificate link or QR code.';
    }
    setFieldErrors(errors);
    if (errors.query || errors.token) {
      document.getElementById(errors.query ? 'verify-query' : 'verify-token')?.focus();
      return;
    }
    void search(searchQuery, searchMode, verificationToken);
  };

  const queryLabel =
    searchMode === 'registration' ? 'Registration number' : searchMode === 'name' ? 'Technician name' : 'Certificate number';

  const technician = outcome?.kind === 'technicians' ? outcome.selected : null;
  const certificate = outcome?.kind === 'certificate' ? outcome.certificate : null;
  const verdict = certificate
    ? certificateVerdict(certificate, certificate.holder)
    : technician
      ? technicianVerdict(technician)
      : null;
  const certificateLink = certificate
    ? `${typeof window === 'undefined' ? SITE_URL : window.location.origin}/verify-technician?mode=certificate&q=${encodeURIComponent(certificate.certificateNumber)}&token=${certificate.verificationToken}`
    : '';

  return (
    <div className={isPublic ? 'bg-white pt-20' : undefined}>
      <div className={isPublic ? 'mx-auto max-w-5xl px-3 py-8 sm:px-4 md:px-6 md:py-14' : 'mx-auto max-w-5xl'}>
        <div className={isPublic ? 'mb-10 text-center' : 'mb-8'}>
          <div className={`mb-6 flex h-16 w-16 items-center justify-center rounded-xl bg-[#B45309] ${isPublic ? 'mx-auto' : ''}`}>
            <ShieldCheck className="h-8 w-8 text-white" aria-hidden="true" />
          </div>
          <h1 className={`mb-4 font-bold text-[#1C1917] ${isPublic ? 'text-4xl' : 'text-2xl'}`}>{heading}</h1>
          <p className={`text-[#57534E] ${isPublic ? 'mx-auto max-w-3xl text-lg' : 'max-w-3xl text-sm'}`}>
            {description}
          </p>
        </div>

        <div className="rounded-xl mb-8 border border-[#E7E5E4] bg-white p-5 shadow-sm sm:p-8">
          <div className="mb-4 flex items-center gap-2">
            <User className="h-5 w-5 text-[#B45309]" aria-hidden="true" />
            <h2 className="font-semibold uppercase text-[#1C1917]">Verify a technician</h2>
          </div>

          <form onSubmit={handleSearch} noValidate>
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap gap-1 rounded-lg border border-[#E7E5E4] p-1" role="group" aria-label="Search by">
                {([
                  { value: 'registration', label: 'By Registration' },
                  { value: 'name', label: 'By Name' },
                  { value: 'certificate', label: 'By Certificate' },
                ] as const).map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={searchMode === option.value}
                    onClick={() => {
                      setSearchMode(option.value);
                      setOutcome(null);
                      setFieldErrors({});
                    }}
                    className={`min-h-11 rounded-lg px-4 text-sm font-semibold transition-colors ${
                      searchMode === option.value ? 'bg-[#1C1917] text-white' : 'text-[#57534E] hover:bg-[#FAFAF9]'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-col gap-4 md:flex-row md:items-start">
                <div className="flex-1">
                  <label htmlFor="verify-query" className="mb-2 block text-sm font-medium text-[#1C1917]">{queryLabel}</label>
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#78716C]" aria-hidden="true" />
                    <input
                      id="verify-query"
                      type="text"
                      value={searchQuery}
                      onChange={(event) => setSearchQuery(event.target.value)}
                      aria-invalid={fieldErrors.query ? true : undefined}
                      aria-describedby={fieldErrors.query ? 'verify-query-error' : undefined}
                      placeholder={
                        searchMode === 'registration'
                          ? 'Enter registration number (e.g. ZIM/TECH/2023/001)'
                          : searchMode === 'name'
                            ? 'Enter technician name'
                            : 'Enter certificate number'
                      }
                      className="w-full rounded-lg border border-[#D6D3D1] py-3 pl-12 pr-4 text-base focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[#B45309]"
                    />
                  </div>
                  {fieldErrors.query && <p id="verify-query-error" role="alert" className="mt-1.5 text-sm text-red-700">{fieldErrors.query}</p>}
                </div>
                {searchMode === 'certificate' && (
                  <div className="md:w-72">
                    <label htmlFor="verify-token" className="mb-2 block text-sm font-medium text-[#1C1917]">Verification token</label>
                    <input
                      id="verify-token"
                      type="text"
                      value={verificationToken}
                      onChange={(event) => setVerificationToken(event.target.value)}
                      aria-invalid={fieldErrors.token ? true : undefined}
                      aria-describedby={fieldErrors.token ? 'verify-token-error' : undefined}
                      className="w-full rounded-lg border border-[#D6D3D1] px-4 py-3 font-mono focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[#B45309]"
                    />
                    {fieldErrors.token && <p id="verify-token-error" role="alert" className="mt-1.5 text-sm text-red-700">{fieldErrors.token}</p>}
                  </div>
                )}
                <button
                  type="submit"
                  disabled={isSearching}
                  className="rounded-lg bg-[#B45309] px-8 py-3 font-semibold text-white transition-colors hover:bg-[#92400E] disabled:opacity-50 md:mt-7"
                >
                  {isSearching ? 'Searching...' : 'Search'}
                </button>
              </div>
            </div>
          </form>

          <p className="mt-6 border-t border-[#E7E5E4] pt-6 text-sm text-[#57534E]">
            {searchMode === 'certificate'
              ? 'Certificate lookups need the exact certificate number and its verification token. Both are in the certificate\u2019s share link and QR code.'
              : 'Search the live registry by an exact registration number or the beginning of a technician name.'}
          </p>
        </div>

        <div aria-live="polite">
          {outcome?.kind === 'error' && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center text-red-800">{outcome.message}</div>
          )}

          {outcome?.kind === 'none' && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-8 text-center">
              <AlertCircle className="mx-auto mb-4 h-16 w-16 text-red-500" aria-hidden="true" />
              <h3 className="mb-2 text-2xl font-bold text-red-800">No Match Found</h3>
              <p className="text-[#44403C]">
                We couldn&apos;t find a technician or certificate matching <strong>{searchedFor}</strong>. Check it and try
                again.
              </p>
            </div>
          )}

          {outcome?.kind === 'technicians' && outcome.matches.length > 1 && (
            <div className="mb-6 rounded-xl border border-[#E7E5E4] bg-white p-5">
              <h3 className="font-semibold text-[#1C1917]">{outcome.matches.length} technicians match. Choose the right one.</h3>
              {outcome.matches.length >= MAX_RESULTS && (
                <p className="mt-1 text-sm text-[#57534E]">Only the first {MAX_RESULTS} are shown. Type more of the name, or search by registration number.</p>
              )}
              <ul className="mt-3 divide-y divide-[#E7E5E4]">
                {outcome.matches.map((match) => {
                  const standing = technicianVerdict(match);
                  return (
                    <li key={match.id}>
                      <button
                        type="button"
                        aria-pressed={outcome.selected?.id === match.id}
                        onClick={() => setOutcome({ ...outcome, selected: match })}
                        className={`flex w-full flex-col gap-2 px-3 py-3 text-left hover:bg-[#FAFAF9] sm:flex-row sm:items-center sm:justify-between ${outcome.selected?.id === match.id ? 'bg-[#FFF7ED]' : ''}`}
                      >
                        <span>
                          <span className="block font-semibold text-[#1C1917]">{match.name}</span>
                          <span className="block text-sm text-[#57534E]">{match.registrationNumber} · {match.province || match.region}</span>
                        </span>
                        <VerdictBadge tone={standing.tone} label={standing.label} />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {verdict && (
            <div className="overflow-hidden rounded-xl border border-[#E7E5E4] bg-white shadow-sm">
              <div className="bg-[#1C1917] px-5 py-6 sm:px-8">
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                  <div>
                    <h3 className="text-2xl font-bold text-white">{technician?.name ?? certificate?.technicianName}</h3>
                    <p className="font-mono text-stone-300">
                      {certificate?.certificateNumber ?? technician?.registrationNumber}
                    </p>
                  </div>
                  <VerdictBadge tone={verdict.tone} label={verdict.label} />
                </div>
              </div>

              <p className={`border-b px-5 py-4 text-sm font-semibold sm:px-8 ${VERDICT_STYLES[verdict.tone].panel}`}>
                {verdict.summary}
              </p>

              {technician && (
                <div className="space-y-4 p-5 sm:p-8">
                  <h4 className="border-b pb-2 text-lg font-semibold text-[#1C1917]">Technician Details</h4>
                  <div className="grid gap-3 md:grid-cols-2">
                    <div className="flex items-center gap-3">
                      <MapPin className="h-5 w-5 text-[#78716C]" aria-hidden="true" />
                      <span className="text-[#44403C]">{technician.region}, Zimbabwe</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <Award className="h-5 w-5 text-[#78716C]" aria-hidden="true" />
                      <span className="text-[#44403C]">{technician.specialization}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <Calendar className="h-5 w-5 text-[#78716C]" aria-hidden="true" />
                      <span className="text-[#44403C]">Registration expiry: {formatDate(technician.expiryDate)}</span>
                    </div>
                  </div>
                  <p className="text-sm text-[#57534E]">
                    This checks the registry only. To check a training certificate, search &ldquo;By Certificate&rdquo; with its number and token.
                  </p>
                </div>
              )}

              {certificate && (
                <div className="grid gap-6 p-5 sm:p-8 lg:grid-cols-[1.15fr_0.85fr]">
                  <div className="space-y-4">
                    <h4 className="border-b pb-2 text-lg font-semibold text-[#1C1917]">Certificate Details</h4>
                    <dl className="grid gap-3 md:grid-cols-2">
                      {[
                        ['Certificate', certificate.certificateType],
                        ['Issuing body', certificate.issuingBody],
                        ['Issued', formatDate(certificate.issueDate)],
                        ['Expiry', formatDate(certificate.expiryDate)],
                      ].map(([label, value]) => (
                        <div key={label} className="rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] p-4">
                          <dt className="text-xs font-semibold uppercase tracking-[0.2em] text-[#57534E]">{label}</dt>
                          <dd className="mt-2 font-semibold text-[#1C1917]">{value}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>

                  <div className="space-y-4">
                    <CertificateQRCode value={certificateLink} title="Shareable Verification QR" />
                    <div className="rounded-lg border border-[#E7E5E4] bg-[#FAFAF9] p-5">
                      <p className="text-sm font-semibold text-[#1C1917]">Verification token</p>
                      <p className="mt-2 break-all font-mono text-sm text-[#57534E]">{certificate.verificationToken}</p>
                      <a
                        href={certificateLink}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#B45309] transition hover:text-[#92400E]"
                      >
                        Open shareable link
                        <ExternalLink className="h-4 w-4" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="mt-12 rounded-xl bg-[#1C1917] p-6 text-white sm:p-8">
          <div className="mb-6 flex items-center gap-3">
            <Info className="h-6 w-6 text-[#f5b66b]" aria-hidden="true" />
            <h2 className="text-2xl font-bold">Why Verification Matters</h2>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {[
              { Icon: ShieldCheck, title: 'Consumer Protection', body: 'Check that your technician is listed in the national registry and carries the right credentials for the job.' },
              { Icon: Award, title: 'Certificate Integrity', body: 'QR-backed verification helps confirm issued certificates and expiry dates before site work.' },
              { Icon: CheckCircle, title: 'Compliance Confidence', body: 'Verified technicians and valid certificates reduce installation risk and strengthen audit-readiness for clients.' },
            ].map(({ Icon, title, body }) => (
              <div key={title} className="space-y-2">
                <div className="w-fit rounded-lg bg-white/10 p-3">
                  <Icon className="h-6 w-6 text-[#f5b66b]" aria-hidden="true" />
                </div>
                <h3 className="font-semibold">{title}</h3>
                <p className="text-sm text-stone-300">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
