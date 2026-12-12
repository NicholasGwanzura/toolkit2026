'use client';

import { useCallback, useEffect, useState } from 'react';
import { CheckCircle, ExternalLink, Info, Loader2, Search, ShieldCheck, Award } from 'lucide-react';
import { CertificateQRCode } from '@/components/CertificateQRCode';
import { Button } from '@/components/marketing/Button';
import { Card } from '@/components/marketing/Card';
import {
  DetailGrid,
  ExpiryLine,
  VerificationResult,
  VerifyPageHeader,
  bannerKindFor,
  formatDay,
} from '@/components/verify/VerificationResult';
import { SITE_URL } from '@/lib/site-url';
import { nationalCertificateVerdict } from '@/lib/national-certificate';
import {
  certificateVerdict,
  matchTechnicians,
  technicianVerdict,
  type PublicTechnicianRecord,
} from '@/lib/verification-status';
import type { CertificateRecord } from '@/types/index';

type SearchMode = 'registration' | 'name' | 'certificate';

type CertificateLookup = CertificateRecord & { holder?: { status: string; expiryDate: string } | null };

type SearchOutcome =
  | { kind: 'technicians'; matches: PublicTechnicianRecord[]; selected: PublicTechnicianRecord | null; mode: 'registration' | 'name' }
  | { kind: 'certificate'; certificate: CertificateLookup }
  | { kind: 'none'; mode: SearchMode }
  | { kind: 'error'; message: string };

/** Name search is capped on the server too. */
const MAX_NAME_RESULTS = 5;
const MIN_NAME_LENGTH = 3;

const MODES: Array<{ value: SearchMode; label: string }> = [
  { value: 'registration', label: 'Registration' },
  { value: 'name', label: 'Name' },
  { value: 'certificate', label: 'Certificate' },
];

interface InitialState {
  searchMode: SearchMode;
  searchQuery: string;
  verificationToken: string;
  /** A certificate link that carries both the number and the token is checked automatically. */
  autoCertificate: boolean;
  /** A certificate link that carries only one of the two. */
  incompleteLink: boolean;
}

function getInitialPortalState(): InitialState {
  if (typeof window === 'undefined') {
    return { searchMode: 'registration', searchQuery: '', verificationToken: '', autoCertificate: false, incompleteLink: false };
  }
  const params = new URLSearchParams(window.location.search);
  const query = params.get('q')?.trim() ?? '';
  const token = params.get('token')?.trim() ?? '';
  const mode = params.get('mode');
  // A link with a token can only be a certificate link, whatever `mode` says.
  const searchMode: SearchMode = token || mode === 'certificate' ? 'certificate' : mode === 'name' ? 'name' : 'registration';
  return {
    searchMode,
    searchQuery: query,
    verificationToken: token,
    autoCertificate: searchMode === 'certificate' && Boolean(query && token),
    incompleteLink: searchMode === 'certificate' && Boolean(query || token) && !(query && token),
  };
}

async function readError(response: Response) {
  const body = await response.json().catch(() => ({})) as { error?: string };
  if (response.status === 429) return 'Too many searches. Wait a minute and try again.';
  return body.error ?? 'Verification is unavailable right now. Try again shortly.';
}

async function runLookup(query: string, mode: SearchMode, token: string): Promise<SearchOutcome> {
  try {
    if (mode === 'certificate') {
      const params = new URLSearchParams({ q: query.trim(), token: token.trim() });
      const response = await fetch(`/api/public/certificates?${params}`);
      if (!response.ok) return { kind: 'error', message: await readError(response) };
      const [certificate] = await response.json() as CertificateLookup[];
      return certificate ? { kind: 'certificate', certificate } : { kind: 'none', mode };
    }
    const params = new URLSearchParams({ q: query.trim(), mode });
    const response = await fetch(`/api/public/technicians?${params}`);
    if (!response.ok) return { kind: 'error', message: await readError(response) };
    const matches = matchTechnicians(query, mode, await response.json() as PublicTechnicianRecord[]);
    if (matches.length === 0) return { kind: 'none', mode };
    return { kind: 'technicians', matches, selected: matches.length === 1 ? matches[0] : null, mode };
  } catch {
    return { kind: 'error', message: 'Verification is unavailable right now. Check your connection and try again.' };
  }
}

const NOT_FOUND_COPY: Record<SearchMode, string> = {
  registration: 'Not found. Check the number, or this person may not be registered.',
  name: 'Not found. Check the spelling, or this person may not be registered.',
  certificate: 'Not found. Check the certificate number and token, or this certificate may not exist.',
};

const INPUT =
  'w-full rounded-md border border-[#D6D3D1] bg-white py-3 text-base text-[#1C1917] focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[#B45309]';

interface TechnicianVerificationPortalProps {
  /** "public" is the standalone page inside the site layout; "embedded" renders inside the app shell. */
  variant?: 'public' | 'embedded';
  heading?: string;
  description?: string;
}

export default function TechnicianVerificationPortal({
  variant = 'public',
  heading = 'Verify a Technician or Certificate',
  description = 'Check that a technician is registered, by registration number or name. A HEVACRAZ / CertifyZim training certificate can also be checked by its number or QR share link.',
}: TechnicianVerificationPortalProps) {
  const [initialState] = useState(getInitialPortalState);
  const [searchQuery, setSearchQuery] = useState(initialState.searchQuery);
  const [searchMode, setSearchMode] = useState<SearchMode>(initialState.searchMode);
  const [verificationToken, setVerificationToken] = useState(initialState.verificationToken);
  const [linkMode, setLinkMode] = useState(initialState.autoCertificate);
  const [outcome, setOutcome] = useState<SearchOutcome | null>(null);
  const [checkedAt, setCheckedAt] = useState<Date | null>(null);
  const [searchedFor, setSearchedFor] = useState('');
  const [isSearching, setIsSearching] = useState(initialState.autoCertificate);
  const [fieldErrors, setFieldErrors] = useState<{ query?: string; token?: string }>({});

  const isPublic = variant === 'public';

  // Certificate records are fetched only for an exact number + secret token. Never
  // download the full issued-certificate registry into a public browser.
  const search = useCallback(async (query: string, mode: SearchMode, token: string) => {
    setIsSearching(true);
    setOutcome(null);
    const next = await runLookup(query, mode, token);
    setSearchedFor(query.trim());
    setCheckedAt(new Date());
    setOutcome(next);
    setIsSearching(false);
  }, []);

  useEffect(() => {
    if (initialState.autoCertificate) {
      void search(initialState.searchQuery, 'certificate', initialState.verificationToken);
    } else if (initialState.searchQuery && !initialState.incompleteLink && initialState.searchMode !== 'certificate') {
      void search(initialState.searchQuery, initialState.searchMode, '');
    }
  }, [initialState, search]);

  const handleSearch = (event: React.FormEvent) => {
    event.preventDefault();
    const errors: { query?: string; token?: string } = {};
    if (!searchQuery.trim()) {
      errors.query = searchMode === 'name' ? 'Enter a technician name.' : searchMode === 'registration' ? 'Enter a registration number.' : 'Enter the certificate number.';
    } else if (searchMode === 'name' && searchQuery.trim().length < MIN_NAME_LENGTH) {
      errors.query = `Enter at least ${MIN_NAME_LENGTH} characters of the name.`;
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

  const switchMode = (mode: SearchMode) => {
    setSearchMode(mode);
    setOutcome(null);
    setFieldErrors({});
  };

  const queryLabel =
    searchMode === 'registration' ? 'Registration Number' : searchMode === 'name' ? 'Technician Name' : 'Certificate Number';

  const technician = outcome?.kind === 'technicians' ? outcome.selected : null;
  const certificate = outcome?.kind === 'certificate' ? outcome.certificate : null;
  const now = checkedAt ?? new Date();
  const certificateLink = certificate
    ? `${typeof window === 'undefined' ? SITE_URL : window.location.origin}/verify-technician?mode=certificate&q=${encodeURIComponent(certificate.certificateNumber)}&token=${certificate.verificationToken}`
    : '';

  const technicianVerdictFor = technician ? technicianVerdict(technician, now) : null;
  const certificateVerdictFor = certificate
    ? certificate.kind
      ? nationalCertificateVerdict(
          { kind: certificate.kind, expiresAt: certificate.expiryDate, revokedAt: certificate.revokedAt, revokedReason: certificate.revokedReason, supersededAt: certificate.status === 'superseded' ? certificate.issueDate : null },
          certificate.holder,
          now,
        )
      : certificateVerdict(certificate, certificate.holder, now)
    : null;

  return (
    <div className={isPublic ? 'bg-white pt-20' : undefined}>
      <div className={isPublic ? 'mx-auto max-w-3xl px-4 py-10 sm:px-6 md:py-14' : 'mx-auto max-w-3xl'}>
        <VerifyPageHeader heading={heading} description={description} centered={isPublic} compact={!isPublic} />

        {linkMode ? (
          <Card className="mb-8 h-auto" padding="md">
            <p className="text-sm text-[#57534E]">
              {isSearching ? 'Checking the certificate from your link...' : 'Certificate checked from your link.'}
            </p>
            <div className="mt-4">
              <Button
                variant="secondary"
                onClick={() => {
                  setLinkMode(false);
                  setOutcome(null);
                  setSearchQuery('');
                  setVerificationToken('');
                }}
              >
                Check Another Certificate
              </Button>
            </div>
          </Card>
        ) : (
          <Card className="mb-8 h-auto" padding="md">
            <form onSubmit={handleSearch} noValidate>
              <div className="flex flex-col gap-5">
                {initialState.incompleteLink && !outcome && (
                  <p role="status" className="rounded-md border border-[#E5E0DB] bg-[#FAFAF9] p-4 text-sm text-[#1C1917]">
                    This link is incomplete. A certificate check needs both the certificate number and its verification
                    token. Ask whoever sent it for the full link, or enter the missing detail below.
                  </p>
                )}

                <div
                  className="grid grid-cols-3 gap-1 rounded-lg bg-[#F5F5F4] p-1"
                  role="group"
                  aria-label="Search by"
                >
                  {MODES.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={searchMode === option.value}
                      onClick={() => switchMode(option.value)}
                      className={`min-h-11 rounded-md px-2 text-center text-sm font-semibold leading-tight transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309] ${
                        searchMode === option.value ? 'bg-[#1C1917] text-white shadow-sm' : 'text-[#57534E] hover:bg-white'
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>

                <div>
                  <label htmlFor="verify-query" className="mb-2 block text-sm font-medium text-[#1C1917]">{queryLabel}</label>
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#78716C]" aria-hidden="true" />
                    <input
                      id="verify-query"
                      type="text"
                      value={searchQuery}
                      onChange={(event) => setSearchQuery(event.target.value)}
                      aria-invalid={fieldErrors.query ? true : undefined}
                      aria-describedby={fieldErrors.query ? 'verify-query-error verify-help' : 'verify-help'}
                      autoComplete="off"
                      placeholder={
                        searchMode === 'registration'
                          ? 'Enter registration number (e.g. ZIM/TECH/2023/001)'
                          : searchMode === 'name'
                            ? 'Enter technician name'
                            : 'Enter certificate number'
                      }
                      className={`${INPUT} pl-12 pr-4`}
                    />
                  </div>
                  {fieldErrors.query && <p id="verify-query-error" role="alert" className="mt-1.5 text-sm text-red-700">{fieldErrors.query}</p>}
                </div>

                {searchMode === 'certificate' && (
                  <div>
                    <label htmlFor="verify-token" className="mb-2 block text-sm font-medium text-[#1C1917]">Verification Token</label>
                    <input
                      id="verify-token"
                      type="text"
                      value={verificationToken}
                      onChange={(event) => setVerificationToken(event.target.value)}
                      aria-invalid={fieldErrors.token ? true : undefined}
                      aria-describedby={fieldErrors.token ? 'verify-token-error' : undefined}
                      autoComplete="off"
                      className={`${INPUT} px-4 font-mono`}
                    />
                    {fieldErrors.token && <p id="verify-token-error" role="alert" className="mt-1.5 text-sm text-red-700">{fieldErrors.token}</p>}
                  </div>
                )}

                <Button type="submit" size="lg" fullWidth disabled={isSearching}>
                  {isSearching ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Search className="h-4 w-4" aria-hidden="true" />}
                  {isSearching ? 'Checking...' : 'Check'}
                </Button>
              </div>
            </form>

            <p id="verify-help" className="mt-5 border-t border-[#E5E0DB] pt-5 text-sm text-[#57534E]">
              {searchMode === 'certificate'
                ? 'Certificate and ID card checks need the exact number and its verification token. Both are in the QR code and share link printed on the document.'
                : searchMode === 'name'
                  ? `Type at least ${MIN_NAME_LENGTH} characters of a first or last name. At most ${MAX_NAME_RESULTS} people are shown, so use the registration number if there are many matches.`
                  : 'Enter the full registration number exactly as printed on the technician’s card or certificate. Capital letters and spacing do not matter.'}
            </p>
          </Card>
        )}

        <div aria-live="polite" aria-atomic="false" className="space-y-6">
          {outcome?.kind === 'error' && checkedAt && (
            <p role="alert" className="rounded-lg border border-[#E5E0DB] bg-[#FAFAF9] p-5 text-[#1C1917]">{outcome.message}</p>
          )}

          {outcome?.kind === 'none' && checkedAt && (
            <VerificationResult
              banner="not-found"
              summary={NOT_FOUND_COPY[outcome.mode]}
              reference={searchedFor}
              checkedAt={checkedAt}
              actions={
                outcome.mode === 'registration' ? (
                  <Button variant="secondary" onClick={() => switchMode('name')}>
                    <Search className="h-4 w-4" aria-hidden="true" />
                    Search by Name Instead
                  </Button>
                ) : undefined
              }
            />
          )}

          {outcome?.kind === 'technicians' && outcome.matches.length > 1 && (
            <Card className="h-auto" padding="md" as="section">
              <h2 className="font-semibold text-[#1C1917]">{outcome.matches.length} technicians match. Choose the right one.</h2>
              {outcome.matches.length >= MAX_NAME_RESULTS && (
                <p className="mt-1 text-sm text-[#57534E]">Only the first {MAX_NAME_RESULTS} are shown. Type more of the name, or search by registration number.</p>
              )}
              <ul className="mt-3 divide-y divide-[#E5E0DB]">
                {outcome.matches.map((match) => {
                  const standing = technicianVerdict(match, now);
                  return (
                    <li key={match.id}>
                      <button
                        type="button"
                        aria-pressed={outcome.selected?.id === match.id}
                        onClick={() => setOutcome({ ...outcome, selected: match })}
                        className={`flex min-h-11 w-full flex-col gap-1 px-3 py-3 text-left hover:bg-[#FAFAF9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309] sm:flex-row sm:items-center sm:justify-between ${outcome.selected?.id === match.id ? 'bg-[#FFF7ED]' : ''}`}
                      >
                        <span>
                          <span className="block font-semibold text-[#1C1917]">{match.name}</span>
                          <span className="block text-sm text-[#57534E]">{match.registrationNumber} · {match.province}</span>
                        </span>
                        <span className="text-sm font-semibold text-[#1C1917]">{standing.verified ? 'Valid' : standing.label}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </Card>
          )}

          {technician && technicianVerdictFor && checkedAt && (
            <VerificationResult
              key={technician.id}
              banner={bannerKindFor(technicianVerdictFor)}
              summary={technicianVerdictFor.summary}
              title={technician.name}
              reference={technician.registrationNumber}
              checkedAt={checkedAt}
            >
              <DetailGrid
                items={[
                  ['Province', technician.province || 'Not recorded'],
                  ['Registration Status', technician.status.charAt(0).toUpperCase() + technician.status.slice(1)],
                  ['Registration Expiry', <ExpiryLine key="exp" value={technician.expiryDate} now={now} />],
                ]}
              />
              <div>
                <h3 className="text-sm font-semibold uppercase tracking-wider text-[#57534E]">Licence Classes Held</h3>
                {technician.licenceClasses.length > 0 ? (
                  <ul className="mt-2 flex flex-wrap gap-2">
                    {technician.licenceClasses.map((name) => (
                      <li key={name} className="rounded-md border border-[#E5E0DB] bg-[#FAFAF9] px-3 py-1.5 text-sm font-medium text-[#1C1917]">{name}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-sm text-[#57534E]">No licence classes are recorded.</p>
                )}
              </div>
              <p className="text-sm text-[#57534E]">
                This checks the registry only. To check a training certificate, use the Certificate tab with its number and token.
              </p>
            </VerificationResult>
          )}

          {certificate && certificateVerdictFor && checkedAt && (
            <VerificationResult
              key={certificate.id}
              banner={bannerKindFor(certificateVerdictFor)}
              summary={certificateVerdictFor.summary}
              title={certificate.technicianName}
              reference={certificate.certificateNumber}
              checkedAt={checkedAt}
            >
              <DetailGrid
                items={[
                  ['Certificate', certificate.certificateType],
                  ...(certificate.registrationNumber ? ([['Registration Number', certificate.registrationNumber]] as Array<[string, string]>) : []),
                  ['Issuing Body', certificate.issuingBody],
                  ['Issued', formatDay(certificate.issueDate)],
                  ['Expiry', <ExpiryLine key="exp" value={certificate.expiryDate} now={now} />],
                  ...(certificate.status === 'revoked'
                    ? ([['Revoked', `${formatDay(certificate.revokedAt)}${certificate.revokedReason ? `: ${certificate.revokedReason}` : ''}`]] as Array<[string, string]>)
                    : []),
                ]}
              />
              {certificate.licenceClasses && certificate.licenceClasses.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold uppercase tracking-wider text-[#57534E]">Licence Classes</h3>
                  <ul className="mt-2 flex flex-wrap gap-2">
                    {certificate.licenceClasses.map((name) => (
                      <li key={name} className="rounded-md border border-[#E5E0DB] bg-[#FAFAF9] px-3 py-1.5 text-sm font-medium text-[#1C1917]">{name}</li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="grid gap-4 print:hidden sm:grid-cols-[auto_1fr] sm:items-start">
                <CertificateQRCode value={certificateLink} title="Shareable Verification QR" />
                <div className="rounded-lg border border-[#E5E0DB] bg-[#FAFAF9] p-4">
                  <p className="text-sm font-semibold text-[#1C1917]">Shareable link</p>
                  <a
                    href={certificateLink}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[#B45309] underline-offset-4 hover:underline"
                  >
                    Open Shareable Link
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </VerificationResult>
          )}
        </div>

        <Card tone="dark" padding="lg" className="mt-12 h-auto" as="section">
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
        </Card>
      </div>
    </div>
  );
}
