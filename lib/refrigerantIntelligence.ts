import { extractElectrical } from '@/lib/nameplate-electrical';
import { computeEer, extractPlateExtras, readSafetyClass, repeatedModelToken } from '@/lib/nameplate-extra';
import type {
    OcrScanRecord,
    Refrigerant,
    RefrigerantRiskLevel,
    SafetyAlertColor,
    WhatGasRefrigerantProfile,
} from '@/types/index';
import { asSafetyClass, findCommonRefrigerant } from '@/lib/common-refrigerants';
import { extractRefrigerantCandidates } from '@/lib/refrigerant-code';

const NAMEPLATE_PATTERNS = {
    // Tolerate OCR noise around the label and a single space inside the value (e.g. "QL11 4980907").
    serialNumber: /(serial|s\/n|\bsn)[^A-Z0-9\n]{0,4}\s*([A-Z0-9-]{3,}(?: [0-9]{4,})?)/i,
    model: /(model|mod\.?|\bmdl)[^A-Z0-9\n]{0,4}\s*([A-Z0-9-]{3,})/i,
    // Fallback when the label is unreadable: a token that mixes letters and digits like SZ185S4CC.
    // Not after a hyphen: in UNI-RAC12I the part after the brand prefix is not the model.
    modelShape: /(?<![A-Z0-9-])\b([A-Z]{1,4}\d{2,4}[A-Z0-9-]{2,})\b/,
    // Hyphenated codes such as EWAQ080G-XR028, where OCR may have read a zero as the letter O.
    hyphenatedModel: /(?<![A-Z0-9-])([A-Z]{2,6}[O0-9]{2,3}[A-Z]?-[A-Z0-9]{3,10})(?![A-Z0-9-])/,
};

/** Puts back a zero that OCR read as the letter O inside the number part of a model code: EWAQO80G-XR028 -> EWAQ080G-XR028. */
function repairModelToken(token: string): string {
    const match = token.match(/^([A-Z]{2,5}?)([O0-9]{2,3})([A-Z]?)(-.+)$/);
    return match ? `${match[1]}${match[2].replace(/O/g, '0')}${match[3]}${match[4]}` : token;
}

function readModel(rawText: string, serialNumber: string | undefined): string | undefined {
    const labelled = rawText.match(NAMEPLATE_PATTERNS.model)?.[2];
    if (labelled) return labelled;
    const upper = rawText.toUpperCase();
    const hyphenated = upper.match(NAMEPLATE_PATTERNS.hyphenatedModel)?.[1];
    if (hyphenated && hyphenated !== serialNumber?.toUpperCase() && /\d/.test(hyphenated)) return repairModelToken(hyphenated);
    // Split AC tables repeat the model (Indoor / Outdoor / big label); trust it when the same spelling shows up twice.
    const shaped = repeatedModelToken(rawText) ?? upper.match(NAMEPLATE_PATTERNS.modelShape)?.[1];
    // A refrigerant designation such as R410A has the shape of a model but is never one.
    return shaped && !/^R-?\d{2,4}[A-Z]{0,2}$/.test(shaped) ? shaped : undefined;
}

const KNOWN_MANUFACTURERS = [
    'Copeland', 'Performer', 'Danfoss', 'Bitzer', 'Carrier', 'Daikin', 'Mitsubishi', 'Panasonic',
    'LG', 'Samsung', 'Trane', 'York', 'Midea', 'Gree', 'Hisense', 'Embraco', 'Tecumseh', 'Bock',
    'Frascold', 'Unitherm', 'Hitachi', 'Toshiba', 'Fujitsu', 'Emerson', 'Lennox', 'Rheem',
];

const RISK_TEXT: Record<SafetyAlertColor, string> = {
    green: 'Green: stable handling profile with standard controls.',
    orange: 'Orange: moderate hazard, reinforce ventilation and ignition checks.',
    red: 'Red: high flammability risk, use strict ignition-source control.',
    blue: 'Blue: toxic or specialist handling profile, escalate supervision.',
};

export function normaliseRefrigerantCode(value: string) {
    return value.toUpperCase().replace(/\s+/g, '').replace('R', 'R-').replace('R--', 'R-');
}

function toProfile(record: Refrigerant): WhatGasRefrigerantProfile {
    const code = record.ashraeCode ?? record.odsName ?? 'Unknown';
    const ashraeSafetyClass = record.ashraeSafetyGroup ?? 'Unclassified';
    const classification = classifySafetyAlert(ashraeSafetyClass);

    return {
        id: record.id,
        code,
        commonName: record.odsName ?? code,
        ashraeSafetyClass,
        riskColor: classification.color,
        riskLevel: classification.riskLevel,
        typicalUse: record.realApplications?.[0] ?? 'No typical application on record.',
        odp: Number(record.odp) || 0,
        gwp: Number(record.gwp) || 0,
        emergencyNotes: buildEmergencyNotes(record, classification.color),
        fieldChecklist: buildFieldChecklist(record, classification.color),
        whatGasReference: `UNEP WhatGas registry record #${record.id}`,
    };
}

function buildEmergencyNotes(record: Refrigerant, color: SafetyAlertColor): string[] {
    if (color === 'red') {
        return ['Remove ignition sources immediately.', 'Ventilate the space before restarting work.'];
    }
    if (color === 'blue') {
        return ['Evacuate immediately on a large leak.', 'Use respiratory protection and escalate to a supervisor.'];
    }
    if (color === 'orange') {
        return ['Treat as mildly flammable.', 'Verify continuous ventilation when charging.'];
    }
    if (record.toxicity) {
        return [`Toxicity note: ${record.toxicity}`, 'Confirm ventilation before opening the system.'];
    }
    return ['Follow standard leak-response procedure.', 'Confirm ventilation before opening the system.'];
}

/** The same emergency notes and field checks the lookup shows, for a known safety class. */
export function handlingPrecautions(safetyClass: string): string[] {
    const record = {} as Refrigerant;
    const { color } = classifySafetyAlert(safetyClass);
    return [...buildFieldChecklist(record, color), ...buildEmergencyNotes(record, color)];
}

function buildFieldChecklist(record: Refrigerant, color: SafetyAlertColor): string[] {
    if (color === 'red') {
        return ['Confirm ventilation', 'Isolate sparks and flame', 'Wear anti-static PPE'];
    }
    if (color === 'blue') {
        return ['Confirm emergency wash stations', 'Use respiratory PPE', 'Notify supervisor before entry'];
    }
    if (color === 'orange') {
        return ['Check ignition controls', 'Use leak detector', 'Record confined-space controls'];
    }
    return ['Confirm pressure relief devices', 'Review high-pressure zone markings', 'Validate ventilation'];
}

/**
 * Looks up a refrigerant against the live UNEP WhatGas-backed registry
 * (synced into the `refrigerants` table). Returns null on no match, no
 * session, or a network/API failure.
 */
export async function fetchWhatGasProfile(code: string | undefined | null): Promise<WhatGasRefrigerantProfile | null> {
    if (!code) return null;

    try {
        // Ask for several matches and keep only the record whose code is exactly the one asked for.
        // The first fuzzy match could be a different refrigerant (R-13 also matches R-134a), and
        // showing another gas's safety class would be worse than showing none.
        const res = await fetch(`/api/refrigerants?q=${encodeURIComponent(code)}&pageSize=10`, {
            credentials: 'include',
        });
        if (!res.ok) return null;

        const body = await res.json() as { data: Refrigerant[] };
        const wanted = sameCodeKey(code);
        const record = body.data?.find((item) => sameCodeKey(item.ashraeCode ?? '') === wanted);
        return record ? toProfile(record) : null;
    } catch {
        return null;
    }
}

/** Upper case with no spaces or hyphens, so "R-134a", "R134A" and "r 134a" compare equal. */
export function sameCodeKey(value: string): string {
    return value.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function classifySafetyAlert(ashraeSafetyClass: string): {
    color: SafetyAlertColor;
    riskLevel: RefrigerantRiskLevel;
    label: string;
} {
    const value = ashraeSafetyClass.toUpperCase();

    if (value.startsWith('B')) {
        return { color: 'blue', riskLevel: 'critical', label: `Blue / ${ashraeSafetyClass}` };
    }

    if (value === 'A3') {
        return { color: 'red', riskLevel: 'high', label: 'Red / A3' };
    }

    if (value === 'A2L' || value === 'A2') {
        return { color: 'orange', riskLevel: 'moderate', label: `Orange / ${ashraeSafetyClass}` };
    }

    if (value === 'A1') {
        return { color: 'green', riskLevel: 'low', label: `Green / ${ashraeSafetyClass}` };
    }

    return { color: 'green', riskLevel: 'low', label: `Unclassified / ${ashraeSafetyClass}` };
}

export async function getRiskSummary(code: string | undefined | null) {
    const profile = await fetchWhatGasProfile(code);

    if (!profile) {
        return null;
    }

    const classification = classifySafetyAlert(profile.ashraeSafetyClass);
    return {
        ...classification,
        profile,
        guidance: RISK_TEXT[classification.color],
    };
}

export async function buildPreJobChecklist(code: string | undefined | null) {
    const profile = await fetchWhatGasProfile(code);

    if (!profile) {
        return [
            'Confirm refrigerant identity from the equipment nameplate.',
            'Review PPE, ventilation, and leak-response controls before opening the system.',
            'Record the refrigerant class in the job pack before work starts.',
        ];
    }

    return [
        `Refrigerant confirmed: ${profile.code} (${profile.commonName})`,
        ...profile.fieldChecklist,
        'Capture technician sign-off before starting the job.',
    ];
}

export async function extractNameplateData(rawText: string): Promise<OcrScanRecord> {
    const serialNumber = rawText.match(NAMEPLATE_PATTERNS.serialNumber)?.[2];
    const model = readModel(rawText, serialNumber);

    // Try the most likely codes in turn and keep the first one the registry knows exactly. A code the
    // registry does not know is kept as typed text for the person to check, with no safety class attached.
    const candidates = extractRefrigerantCandidates(rawText).slice(0, 3);
    let refrigerantCode: string | undefined = candidates[0];
    let whatGasMatch: WhatGasRefrigerantProfile | null = null;
    for (const candidate of candidates) {
        const profile = await fetchWhatGasProfile(candidate);
        if (profile) {
            refrigerantCode = candidate;
            whatGasMatch = profile;
            break;
        }
    }

    // Prefer a known brand; a loose all-caps line is too often just "SCROLL COMPRESSOR", so leave it blank.
    const manufacturerLine = KNOWN_MANUFACTURERS.find((name) => new RegExp(`\\b${name}\\b`, 'i').test(rawText));

    const reading = extractElectrical(rawText);
    const electrical = {
        voltageV: reading.voltageV,
        voltageNote: reading.voltageNote,
        phase: reading.phase,
        phaseNote: reading.phaseNote,
        powerInputKw: reading.powerInputKw,
        ratedPowerKw: reading.ratedPowerKw,
        coolingCapacityKw: reading.coolingCapacityKw,
        electricalEvidence: reading.evidence,
    };

    // Refrigerant figures and efficiency; GWP is checked against the registry's value when the gas matched.
    const extras = extractPlateExtras(rawText, { refrigerantCode, catalogueGwp: whatGasMatch?.gwp });

    // Efficiency the plate does not print, worked out from the capacity and nominal power input that it does.
    const efficiency = [...extras.efficiency];
    const eerComputed = efficiency.some((entry) => entry.metric === 'EER') ? undefined : computeEer(reading.coolingCapacityKw, reading.powerInputKw);
    if (eerComputed !== undefined) efficiency.push({ metric: 'EER', value: eerComputed, computed: true });

    // Safety class: what the plate prints, else the registry's (or built-in) class for the matched refrigerant.
    const printedClass = readSafetyClass(rawText);
    const catalogueClass = asSafetyClass(whatGasMatch?.ashraeSafetyClass) ?? findCommonRefrigerant(refrigerantCode)?.safetyClass;
    const safetyClass = printedClass.value ?? catalogueClass;
    const safetyClassSource = printedClass.value ? 'read' as const : catalogueClass ? 'catalogue' as const : undefined;
    const safetyClassNote = printedClass.value && catalogueClass && printedClass.value !== catalogueClass
        ? `The plate says ${printedClass.value}, but the catalogue lists ${refrigerantCode} as ${catalogueClass}. Kept the plate's class. Check it.`
        : undefined;

    return {
        id: `ocr-${Date.now()}`,
        createdAt: new Date().toISOString(),
        rawText,
        refrigerantCode,
        manufacturer: manufacturerLine,
        model,
        serialNumber,
        chargeKg: extras.chargeKg,
        chargeNote: extras.chargeNote,
        gwp: extras.gwp,
        gwpSource: extras.gwpSource,
        gwpReference: extras.gwpReference,
        gwpNote: extras.gwpNote,
        co2eTonnes: extras.co2eTonnes,
        co2eSource: extras.co2eSource,
        co2eNote: extras.co2eNote,
        efficiency,
        energyClass: extras.energyClass,
        energyConsumption: extras.energyConsumption,
        ratedCurrentA: extras.ratedCurrentA,
        frequencyHz: extras.frequencyHz,
        psLowBar: extras.psLowBar,
        psHighBar: extras.psHighBar,
        ipRating: extras.ipRating,
        manufactureDate: extras.manufactureDate,
        safetyClass,
        safetyClassSource,
        safetyClassNote,
        extraEvidence: { ...extras.evidence, safetyClass: printedClass.raw },
        ...electrical,
        // Set by the scanner from how well each field was actually read; there is no fixed score here.
        matchConfidence: undefined,
        whatGasMatch,
    };
}
