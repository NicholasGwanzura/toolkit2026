import type { AppLanguage, EmergencySafetyScript } from '@/types/index';

/**
 * Offline Emergency Safety Scripts
 *
 * Self-contained module for emergency mode safety protocols.
 * No dependencies on refrigerant intelligence, OCR, or WhatGas profiles.
 * These scripts are also mirrored in public/emergency-safety/{lang}.json
 * for service-worker offline caching.
 */

const SAFETY_SCRIPTS: Record<AppLanguage, EmergencySafetyScript[]> = {
  en: [
    {
      id: 'en-r290',
      language: 'en',
      title: 'Propane leak response',
      refrigerantCode: 'R-290',
      severity: 'red',
      steps: [
        'Stop ignition sources.',
        'Ventilate the area immediately.',
        'Do not re-energize until the leak is cleared.',
      ],
      offlineReady: true,
    },
    {
      id: 'en-r32',
      language: 'en',
      title: 'A2L site control',
      refrigerantCode: 'R-32',
      severity: 'orange',
      steps: [
        'Verify continuous ventilation.',
        'Confirm leak detector availability.',
        'Record controls before charging.',
      ],
      offlineReady: true,
    },
    {
      id: 'en-r717',
      language: 'en',
      title: 'Ammonia escalation',
      refrigerantCode: 'R-717',
      severity: 'blue',
      steps: [
        'Evacuate and notify the supervisor.',
        'Use respiratory protection.',
        'Isolate the area before intervention.',
      ],
      offlineReady: true,
    },
    {
      id: 'en-r744',
      language: 'en',
      title: "CO2 release response",
      refrigerantCode: 'R-744',
      severity: 'red',
      steps: [
        "Leave the area at once and keep others out. CO2 cannot be smelled and collects in pits and low rooms.",
        "Ventilate from outside. Do not go back in until a CO2 monitor shows the air is safe, or without breathing apparatus.",
        "Do not trap liquid CO2 between closed valves. Pressure rises quickly and can burst pipework.",
      ],
      offlineReady: true,
    },
    {
      id: 'en-r22',
      language: 'en',
      title: "R-22 release response",
      refrigerantCode: 'R-22',
      severity: 'blue',
      steps: [
        "Leave the area and ventilate. The gas is heavier than air and displaces oxygen.",
        "Put out flames and keep hot surfaces away. Heat breaks the gas down into toxic fumes.",
        "Do not re-enter until the air has been checked with a leak detector or oxygen monitor.",
      ],
      offlineReady: true,
    },
  ],
  fr: [
    {
      id: 'fr-r290',
      language: 'fr',
      title: 'Fuite de propane',
      refrigerantCode: 'R-290',
      severity: 'red',
      steps: [
        "Couper les sources d'allumage.",
        'Ventiler immediatement la zone.',
        'Ne pas re-energiser avant verification.',
      ],
      offlineReady: true,
    },
    {
      id: 'fr-r32',
      language: 'fr',
      title: 'Controle A2L sur site',
      refrigerantCode: 'R-32',
      severity: 'orange',
      steps: [
        'Verifier la ventilation continue.',
        'Confirmer le detecteur de fuite.',
        'Consigner les controles avant recharge.',
      ],
      offlineReady: true,
    },
    {
      id: 'fr-r717',
      language: 'fr',
      title: 'Escalade ammoniac',
      refrigerantCode: 'R-717',
      severity: 'blue',
      steps: [
        'Evacuer et notifier le superviseur.',
        'Porter la protection respiratoire.',
        'Isoler la zone avant toute intervention.',
      ],
      offlineReady: true,
    },
    {
      id: 'fr-r744',
      language: 'fr',
      title: "Fuite de CO2",
      refrigerantCode: 'R-744',
      severity: 'red',
      steps: [
        "Quitter la zone immediatement et empecher l'acces. Le CO2 est inodore et s'accumule dans les fosses et les locaux bas.",
        "Ventiler depuis l'exterieur. Ne pas revenir sans mesure de CO2 correcte ou sans appareil respiratoire.",
        "Ne pas emprisonner du CO2 liquide entre deux vannes fermees. La pression monte vite et peut rompre la tuyauterie.",
      ],
      offlineReady: true,
    },
    {
      id: 'fr-r22',
      language: 'fr',
      title: "Fuite de R-22",
      refrigerantCode: 'R-22',
      severity: 'blue',
      steps: [
        "Quitter la zone et ventiler. Le gaz est plus lourd que l'air et chasse l'oxygene.",
        "Eteindre les flammes et eloigner les surfaces chaudes. La chaleur produit des vapeurs toxiques.",
        "Ne pas revenir avant controle de l'air avec un detecteur.",
      ],
      offlineReady: true,
    },
  ],
};

export interface EmergencyContact {
  label: string;
  phone: string;
}

/**
 * Tap-to-call numbers shown at the top of Emergency Mode. Left empty on purpose: the numbers must be
 * confirmed by the association before they are published.
 */
export const EMERGENCY_CONTACTS: EmergencyContact[] = [];

/** General first aid for refrigerant exposure, taken from standard safety data sheet advice. */
export const FIRST_AID: Record<AppLanguage, { title: string; steps: string[] }> = {
  en: {
    title: 'First aid',
    steps: [
      'Do not go in after a casualty without breathing apparatus. Call for help first.',
      'Breathed in: move to fresh air and call for medical help. If not breathing, start CPR if you are trained.',
      'Liquid on skin (frostbite): flush with lukewarm water. Do not rub, and do not use direct heat. Get medical help.',
      'Liquid in eyes: rinse with lukewarm water for at least 15 minutes and get medical help.',
    ],
  },
  fr: {
    title: 'Premiers secours',
    steps: [
      "Ne pas entrer chercher une victime sans appareil respiratoire. Appeler d'abord a l'aide.",
      "Inhalation : amener a l'air frais et appeler les secours. Sans respiration, commencer la reanimation si vous etes forme.",
      "Liquide sur la peau (gelure) : rincer a l'eau tiede. Ne pas frotter, pas de chaleur directe. Consulter un medecin.",
      "Liquide dans les yeux : rincer a l'eau tiede pendant au moins 15 minutes et consulter un medecin.",
    ],
  },
};

/** What the colour on a script means, in words. */
export const HAZARD_LABELS: Record<AppLanguage, Record<string, string>> = {
  en: { 'R-290': 'Highly flammable', 'R-32': 'Mildly flammable', 'R-717': 'Toxic', 'R-744': 'Suffocation and high pressure', 'R-22': 'Suffocation' },
  fr: { 'R-290': 'Tres inflammable', 'R-32': 'Peu inflammable', 'R-717': 'Toxique', 'R-744': 'Asphyxie et haute pression', 'R-22': 'Asphyxie' },
};

export function getEmergencySafetyScripts(language: AppLanguage): EmergencySafetyScript[] {
  return SAFETY_SCRIPTS[language] ?? SAFETY_SCRIPTS.en;
}

export function getEmergencySafetyScriptForQuery(
  query: string,
  language: AppLanguage,
): EmergencySafetyScript | null {
  const normalized = query.toUpperCase().replace(/\s+/g, '');
  return getEmergencySafetyScripts(language).find((script) =>
    normalized.includes(script.refrigerantCode.replace('-', '')),
  ) ?? null;
}

/**
 * Fetch scripts from the static JSON files cached by the service worker.
 * Falls back to the in-memory scripts if the fetch fails (e.g. offline).
 */
export async function fetchOfflineSafetyScripts(language: AppLanguage): Promise<EmergencySafetyScript[]> {
  try {
    const res = await fetch(`/emergency-safety/${language}.json`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as { scripts: Omit<EmergencySafetyScript, 'id' | 'language' | 'offlineReady'>[] };
    return data.scripts.map((script, index) => ({
      ...script,
      id: `${language}-fetched-${index}`,
      language,
      offlineReady: true,
    }));
  } catch {
    return getEmergencySafetyScripts(language);
  }
}
