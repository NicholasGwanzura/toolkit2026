'use client';

import { useEffect, useState } from 'react';
import { Info, Search, ShieldAlert, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { buildPreJobChecklist, getRiskSummary, handlingPrecautions } from '@/lib/refrigerantIntelligence';
import { describeSafetyClass, findCommonRefrigerant, SAFETY_BADGE_STYLES } from '@/lib/common-refrigerants';
import { RefrigerantRiskBadge } from '@/components/RefrigerantRiskBadge';
import { useWhatGasSyncStatus } from '@/lib/api';
import type { WhatGasRefrigerantProfile, SafetyAlertColor } from '@/types/index';
import { Drilldown } from '@/components/ui/Drilldown';

type Summary = {
    color: SafetyAlertColor;
    label: string;
    guidance: string;
    profile: WhatGasRefrigerantProfile;
};

export function RefrigerantIntelligencePanel({
    initialCode = 'R-290',
}: {
    initialCode?: string;
}) {
    const [query, setQuery] = useState(initialCode);
    const [summary, setSummary] = useState<Summary | null>(null);
    const [checklist, setChecklist] = useState<string[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [lookupError, setLookupError] = useState<string | null>(null);
    /** The search that has finished, so the saved-list fallback never shows before the registry has answered. */
    const [settledQuery, setSettledQuery] = useState<string | null>(null);
    const [referenceTime] = useState(() => Date.now());
    const { data: syncStatus } = useWhatGasSyncStatus();
    const lastSync = syncStatus?.lastSuccessfulSync?.finishedAt
        ? new Date(syncStatus.lastSuccessfulSync.finishedAt)
        : null;
    const syncIsStale = lastSync && (referenceTime - lastSync.getTime() > 24 * 60 * 60 * 1000);

    useEffect(() => {
        let cancelled = false;
        const trimmed = query.trim();

        const timer = setTimeout(() => {
            if (cancelled) return;

            if (!trimmed) {
                setSummary(null);
                setChecklist([]);
                setIsLoading(false);
                return;
            }

            setIsLoading(true);
            setLookupError(null);
            Promise.all([getRiskSummary(trimmed), buildPreJobChecklist(trimmed)])
                .then(([nextSummary, nextChecklist]) => {
                    if (cancelled) return;
                    setSummary(nextSummary);
                    setChecklist(nextChecklist);
                })
                .catch(() => {
                    if (!cancelled) {
                        setSummary(null);
                        setChecklist([]);
                        setLookupError('The WhatGas registry is unavailable. Check your connection or try again shortly.');
                    }
                })
                .finally(() => {
                    if (!cancelled) {
                        setIsLoading(false);
                        setSettledQuery(query);
                    }
                });
        }, 250);

        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [query]);

    const profile = summary?.profile ?? null;
    const saved = findCommonRefrigerant(query);

    return (
        <section className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.24em] text-gray-600">WhatGas + risk engine</p>
                    <h2 className="mt-2 text-xl font-bold text-gray-900">Refrigerant Intelligence</h2>
                    <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-600">
                        Look up refrigerant handling guidance, safety class, and the pre-job controls that should be loaded into the field pack.
                    </p>
                    {/* Data freshness indicator */}
                    {lastSync && (
                        <div className={`mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold ${
                            syncIsStale
                                ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        }`}>
                            <RefreshCw className={`h-3 w-3 ${syncIsStale ? '' : ''}`} />
                            {syncIsStale
                                ? `WhatGas data stale — last synced ${lastSync.toLocaleDateString('en-ZW')}`
                                : `WhatGas data synced ${lastSync.toLocaleDateString('en-ZW')}`}
                        </div>
                    )}
                </div>
                <label className="flex w-full items-center gap-2 border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-600 lg:max-w-xs" aria-label="Search refrigerants">
                    <Search className="h-4 w-4" aria-hidden="true" />
                    <input
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder="Search refrigerant code"
                        aria-label="Search refrigerant by code"
                        className="w-full bg-transparent outline-none"
                    />
                </label>
            </div>

            {!isLoading && !profile && saved && settledQuery === query ? (
                <div className="mt-5 rounded-lg border border-amber-300 bg-amber-50 p-5">
                    <p className="text-sm font-semibold text-amber-900">No registry record could be loaded, so this comes from the short list saved on this device.</p>
                    <p className="mt-3 flex flex-wrap items-center gap-2 text-lg font-bold text-gray-900">
                        {saved.code} · {saved.name}
                        <span className={`rounded px-2.5 py-1 text-xs font-bold ${SAFETY_BADGE_STYLES[saved.safetyClass]}`}>ASHRAE {saved.safetyClass}</span>
                    </p>
                    <p className="mt-1 text-sm text-gray-800">{describeSafetyClass(saved.safetyClass).flammability} · {describeSafetyClass(saved.safetyClass).toxicity}</p>
                    <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-gray-800">
                        {handlingPrecautions(saved.safetyClass).map((item) => <li key={item}>{item}</li>)}
                    </ul>
                </div>
            ) : isLoading ? (
                <div className="mt-5 border border-dashed border-gray-200 bg-gray-50 p-5 text-sm text-gray-600">
                    Searching the WhatGas registry...
                </div>
            ) : lookupError ? (
                <div className="mt-5 border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700">{lookupError}</div>
            ) : !profile || !summary ? (
                <div className="mt-5 border border-dashed border-gray-200 bg-gray-50 p-5 text-sm text-gray-600">
                    No match found. Try a code like `R-290`, `R-32`, `R-744`, or `R-717`.
                </div>
            ) : (
                <div className="mt-5 grid gap-5 xl:grid-cols-[1.05fr_0.95fr]">
                    <article className="rounded-lg border border-gray-200 bg-gray-50 p-5">
                        <div className="flex items-start justify-between gap-4">
                            <div>
                                <p className="text-sm font-semibold text-gray-500">{profile.code}</p>
                                <h3 className="mt-1 text-2xl font-bold text-gray-900">{profile.commonName}</h3>
                                <p className="mt-2 text-sm text-gray-600">{profile.typicalUse}</p>
                            </div>
                            <RefrigerantRiskBadge color={summary.color} label={summary.label} />
                        </div>

                        <div className="mt-5 grid gap-3 sm:grid-cols-3">
                            <Metric label="ASHRAE" value={profile.ashraeSafetyClass} />
                            <Metric label="ODP" value={String(profile.odp)} />
                            <Metric label="GWP" value={String(profile.gwp)} />
                        </div>

                        <div className="mt-5 rounded-lg border border-gray-200 bg-white p-4">
                            <div className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                                <Info className="h-4 w-4" />
                                WhatGas match
                            </div>
                            <p className="mt-2 text-sm text-gray-600">{profile.whatGasReference}</p>
                            <p className="mt-3 text-sm text-gray-700">{summary.guidance}</p>
                            <Link href={`/refrigerants/${profile.id}`} className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-[#b45309] underline underline-offset-2">
                                Open the full record
                            </Link>
                        </div>
                    </article>

                    <article className="border border-gray-200 bg-gray-900 p-5 text-white">
                        <div className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.18em] text-gray-300">
                            <ShieldAlert className="h-4 w-4" />
                            Pre-job safety checklist
                        </div>
                        <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-gray-100">
                            {checklist.map((item) => <li key={item}>{item}</li>)}
                        </ul>
                        <div className="mt-4 rounded-md border border-white/10 bg-white/5">
                            <Drilldown label="Using this safety guidance" className="text-gray-100 [&>summary]:text-gray-100 [&>summary:hover]:bg-white/10 [&>div]:text-gray-300">
                                <p>Use this checklist as a pre-job prompt, not as a substitute for the equipment manufacturer’s instructions, the site risk assessment, or the refrigerant safety data sheet.</p>
                                <p className="mt-2">Confirm the refrigerant identity and safety class against the cylinder label and authoritative current documentation before work. Site conditions and charge size can change the required controls.</p>
                            </Drilldown>
                        </div>
                    </article>
                </div>
            )}
        </section>
    );
}

function Metric({ label, value }: { label: string; value: string }) {
    return (
        <div className="rounded-lg border border-gray-200 bg-white p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-600">{label}</p>
            <p className="mt-2 text-xl font-bold text-gray-900">{value}</p>
        </div>
    );
}
