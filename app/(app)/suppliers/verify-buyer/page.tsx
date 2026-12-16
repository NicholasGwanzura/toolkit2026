'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { verifyTechnician, type VerifyTechnicianResult } from '@/lib/api';
import type { VerificationMethod } from '@/lib/platformStore';
import { refusalReason } from '@/lib/buyer-verification';
import type { Technician } from '@/types/index';
import { DashboardHeader, Notice, Panel, PanelLoading, StatusPill, type PillTone } from '@/components/dashboard/DashboardCard';
import { Tabs } from '@/components/ui/Tabs';
import { Steps } from '@/components/ui/Steps';
import { DetailList } from '@/components/ui/DetailList';
import { DetailGrid, VerificationResult, type BannerKind } from '@/components/verify/VerificationResult';
import { BTN_PRIMARY, BTN_SECONDARY, HINT, INPUT, LABEL } from '@/components/supplier/styles';

type LookupTab = 'reg_number' | 'name';

const STEPS = [
    { id: 'find', label: 'Find Technician', hint: 'By registration number or name' },
    { id: 'check', label: 'Check Result', hint: 'Is the registration active?' },
    { id: 'sale', label: 'Record Sale', hint: 'Log the sale in your ledger' },
];

const TABS: { id: LookupTab; label: string }[] = [
    { id: 'reg_number', label: 'Registration Number' },
    { id: 'name', label: 'Name' },
];

const CERT_TONE: Record<string, PillTone> = { valid: 'ok', expired: 'danger' };

function bannerFor(data: VerifyTechnicianResult): BannerKind {
    switch (data.result) {
        case 'valid': return 'valid';
        case 'expired': return 'expired';
        case 'revoked': return 'suspended';
        case 'not_found': return 'not-found';
        default: return 'not-verified';
    }
}

function BuyerResult({ data, query, checkedAt }: { data: VerifyTechnicianResult; query: string; checkedAt: Date }) {
    const { technician: tech, result } = data;
    const summary = result === 'valid'
        ? `Registered and active. Sale authorised${tech ? ` for ${tech.name}` : ''}.`
        : `Do not sell. ${refusalReason(result, tech?.status)}`;

    return (
        <VerificationResult
            banner={bannerFor(data)}
            summary={summary}
            title={tech?.name}
            reference={tech?.registrationNumber ?? query}
            checkedAt={checkedAt}
        >
            {tech && (
                <>
                    <DetailGrid
                        items={[
                            ['Registration Status', <span key="s" className="capitalize">{tech.status}</span>],
                            ['Region / Province', [...new Set([tech.region, tech.province].filter(Boolean))].join(' / ') || 'Not available'],
                            ['Registered', tech.registrationDate],
                            ['Expiry', tech.expiryDate],
                            ...(tech.employer ? [['Employer', tech.employer] as [string, string]] : []),
                            ['RAC Sub-Sector', <span key="r" className="capitalize">{tech.specialization}</span>],
                        ]}
                    />
                    {tech.certifications.length > 0 && (
                        <div>
                            <h3 className="mb-2 text-sm font-semibold text-[#1C1917]">Certifications</h3>
                            <ul className="space-y-2">
                                {tech.certifications.map(cert => (
                                    <li key={cert.id} className="rounded-lg border border-[#E5E0DB] px-4 py-3 text-sm">
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="min-w-0">
                                                <p className="font-semibold text-[#1C1917]">{cert.name}</p>
                                                <p className="text-xs text-[#57534E]">{cert.issuingBody} · #{cert.certificateNumber}</p>
                                            </div>
                                            <StatusPill tone={CERT_TONE[cert.status] ?? 'warning'} className="capitalize">{cert.status}</StatusPill>
                                        </div>
                                        <p className="mt-1 text-xs text-[#57534E]">Issued {cert.dateIssued} · Expires {cert.expiryDate}</p>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </>
            )}
        </VerificationResult>
    );
}

export default function VerifyBuyerPage() {
    const { user: session, isLoading } = useAuth();

    const [activeTab, setActiveTab] = useState<LookupTab>('reg_number');
    const [regInput, setRegInput] = useState('');
    const [nameInput, setNameInput] = useState('');
    const [result, setResult] = useState<VerifyTechnicianResult | null>(null);
    const [resultQuery, setResultQuery] = useState('');
    const [checkedAt, setCheckedAt] = useState<Date>(() => new Date());
    const [nameResults, setNameResults] = useState<Technician[]>([]);
    // The term of the last search that finished, so "no matches" never shows while someone is typing.
    const [searchedTerm, setSearchedTerm] = useState('');
    const [looking, setLooking] = useState(false);
    const [lookupError, setLookupError] = useState('');
    const [showSale, setShowSale] = useState(false);

    if (isLoading) {
        return <PanelLoading label="Loading buyer verification" className="h-40" />;
    }

    if (!session || (session.role !== 'vendor' && session.role !== 'org_admin')) {
        return (
            <Notice tone="danger" role="alert">
                Access restricted. This page is for vendors and admins only.
            </Notice>
        );
    }

    async function doVerify(method: VerificationMethod, query: string, technicianId?: string) {
        if (!query) return;
        setLooking(true);
        setLookupError('');
        setResult(null);
        setShowSale(false);
        try {
            const res = await verifyTechnician({ method, query, technicianId });
            setResultQuery(query);
            setCheckedAt(new Date());
            setResult(res);
        } catch (err) {
            setLookupError((err as Error).message);
        } finally {
            setLooking(false);
        }
    }

    async function handleNameSearch() {
        if (!nameInput.trim()) {
            setNameResults([]);
            return;
        }
        setLooking(true);
        setLookupError('');
        setSearchedTerm('');
        setResult(null);
        try {
            const res = await fetch(`/api/technicians?q=${encodeURIComponent(nameInput.trim())}`, {
                credentials: 'include',
            });
            if (!res.ok) throw new Error(`Search failed: ${res.status}`);
            const data = await res.json() as Technician[];
            setNameResults(data);
            setSearchedTerm(nameInput.trim());
        } catch (err) {
            setLookupError((err as Error).message);
        } finally {
            setLooking(false);
        }
    }

    async function selectFromNameResults(tech: Technician) {
        setNameResults([]);
        setSearchedTerm('');
        await doVerify('name', tech.name, tech.id);
    }

    const step = showSale && result ? 2 : result ? 1 : 0;
    const goToStep = (index: number) => {
        if (index === 0) { setResult(null); setShowSale(false); }
        else if (index === 1) setShowSale(false);
    };
    const regReady = regInput.trim().length > 0;
    const nameReady = nameInput.trim().length > 0;

    return (
        <div className="mx-auto max-w-3xl space-y-6">
            <DashboardHeader
                title="Verify a Buyer"
                subtitle="Check a technician's registration before you sell them refrigerant. Each lookup is logged for audit."
            />

            <Steps steps={STEPS} current={step} onStepClick={goToStep} />

            {step === 0 && <Panel title="Look Up a Technician" subtitle="Only an active, in-date registration may buy refrigerant.">
                <div className="px-5 pt-3 sm:px-6">
                    <Tabs
                        items={TABS}
                        value={activeTab}
                        idPrefix="lookup"
                        panelId="lookup-panel"
                        label="How to look up the buyer"
                        onChange={(id) => {
                            setActiveTab(id);
                            setSearchedTerm('');
                            setResult(null);
                            setNameResults([]);
                            setLookupError('');
                        }}
                    />
                </div>

                <div id="lookup-panel" role="tabpanel" aria-labelledby={`lookup-tab-${activeTab}`} className="space-y-4 p-5 sm:p-6">
                    {activeTab === 'reg_number' ? (
                        <form
                            onSubmit={(e) => { e.preventDefault(); if (regReady && !looking) void doVerify('reg_number', regInput.trim()); }}
                            className="space-y-2"
                        >
                            <label htmlFor="buyer-reg" className={LABEL}>Registration number</label>
                            <div className="flex flex-col gap-3 sm:flex-row">
                                <input
                                    id="buyer-reg"
                                    type="text"
                                    value={regInput}
                                    onChange={e => setRegInput(e.target.value)}
                                    aria-describedby="buyer-reg-hint"
                                    autoComplete="off"
                                    className={INPUT}
                                />
                                <button type="submit" disabled={looking || !regReady} className={`${BTN_PRIMARY} sm:shrink-0`}>
                                    {looking ? 'Looking Up…' : 'Look Up'}
                                </button>
                            </div>
                            <p id="buyer-reg-hint" className={HINT}>
                                {regReady ? 'Press Look Up to check this number.' : 'Enter the number printed on the technician\'s card, for example ZIM/TECH/2026/001.'}
                            </p>
                        </form>
                    ) : (
                        <div className="space-y-4">
                            <form
                                onSubmit={(e) => { e.preventDefault(); if (nameReady && !looking) void handleNameSearch(); }}
                                className="space-y-2"
                            >
                                <label htmlFor="buyer-name" className={LABEL}>Technician name or registration number</label>
                                <div className="flex flex-col gap-3 sm:flex-row">
                                    <input
                                        id="buyer-name"
                                        type="text"
                                        value={nameInput}
                                        onChange={e => {
                                            setNameInput(e.target.value);
                                            setSearchedTerm('');
                                            if (!e.target.value.trim()) setNameResults([]);
                                        }}
                                        aria-describedby="buyer-name-hint"
                                        autoComplete="off"
                                        className={INPUT}
                                    />
                                    <button type="submit" disabled={looking || !nameReady} className={`${BTN_PRIMARY} sm:shrink-0`}>
                                        {looking ? 'Searching…' : 'Search'}
                                    </button>
                                </div>
                                <p id="buyer-name-hint" className={HINT}>
                                    {nameReady ? 'Press Search, then choose the buyer from the matches.' : 'Enter part of the name, for example Moyo. You then choose the right person from the matches.'}
                                </p>
                            </form>

                            {nameResults.length > 0 && (
                                <ul className="divide-y divide-[#E5E0DB] overflow-hidden rounded-lg border border-[#E5E0DB]">
                                    {nameResults.map(tech => (
                                        <li key={tech.id}>
                                            <button
                                                type="button"
                                                onClick={() => selectFromNameResults(tech)}
                                                className="flex min-h-11 w-full items-center justify-between gap-4 px-4 py-3 text-left text-sm transition-colors hover:bg-[#F7F4EF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#B45309]"
                                            >
                                                <span className="min-w-0">
                                                    <span className="block font-semibold text-[#1C1917]">{tech.name}</span>
                                                    <span className="block text-xs text-[#57534E]">{tech.registrationNumber} · {tech.province}</span>
                                                </span>
                                                <StatusPill tone={tech.status === 'active' ? 'ok' : tech.status === 'suspended' ? 'danger' : 'neutral'} className="capitalize">{tech.status}</StatusPill>
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            )}

                            <p role="status" className="text-sm text-[#57534E]">
                                {searchedTerm && !looking
                                    ? nameResults.length === 0
                                        ? `No matches for "${searchedTerm}". Try a broader term or check the spelling.`
                                        : `${nameResults.length} match${nameResults.length === 1 ? '' : 'es'}. Select the buyer to check their registration.`
                                    : ''}
                            </p>
                        </div>
                    )}

                    {lookupError && <Notice tone="danger" role="alert">{lookupError}</Notice>}
                </div>
            </Panel>}

            {looking && !result && step === 0 && <PanelLoading label="Checking the registry" className="h-24" />}

            {result && step === 1 && (
                <>
                    <BuyerResult data={result} query={resultQuery} checkedAt={checkedAt} />
                    <div className="flex flex-wrap justify-end gap-3">
                        <button type="button" onClick={() => goToStep(0)} className={BTN_SECONDARY}>Check Another Buyer</button>
                        {result.result === 'valid' && (
                            <button type="button" onClick={() => setShowSale(true)} className={BTN_PRIMARY}>Continue to Record Sale</button>
                        )}
                    </div>
                    {result.result !== 'valid' && <Notice tone="danger" role="alert">This buyer cannot be sold refrigerant. Do not record a sale.</Notice>}
                </>
            )}

            {result && step === 2 && (
                <Panel title="Record the Sale" subtitle="This buyer is cleared. Log the sale in your ledger so it can be filed to the NOU.">
                    <div className="space-y-5 p-5 sm:p-6">
                        <DetailList
                            items={[
                                { label: 'Buyer', value: result.technician?.name ?? resultQuery },
                                { label: 'Registration number', value: result.technician?.registrationNumber ?? resultQuery, mono: true },
                                { label: 'Registration expires', value: result.technician?.expiryDate ?? 'Not available', mono: true },
                                { label: 'Checked', value: checkedAt.toLocaleString('en-GB'), mono: true },
                            ]}
                        />
                        <div className="flex flex-wrap justify-end gap-3">
                            <button type="button" onClick={() => setShowSale(false)} className={BTN_SECONDARY}>Back to Result</button>
                            {/* Only the registration number travels in the URL. The ledger looks the buyer up itself. */}
                            <Link
                                href={`/suppliers?logSale=1&buyer=${encodeURIComponent(result.technician?.registrationNumber ?? resultQuery)}`}
                                className={BTN_PRIMARY}
                            >
                                Open Ledger and Log a Sale
                            </Link>
                        </div>
                    </div>
                </Panel>
            )}

            <p className="flex items-center gap-2 text-xs text-[#57534E]">
                <ShieldCheck className="h-4 w-4 text-[#7A6A54]" aria-hidden="true" />
                Each lookup is logged for audit.
            </p>
        </div>
    );
}
