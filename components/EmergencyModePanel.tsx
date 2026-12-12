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
        <section className={`rounded-lg border-2 p-4 shadow-sm transition sm:p-6 ${emergencyMode ? 'border-rose-600 bg-[#1C1917]' : 'border-gray-200 bg-white'}`}>
            <div className="rounded-lg border-2 border-rose-600 bg-rose-50 p-4">
                <p className="flex items-center gap-2 text-base font-bold text-rose-900">
                    <Phone className="h-5 w-5" aria-hidden="true" />
                    In danger? Get out, keep others out, and call emergency services.
                </p>
                {EMERGENCY_CONTACTS.length > 0 ? (
                    <div className="mt-3 flex flex-wrap gap-2">
                        {EMERGENCY_CONTACTS.map((contact) => (
                            <a key={contact.phone} href={`tel:${contact.phone}`} className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-rose-700 px-4 py-3 text-base font-bold text-white hover:bg-rose-800">
                                <Phone className="h-4 w-4" aria-hidden="true" />
                                {contact.label}: {contact.phone}
                            </a>
                        ))}
                    </div>
                ) : (
                    <p className="mt-1 text-sm text-rose-900">Use your site emergency number. Emergency numbers have not been added to the app yet.</p>
                )}
            </div>

            <div className="mt-4 rounded-lg border border-gray-300 bg-white p-4">
                <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900">
                    <HeartPulse className="h-5 w-5 text-rose-700" aria-hidden="true" />
                    {firstAid.title}
                </h2>
                <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-6 text-gray-900">
                    {firstAid.steps.map((step) => <li key={step}>{step}</li>)}
                </ol>
            </div>

            <div className="mt-4 grid gap-4 xl:grid-cols-3">
                {scripts.map((script) => (
                    <article key={script.id} className="rounded-lg border border-gray-300 bg-white p-5 shadow-sm">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <p className="text-sm font-semibold text-gray-700">{script.refrigerantCode}</p>
                                <h3 className="mt-1 text-lg font-bold text-gray-900">{script.title}</h3>
                            </div>
                            <RefrigerantRiskBadge color={script.severity} label={hazards[script.refrigerantCode] ?? script.refrigerantCode} />
                        </div>
                        <ol className="mt-4 space-y-2">
                            {script.steps.map((step, index) => (
                                <li key={step} className="flex gap-3 rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-900">
                                    <span className="font-bold">{index + 1}.</span>
                                    <span>{step}</span>
                                </li>
                            ))}
                        </ol>
                    </article>
                ))}
            </div>

            <div className={`mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between ${emergencyMode ? 'text-gray-200' : 'text-gray-600'}`}>
                <p className="max-w-2xl text-sm leading-6">
                    <span className="font-semibold">{t.offlineProtocols}.</span> These steps are saved for use without signal. Emergency mode shows this screen in high contrast.
                </p>
                <button
                    type="button"
                    onClick={toggleEmergencyMode}
                    aria-pressed={emergencyMode}
                    className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg px-4 py-3 text-sm font-semibold transition ${emergencyMode ? 'bg-white text-gray-900 hover:bg-gray-100' : 'bg-rose-700 text-white hover:bg-rose-800'}`}
                >
                    {emergencyMode ? <X className="h-4 w-4" aria-hidden="true" /> : <AlertTriangle className="h-4 w-4" aria-hidden="true" />}
                    {emergencyMode ? 'Turn off emergency mode' : 'Activate emergency mode'}
                    {!emergencyMode && <WifiOff className="h-4 w-4" aria-hidden="true" />}
                </button>
            </div>
        </section>
    );
}
