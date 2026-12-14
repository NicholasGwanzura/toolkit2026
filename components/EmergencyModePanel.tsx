'use client';

import { AlertTriangle, HeartPulse, Phone, WifiOff, X } from 'lucide-react';
import { useMemo } from 'react';
import { useEmergencyMode } from '@/lib/emergencyMode';
import { useI18n } from '@/lib/i18n';
import { EMERGENCY_CONTACTS, FIRST_AID, HAZARD_LABELS, getEmergencySafetyScripts } from '@/lib/emergencySafety';
import { RefrigerantRiskBadge } from '@/components/RefrigerantRiskBadge';

export function EmergencyModePanel() {
    const { emergencyMode, toggleEmergencyMode } = useEmergencyMode();
    const { language, t } = useI18n();
    const scripts = useMemo(() => getEmergencySafetyScripts(language), [language]);
    const firstAid = FIRST_AID[language] ?? FIRST_AID.en;
    const hazards = HAZARD_LABELS[language] ?? HAZARD_LABELS.en;

    return (
        <section className={`rounded-lg border-2 p-4 shadow-sm transition sm:p-6 ${emergencyMode ? 'border-red-600 bg-[#1C1917]' : 'border-[#E5E0DB] bg-white'}`}>
            <div className="rounded-lg border-2 border-red-600 bg-red-50 p-4">
                <p className="flex items-center gap-2 text-base font-bold text-red-900">
                    <Phone className="h-5 w-5" aria-hidden="true" />
                    In danger? Get out, keep others out, and call emergency services.
                </p>
                {EMERGENCY_CONTACTS.length > 0 ? (
                    <div className="mt-3 flex flex-wrap gap-2">
                        {EMERGENCY_CONTACTS.map((contact) => (
                            <a key={contact.phone} href={`tel:${contact.phone}`} className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-red-700 px-4 py-3 text-base font-bold text-white hover:bg-red-800">
                                <Phone className="h-4 w-4" aria-hidden="true" />
                                {contact.label}: {contact.phone}
                            </a>
                        ))}
                    </div>
                ) : (
                    <p className="mt-1 text-sm text-red-900">Use your site emergency number. Emergency numbers have not been added to the app yet.</p>
                )}
            </div>

            <div className="mt-4 rounded-lg border border-[#D6D3D1] bg-white p-4">
                <h2 className="flex items-center gap-2 text-lg font-bold text-[#1C1917]">
                    <HeartPulse className="h-5 w-5 text-red-700" aria-hidden="true" />
                    {firstAid.title}
                </h2>
                <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-6 text-[#1C1917]">
                    {firstAid.steps.map((step) => <li key={step}>{step}</li>)}
                </ol>
            </div>

            <div className="mt-4 grid gap-4 xl:grid-cols-3">
                {scripts.map((script) => (
                    <article key={script.id} className="rounded-lg border border-[#D6D3D1] bg-white p-5 shadow-sm">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <p className="text-sm font-semibold text-[#44403C]">{script.refrigerantCode}</p>
                                <h3 className="mt-1 text-lg font-bold text-[#1C1917]">{script.title}</h3>
                            </div>
                            <RefrigerantRiskBadge color={script.severity} label={hazards[script.refrigerantCode] ?? script.refrigerantCode} />
                        </div>
                        <ol className="mt-4 space-y-2">
                            {script.steps.map((step, index) => (
                                <li key={step} className="flex gap-3 rounded-lg border border-[#E5E0DB] bg-[#FAFAF9] px-4 py-3 text-sm text-[#1C1917]">
                                    <span className="font-bold">{index + 1}.</span>
                                    <span>{step}</span>
                                </li>
                            ))}
                        </ol>
                    </article>
                ))}
            </div>

            <div className={`mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between ${emergencyMode ? 'text-[#E7E5E4]' : 'text-[#57534E]'}`}>
                <p className="max-w-2xl text-sm leading-6">
                    <span className="font-semibold">{t.offlineProtocols}.</span> These steps are saved for use without signal. Emergency mode shows this screen in high contrast.
                </p>
                <button
                    type="button"
                    onClick={toggleEmergencyMode}
                    aria-pressed={emergencyMode}
                    className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg px-4 py-3 text-sm font-semibold transition ${emergencyMode ? 'bg-white text-[#1C1917] hover:bg-[#F5F5F4]' : 'bg-red-700 text-white hover:bg-red-800'}`}
                >
                    {emergencyMode ? <X className="h-4 w-4" aria-hidden="true" /> : <AlertTriangle className="h-4 w-4" aria-hidden="true" />}
                    {emergencyMode ? 'Turn Off Emergency Mode' : 'Activate Emergency Mode'}
                    {!emergencyMode && <WifiOff className="h-4 w-4" aria-hidden="true" />}
                </button>
            </div>
        </section>
    );
}
