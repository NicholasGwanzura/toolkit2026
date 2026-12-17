'use client';

import { useMemo, useRef, useState } from 'react';
import { Camera, LoaderCircle, RotateCcw, RotateCw, ScanText, Upload, Wrench, X } from 'lucide-react';
import { modelLikeTokens } from '@/lib/nameplate-extra';
import { extractNameplateData, fetchWhatGasProfile } from '@/lib/refrigerantIntelligence';
import { ApiError, checkNameplateWithAi, createOcrScan, useOcrScans } from '@/lib/api';
import { RefrigerantRiskBadge } from '@/components/RefrigerantRiskBadge';
import { binariseForOcr, cropImage, enhanceForOcr, readBarcodes, rotateImage, type CropRect } from '@/lib/nameplateImage';
import { createOcrWorker } from '@/lib/ocr-engine';
import { hasAnyDetails, overallConfidence, scanScore } from '@/lib/nameplate-quality';
import { normaliseRefrigerantCode } from '@/lib/refrigerant-code';
import { LOW_CONFIDENCE, fieldConfidence, flattenWords, reconcileSerial, type FieldConfidence, type FieldKey, type PlateNumberKey } from '@/lib/nameplateScan';
import { resolveManufacturer } from '@/lib/nameplate-brands';
import type { NameplateAiSuggestion } from '@/lib/nameplate-ai';
import type { OcrScanRecord } from '@/types/index';
import { BADGE_SIZE, COMPACT_BUTTON, COMPACT_ICON, COMPACT_PRIMARY } from '@/components/ui/compact';
import { controlClass } from '@/components/ui/field-styles';

function formatScanDate(iso: string) {
    return new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));
}

type ElectricalKey = 'voltageV' | 'ratedPowerKw' | 'powerInputKw' | 'coolingCapacityKw';
type EfficiencyEntry = NonNullable<OcrScanRecord['efficiency']>[number];

const PLATE_NUMBER_LABELS: Array<{ key: PlateNumberKey; label: string }> = [
    { key: 'gwp', label: 'GWP' },
    { key: 'co2eTonnes', label: 'CO2 equivalent (t)' },
    { key: 'ratedCurrentA', label: 'Rated current (A)' },
    { key: 'frequencyHz', label: 'Frequency (Hz)' },
    { key: 'psHighBar', label: 'Max pressure high (bar)' },
    { key: 'psLowBar', label: 'Max pressure low (bar)' },
];
type AiChangeField = 'manufacturer' | 'model' | 'serialNumber' | 'refrigerantCode' | 'chargeKg';

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

interface OcrNameplateScannerProps {
    /** Called when the technician chooses to carry a scanned refrigerant code into the Field Toolkit gas register. */
    onUseRefrigerant?: (refrigerantCode: string, extra?: { amountKg?: number }) => void;
    /** Hands the technician's checked values to a parent form. Shows a primary "Use These Details" button. */
    onUseDetails?: (details: ScannedDetails) => void;
    /** Inside a dialog: no page heading and no scan history. */
    embedded?: boolean;
}

export interface ScannedDetails {
    manufacturer?: string;
    model?: string;
    serialNumber?: string;
    refrigerantCode?: string;
    chargeKg?: number;
    /** ASHRAE 34 class from the plate or the catalogue. Pre-fills the equipment form only when the gas has none on record. */
    safetyClass?: string;
    /** Not read from plates yet; here so the form fills them as soon as the parser finds them. */
    ratedPowerKw?: number;
    voltageV?: number;
    phase?: 'single' | 'three';
    coolingCapacityKw?: number;
}

export function OcrNameplateScanner({ onUseRefrigerant, onUseDetails, embedded = false }: OcrNameplateScannerProps = {}) {
    const [preview, setPreview] = useState<string>('');
    const [source, setSource] = useState<Blob | null>(null);
    const [crop, setCrop] = useState<CropRect | null>(null);
    const [confidence, setConfidence] = useState<FieldConfidence>({});
    // OCR confidence for the other plate values (IP, date, efficiency ...), keyed like the evidence. Edited values are set to 100.
    const [extraConfidence, setExtraConfidence] = useState<Record<string, number | undefined>>({});
    const [serialSuggestions, setSerialSuggestions] = useState<string[]>([]);
    const [serialNote, setSerialNote] = useState('');
    const [brandNote, setBrandNote] = useState('');
    const [brandSuggestions, setBrandSuggestions] = useState<string[]>([]);
    const dragStart = useRef<{ x: number; y: number } | null>(null);
    const [result, setResult] = useState<OcrScanRecord | null>(null);
    const [isScanning, setIsScanning] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [confirmed, setConfirmed] = useState(false);
    const [error, setError] = useState('');
    const [aiSuggestion, setAiSuggestion] = useState<NameplateAiSuggestion | null>(null);
    const [aiBusy, setAiBusy] = useState(false);
    const [aiError, setAiError] = useState('');
    const [aiApplied, setAiApplied] = useState(false);
    const { data: historyData } = useOcrScans();
    const history = historyData?.data ?? [];

    const risk = useMemo(() => {
        if (!result?.whatGasMatch) {
            return null;
        }

        return {
            color: result.whatGasMatch.riskColor,
            label: `${result.whatGasMatch.riskColor} / ${result.whatGasMatch.ashraeSafetyClass}`,
        };
    }, [result]);

    // What the AI check would change, so the technician sees a diff before anything is applied.
    const aiChanges = useMemo(() => {
        if (!aiSuggestion || !result) return [];
        const changes: Array<{ field: AiChangeField; label: string; from: string; to: string }> = [];
        const compare = (field: AiChangeField, label: string, current: string | undefined, suggested: string | null) => {
            const next = suggested?.trim();
            if (!next) return;
            if ((current ?? '').trim().toLowerCase() === next.toLowerCase()) return;
            changes.push({ field, label, from: current?.trim() || 'Not detected', to: next });
        };

        compare('manufacturer', 'Manufacturer', result.manufacturer, aiSuggestion.manufacturer);
        compare('model', 'Model', result.model, aiSuggestion.model);
        compare('serialNumber', 'Serial', result.serialNumber, aiSuggestion.serialNumber);
        compare('refrigerantCode', 'Refrigerant', result.refrigerantCode, aiSuggestion.refrigerantCode);
        if (aiSuggestion.chargeKg != null && aiSuggestion.chargeKg !== result.chargeKg) {
            changes.push({
                field: 'chargeKg',
                label: 'Factory Charge',
                from: result.chargeKg !== undefined ? `${result.chargeKg} kg` : 'Not detected',
                to: `${aiSuggestion.chargeKg} kg`,
            });
        }
        return changes;
    }, [aiSuggestion, result]);

    const suggestionCount = brandSuggestions.length + serialSuggestions.length + aiChanges.length;

    const resetAiCheck = () => {
        setAiSuggestion(null);
        setAiError('');
        setAiApplied(false);
    };

    const stageImage = (blob: Blob) => {
        setSource(blob);
        setCrop(null);
        setPreview((previous) => {
            if (previous) URL.revokeObjectURL(previous);
            return URL.createObjectURL(blob);
        });
    };

    const acceptFile = (file: File) => {
        setError('');
        setResult(null);
        setConfirmed(false);
        resetAiCheck();

        if (!file.type.startsWith('image/')) {
            setError('Choose an image file for the nameplate scan.');
            return;
        }
        if (file.size > MAX_IMAGE_BYTES) {
            setError('Use an image smaller than 10 MB. Crop the nameplate and try again.');
            return;
        }
        stageImage(file);
    };

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (file) acceptFile(file);
    };

    const handleDrop = (event: React.DragEvent<HTMLElement>) => {
        event.preventDefault();
        const file = event.dataTransfer.files?.[0];
        if (file) acceptFile(file);
    };

    const rotate = async (turns: 1 | -1) => {
        if (!source || isScanning) return;
        stageImage(await rotateImage(source, turns));
        setResult(null);
        resetAiCheck();
    };

    const pointerFraction = (event: React.PointerEvent<HTMLDivElement>) => {
        const box = event.currentTarget.getBoundingClientRect();
        return {
            x: Math.min(1, Math.max(0, (event.clientX - box.left) / box.width)),
            y: Math.min(1, Math.max(0, (event.clientY - box.top) / box.height)),
        };
    };

    const onCropDown = (event: React.PointerEvent<HTMLDivElement>) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        dragStart.current = pointerFraction(event);
        setCrop(null);
    };

    const onCropMove = (event: React.PointerEvent<HTMLDivElement>) => {
        const start = dragStart.current;
        if (!start) return;
        const now = pointerFraction(event);
        setCrop({ x: Math.min(start.x, now.x), y: Math.min(start.y, now.y), w: Math.abs(now.x - start.x), h: Math.abs(now.y - start.y) });
    };

    const onCropUp = () => {
        dragStart.current = null;
        // A click or tiny drag means "no crop".
        setCrop((current) => (current && current.w > 0.05 && current.h > 0.05 ? current : null));
    };

    const runScan = async () => {
        if (!source) return;
        setError('');
        setIsScanning(true);
        setResult(null);
        setConfirmed(false);
        setConfidence({});
        setSerialSuggestions([]);
        setSerialNote('');
        setBrandNote('');
        setBrandSuggestions([]);
        resetAiCheck();

        try {
            const region = await cropImage(source, crop);
            const worker = await createOcrWorker();
            let best: { parsed: OcrScanRecord; blocks: unknown; score: number } | null = null;
            try {
                // First attempt: greyscale and contrast. If it finds neither a refrigerant nor a model, try a
                // black-and-white version, which copes better with coloured, glossy or unevenly lit plates.
                const attempts: Array<() => Promise<Blob>> = [() => enhanceForOcr(region), () => binariseForOcr(region)];
                for (const prepare of attempts) {
                    const scan = await worker.recognize(await prepare(), {}, { text: true, blocks: true });
                    const parsed = await extractNameplateData(scan.data.text);
                    const score = scanScore(parsed, scan.data.confidence ?? 0);
                    if (!best || score > best.score) best = { parsed, blocks: scan.data.blocks, score };
                    if (best.parsed.refrigerantCode || best.parsed.model) break;
                }
            } finally {
                await worker.terminate();
            }
            if (!best) throw new Error('No OCR attempt completed');

            const parsed = best.parsed;
            const words = flattenWords(best.blocks);

            // Tidy the maker against the brands technicians meet, or find one elsewhere on the plate.
            const brand = resolveManufacturer(parsed.manufacturer, parsed.rawText);
            if (brand.value) parsed.manufacturer = brand.value;
            setBrandSuggestions(brand.suggestions);
            setBrandNote(
                brand.source === 'corrected' || brand.source === 'found'
                    ? `Manufacturer matched to ${brand.value}${brand.from ? ` (read as "${brand.from}")` : ''}. Check it against the plate.`
                    : brand.source === 'unrecognised'
                        ? 'This manufacturer is not one we recognise. Check the spelling against the plate.'
                        : '',
            );

            // Barcodes are far more reliable than OCR for serials; use them to confirm or fix the OCR value.
            const barcodes = await readBarcodes(region);
            const decision = reconcileSerial(parsed.serialNumber, parsed.model, barcodes, modelLikeTokens(parsed.rawText));
            if (decision.source === 'barcode') {
                parsed.serialNumber = decision.serial;
                setSerialNote('Serial read from the barcode.');
            }
            setSerialSuggestions(decision.suggestions);

            const evidence = parsed.electricalEvidence ?? {};
            const next: FieldConfidence = {
                voltageV: fieldConfidence(evidence.voltageV, words),
                ratedPowerKw: fieldConfidence(evidence.ratedPowerKw, words),
                powerInputKw: fieldConfidence(evidence.powerInputKw, words),
                coolingCapacityKw: fieldConfidence(evidence.coolingCapacityKw, words),
                manufacturer: fieldConfidence(brand.from ?? parsed.manufacturer, words),
                model: fieldConfidence(parsed.model, words),
                serialNumber: decision.source === 'barcode' ? 100 : fieldConfidence(parsed.serialNumber, words),
                refrigerantCode: fieldConfidence(parsed.refrigerantCode, words),
                gwp: fieldConfidence(parsed.extraEvidence?.gwp as string | undefined, words),
                co2eTonnes: parsed.co2eSource === 'computed' ? undefined : fieldConfidence(parsed.extraEvidence?.co2eTonnes as string | undefined, words),
                ratedCurrentA: fieldConfidence(parsed.extraEvidence?.ratedCurrentA as string | undefined, words),
                frequencyHz: fieldConfidence(parsed.extraEvidence?.frequencyHz as string | undefined, words),
                psLowBar: fieldConfidence(parsed.extraEvidence?.psLowBar as string | undefined, words),
                psHighBar: fieldConfidence(parsed.extraEvidence?.psHighBar as string | undefined, words),
            };
            setConfidence(next);
            const extraEvidence = parsed.extraEvidence ?? {};
            setExtraConfidence(Object.fromEntries(
                Object.entries(extraEvidence).map(([key, printed]) => [key, fieldConfidence(printed, words)]),
            ));
            setPlateText(Object.fromEntries(PLATE_NUMBER_LABELS.map(({ key }) => [key, parsed[key] !== undefined ? String(parsed[key]) : ''])));
            setElecText({
                voltageV: parsed.voltageV !== undefined ? String(parsed.voltageV) : '',
                ratedPowerKw: parsed.ratedPowerKw !== undefined ? String(parsed.ratedPowerKw) : '',
                powerInputKw: parsed.powerInputKw !== undefined ? String(parsed.powerInputKw) : '',
                coolingCapacityKw: parsed.coolingCapacityKw !== undefined ? String(parsed.coolingCapacityKw) : '',
            });
            parsed.matchConfidence = overallConfidence(parsed, next);
            setResult(parsed);
            if (!hasAnyDetails(parsed)) {
                setError('I could not read this plate. Photograph it straight on in even light, crop to the plate, or type the details in below.');
            }
        } catch (scanError) {
            console.error(scanError);
            setError('OCR scan failed. Try a clearer image or use a higher-contrast photo.');
        } finally {
            setIsScanning(false);
        }
    };

    // The numbers are edited as text so "1." can be typed on the way to "1.5".
    const [elecText, setElecText] = useState<Partial<Record<ElectricalKey, string>>>({});
    const updateElectrical = (key: ElectricalKey, value: string) => {
        setElecText((current) => ({ ...current, [key]: value }));
        setConfidence((current) => ({ ...current, [key]: 100 }));
        const parsed = Number(value.replace(',', '.'));
        setResult((current) => current ? { ...current, [key]: value.trim() !== '' && Number.isFinite(parsed) && parsed > 0 ? parsed : undefined, ...(key === 'voltageV' ? { voltageNote: undefined } : {}) } : current);
        setConfirmed(false);
    };

    // Scan-only plate numbers (GWP, tCO2e, current ...). Not saved to the equipment record yet.
    const [plateText, setPlateText] = useState<Partial<Record<PlateNumberKey, string>>>({});
    const updatePlateNumber = (key: PlateNumberKey, value: string) => {
        setPlateText((current) => ({ ...current, [key]: value }));
        setConfidence((current) => ({ ...current, [key]: 100 }));
        const parsed = Number(value.replace(',', '.'));
        setResult((current) => current ? {
            ...current,
            [key]: value.trim() !== '' && Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined,
            // A typed value is no longer a computed one, and the old warnings no longer describe it.
            ...(key === 'co2eTonnes' ? { co2eSource: 'read' as const, co2eNote: undefined } : {}),
            ...(key === 'gwp' ? { gwpNote: undefined, gwpReference: undefined, gwpSource: 'plate' as const } : {}),
        } : current);
        setConfirmed(false);
    };
    const markEdited = (key: string) => setExtraConfidence((current) => ({ ...current, [key]: 100 }));
    const updateEfficiency = (metric: EfficiencyEntry['metric'], value: string) => {
        const parsed = Number(value.replace(',', '.'));
        setResult((current) => current ? {
            ...current,
            efficiency: (current.efficiency ?? []).flatMap((entry) => entry.metric !== metric ? [entry] : value.trim() !== '' && Number.isFinite(parsed) && parsed > 0 ? [{ metric, value: parsed }] : []),
        } : current);
        setConfirmed(false);
    };

    const updateResult = (key: FieldKey, value: string) => {
        // A hand-edited value is one the user vouches for.
        setConfidence((current) => ({ ...current, [key]: 100 }));
        setSerialNote('');
        if (key === 'manufacturer') {
            setBrandNote('');
            setBrandSuggestions([]);
        }
        setResult((current) => current ? {
            ...current,
            [key]: value || undefined,
            ...(key === 'refrigerantCode' ? { whatGasMatch: undefined } : {}),
        } : current);
        setAiApplied(false);
        setConfirmed(false);
    };

    const runAiCheck = async () => {
        const rawText = result?.rawText?.trim();
        if (!rawText) return;
        setAiBusy(true);
        setAiError('');
        setAiSuggestion(null);
        setAiApplied(false);
        try {
            setAiSuggestion(await checkNameplateWithAi(rawText));
        } catch (checkError) {
            setAiError(
                checkError instanceof ApiError && checkError.status >= 500
                    ? 'The AI check is not available right now. Use the extracted fields below.'
                    : checkError instanceof Error ? checkError.message : 'The AI check could not be completed. Try again later.',
            );
        } finally {
            setAiBusy(false);
        }
    };

    const applyAiSuggestions = async () => {
        if (!result || !aiSuggestion || aiChanges.length === 0) return;
        const next: OcrScanRecord = { ...result };
        // Values the AI supplied have not been read by the OCR engine, so they are marked for checking.
        const nextConfidence: FieldConfidence = { ...confidence };

        for (const change of aiChanges) {
            switch (change.field) {
                case 'manufacturer':
                    next.manufacturer = resolveManufacturer(aiSuggestion.manufacturer, result.rawText).value ?? undefined;
                    nextConfidence.manufacturer = undefined;
                    break;
                case 'model':
                    next.model = aiSuggestion.model ?? undefined;
                    nextConfidence.model = undefined;
                    break;
                case 'serialNumber':
                    next.serialNumber = aiSuggestion.serialNumber ?? undefined;
                    nextConfidence.serialNumber = undefined;
                    break;
                case 'refrigerantCode':
                    next.refrigerantCode = aiSuggestion.refrigerantCode ?? undefined;
                    nextConfidence.refrigerantCode = undefined;
                    next.whatGasMatch = await fetchWhatGasProfile(next.refrigerantCode);
                    break;
                case 'chargeKg':
                    next.chargeKg = aiSuggestion.chargeKg ?? undefined;
                    break;
            }
        }

        next.matchConfidence = overallConfidence(next, nextConfidence);
        setResult(next);
        setConfidence(nextConfidence);
        setSerialNote('');
        setBrandNote('');
        setBrandSuggestions([]);
        setAiApplied(true);
        setConfirmed(false);
    };

    const confirmScan = async () => {
        if (!result) return;
        setIsSaving(true);
        setError('');
        try {
            await createOcrScan({
                rawText: result.rawText,
                refrigerantCode: result.refrigerantCode,
                manufacturer: result.manufacturer,
                model: result.model,
                serialNumber: result.serialNumber,
                matchConfidence: result.matchConfidence,
                whatGasRefrigerantId: result.whatGasMatch?.id,
            });
            setConfirmed(true);
        } catch (saveError) {
            const message = saveError instanceof Error ? saveError.message : '';
            setError(message.endsWith('401') ? 'Your session expired. Sign in again, then re-confirm the scan.' : message || 'Could not save the confirmed scan.');
        } finally {
            setIsSaving(false);
        }
    };

    // Saving the scan is the audit trail, so it still happens when the details go to a form. A failed save does not block the form.
    const sendDetails = async () => {
        if (!result || !onUseDetails) return;
        if (!confirmed) {
            setIsSaving(true);
            try {
                await createOcrScan({
                    rawText: result.rawText,
                    refrigerantCode: result.refrigerantCode,
                    manufacturer: result.manufacturer,
                    model: result.model,
                    serialNumber: result.serialNumber,
                    matchConfidence: result.matchConfidence,
                    whatGasRefrigerantId: result.whatGasMatch?.id,
                });
                setConfirmed(true);
            } catch {
                // The scan history is secondary here; the technician still gets their values.
            } finally {
                setIsSaving(false);
            }
        }
        onUseDetails({
            manufacturer: result.manufacturer?.trim() || undefined,
            model: result.model?.trim() || undefined,
            serialNumber: result.serialNumber?.trim() || undefined,
            refrigerantCode: result.refrigerantCode?.trim() || undefined,
            chargeKg: result.chargeKg,
            safetyClass: result.safetyClass,
            voltageV: result.voltageV,
            phase: result.phase,
            ratedPowerKw: result.ratedPowerKw,
            coolingCapacityKw: result.coolingCapacityKw,
        });
    };

    const heading = 'text-sm font-semibold text-[#1C1917]';
    const helper = 'text-xs text-[#57534E]';
    const fieldInput = '!h-8 !rounded-none !text-sm';

    return (
        <section className="space-y-4">
            {!embedded && (
                <div>
                    <h2 className="text-lg font-semibold text-[#1C1917]">Scan a Nameplate</h2>
                    <p className={`mt-1 max-w-2xl ${helper}`}>
                        Read the model, serial, refrigerant and factory charge from a photo. Recognition runs on this device.
                    </p>
                </div>
            )}

            {/* 1. Capture */}
            <div className="space-y-3 border border-[#E5E0DB] bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className={heading}>1. Capture</h3>
                    <div className="flex flex-wrap items-center gap-2">
                        <label className={`${preview ? COMPACT_BUTTON : COMPACT_PRIMARY} cursor-pointer`}>
                            <Camera className={COMPACT_ICON} aria-hidden="true" />
                            {preview ? 'Retake photo' : 'Take photo'}
                            <input type="file" accept="image/*" capture="environment" onChange={handleFileChange} className="hidden" />
                        </label>
                        <label className={`${COMPACT_BUTTON} cursor-pointer`}>
                            <Upload className={COMPACT_ICON} aria-hidden="true" />
                            Upload image
                            <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
                        </label>
                    </div>
                </div>
                {!preview && (
                    <div
                        onDragOver={(event) => event.preventDefault()}
                        onDrop={handleDrop}
                        className="border border-dashed border-[#E5E0DB] bg-[#FAFAF9] px-3 py-4"
                    >
                        <p className={helper}>Drop a nameplate photo here, or use the buttons above. JPG or PNG, up to 10 MB.</p>
                        <ul className="mt-2 list-inside list-disc space-y-0.5 text-xs text-[#78716C]">
                            <li>Stand square to the plate so the text is level.</li>
                            <li>Shade it from glare and fill the frame.</li>
                            <li>Crop tightly to the plate before scanning.</li>
                        </ul>
                    </div>
                )}
                {error && <p role="alert" className="text-xs font-medium text-red-700">{error}</p>}
            </div>

            {/* 2. Adjust */}
            {!preview && (
                <div className="space-y-1 border border-[#E5E0DB] bg-white p-4">
                    <h3 className={heading}>2. Adjust</h3>
                    <p className={helper}>Rotate or crop the photo here once you have taken or uploaded it.</p>
                </div>
            )}
            {preview && (
                <div className="space-y-3 border border-[#E5E0DB] bg-white p-4">
                    <div className="flex flex-wrap items-center gap-2">
                        <h3 className={`${heading} mr-auto`}>2. Adjust</h3>
                        <button type="button" onClick={() => rotate(-1)} disabled={isScanning} aria-label="Rotate left" title="Rotate left" className={`${COMPACT_BUTTON} w-7 px-0`}>
                            <RotateCcw className={COMPACT_ICON} aria-hidden="true" />
                        </button>
                        <button type="button" onClick={() => rotate(1)} disabled={isScanning} aria-label="Rotate right" title="Rotate right" className={`${COMPACT_BUTTON} w-7 px-0`}>
                            <RotateCw className={COMPACT_ICON} aria-hidden="true" />
                        </button>
                        {crop && (
                            <button type="button" onClick={() => setCrop(null)} className={COMPACT_BUTTON}>
                                <X className={COMPACT_ICON} aria-hidden="true" />
                                Clear crop
                            </button>
                        )}
                        <button type="button" onClick={runScan} disabled={isScanning} className={COMPACT_PRIMARY}>
                            {isScanning ? <LoaderCircle className={`${COMPACT_ICON} animate-spin`} aria-hidden="true" /> : <ScanText className={COMPACT_ICON} aria-hidden="true" />}
                            {isScanning ? 'Reading…' : result ? 'Scan again' : 'Scan'}
                        </button>
                    </div>
                    <p className={helper}>
                        {crop ? 'Cropped to the plate. Scan when the text sits straight and in focus.' : 'Drag on the photo to crop to the plate. This gives the best read.'}
                    </p>
                    <div
                        className="relative inline-block max-w-full cursor-crosshair touch-none select-none border border-[#E5E0DB]"
                        onPointerDown={onCropDown}
                        onPointerMove={onCropMove}
                        onPointerUp={onCropUp}
                    >
                        <img src={preview} alt="Nameplate preview" draggable={false} className="block h-auto max-h-[420px] w-auto max-w-full" />
                        {crop && (
                            <div
                                className="pointer-events-none absolute border-2 border-[#D97706] bg-[#D97706]/10 shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]"
                                style={{ left: `${crop.x * 100}%`, top: `${crop.y * 100}%`, width: `${crop.w * 100}%`, height: `${crop.h * 100}%` }}
                            />
                        )}
                    </div>
                </div>
            )}

            {/* 3. Review details */}
            <div className="space-y-4 border border-[#E5E0DB] bg-white p-4" aria-live="polite">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className={heading}>3. Review details</h3>
                    <ReadQuality value={result?.matchConfidence} />
                </div>

                {isScanning ? (
                    <p className="flex items-center gap-2 text-xs text-[#57534E]">
                        <LoaderCircle className={`${COMPACT_ICON} animate-spin`} aria-hidden="true" />
                        Reading the plate…
                    </p>
                ) : result ? (
                    <>
                        <div className="grid gap-3 sm:grid-cols-2">
                            <EditableDetail label="Manufacturer" confidence={confidence.manufacturer} value={result.manufacturer ?? ''} onChange={(value) => updateResult('manufacturer', value)} />
                            <EditableDetail label="Model" mono confidence={confidence.model} value={result.model ?? ''} onChange={(value) => updateResult('model', value)} />
                            <EditableDetail label="Serial" mono confidence={confidence.serialNumber} value={result.serialNumber ?? ''} onChange={(value) => updateResult('serialNumber', value)} />
                            <EditableDetail label="Refrigerant" mono confidence={confidence.refrigerantCode} value={result.refrigerantCode ?? ''} onChange={(value) => updateResult('refrigerantCode', /^r[-\s]?\d/i.test(value.trim()) ? normaliseRefrigerantCode(value.trim()) : value.toUpperCase())} />
                            {result.safetyClass && (
                                <EditableDetail
                                    label="Safety class"
                                    mono
                                    confidence={extraConfidence.safetyClass}
                                    tag={result.safetyClassSource === 'catalogue' ? 'From catalogue' : undefined}
                                    value={result.safetyClass}
                                    onChange={(value) => { markEdited('safetyClass'); setResult((current) => current ? { ...current, safetyClass: value.toUpperCase() || undefined, safetyClassSource: 'read', safetyClassNote: undefined } : current); }}
                                />
                            )}
                        </div>
                        {result.safetyClassNote && <p className="text-xs text-amber-800">{result.safetyClassNote}</p>}

                        {result.refrigerantCode && !result.whatGasMatch && (
                            <p className="border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                                This refrigerant is not in the registry, so no safety class is attached. Check the code against the plate.
                            </p>
                        )}

                        {(result.voltageV !== undefined || result.phase || result.ratedPowerKw !== undefined || result.powerInputKw !== undefined || result.coolingCapacityKw !== undefined) && (
                            <div className="space-y-2">
                                <div className="grid gap-3 sm:grid-cols-2">
                                    <EditableDetail label="Voltage (V)" mono confidence={confidence.voltageV} value={elecText.voltageV ?? ''} onChange={(value) => updateElectrical('voltageV', value)} />
                                    <label className="block">
                                        <span className="text-xs font-semibold text-[#78716C]">Phase</span>
                                        <select
                                            value={result.phase ?? ''}
                                            onChange={(event) => { setResult((current) => current ? { ...current, phase: (event.target.value || undefined) as OcrScanRecord['phase'], phaseNote: undefined } : current); setConfirmed(false); }}
                                            className={`mt-1 ${controlClass('select', { size: 'sm', className: fieldInput })}`}
                                        >
                                            <option value="">Not detected</option>
                                            <option value="single">Single phase</option>
                                            <option value="three">Three phase</option>
                                        </select>
                                    </label>
                                    <EditableDetail label="Rated power (kW)" mono confidence={confidence.ratedPowerKw} value={elecText.ratedPowerKw ?? ''} onChange={(value) => updateElectrical('ratedPowerKw', value)} />
                                    {result.powerInputKw !== undefined && <EditableDetail label="Power input (kW)" mono confidence={confidence.powerInputKw} value={elecText.powerInputKw ?? ''} onChange={(value) => updateElectrical('powerInputKw', value)} />}
                                    <EditableDetail label="Cooling capacity (kW)" mono confidence={confidence.coolingCapacityKw} value={elecText.coolingCapacityKw ?? ''} onChange={(value) => updateElectrical('coolingCapacityKw', value)} />
                                </div>
                                {result.voltageNote && <p className={helper}>{result.voltageNote}</p>}
                                {result.phaseNote && <p className={helper}>{result.phaseNote}</p>}
                            </div>
                        )}

                        {result.chargeKg !== undefined && (
                            <div>
                                <p className="text-xs font-semibold text-[#78716C]">Factory charge</p>
                                <p className="mt-1 font-mono text-sm text-[#1C1917]">{result.chargeKg} kg</p>
                                <p className="text-xs text-[#78716C]">Fills the gas register.</p>
                                {result.chargeNote && <p className="mt-1 text-xs text-amber-800">{result.chargeNote}</p>}
                            </div>
                        )}

                        {hasPlateExtras(result) ? (
                            <div className="space-y-2">
                                <p className="text-xs font-semibold text-[#78716C]">Refrigerant, efficiency and plate data</p>
                                <div className="grid gap-3 sm:grid-cols-2">
                                    {PLATE_NUMBER_LABELS.filter(({ key }) => result[key] !== undefined).map(({ key, label }) => (
                                        <EditableDetail
                                            key={key}
                                            label={label}
                                            mono
                                            confidence={confidence[key]}
                                            tag={key === 'co2eTonnes' && result.co2eSource === 'computed' ? 'Computed' : key === 'gwp' && result.gwpSource === 'catalogue' ? 'Catalogue' : undefined}
                                            value={plateText[key] ?? ''}
                                            onChange={(value) => updatePlateNumber(key, value)}
                                        />
                                    ))}
                                    {result.ipRating && <EditableDetail label="IP rating" mono confidence={extraConfidence.ipRating} value={result.ipRating} onChange={(value) => { markEdited('ipRating'); setResult((current) => current ? { ...current, ipRating: value.toUpperCase() || undefined } : current); }} />}
                                    {result.manufactureDate && <EditableDetail label="Manufactured (YYYY-MM)" mono confidence={extraConfidence.manufactureDate} value={result.manufactureDate} onChange={(value) => { markEdited('manufactureDate'); setResult((current) => current ? { ...current, manufactureDate: value || undefined } : current); }} />}
                                    {(result.efficiency ?? []).map((entry) => (
                                        <EditableDetail
                                            key={entry.metric}
                                            label={`${entry.metric} (W/W)`}
                                            mono
                                            confidence={extraConfidence[`eff:${entry.metric}`]}
                                            tag={entry.computed ? 'Computed' : undefined}
                                            value={String(entry.value)}
                                            onChange={(value) => { markEdited(`eff:${entry.metric}`); updateEfficiency(entry.metric, value); }}
                                        />
                                    ))}
                                    {result.energyClass && <EditableDetail label="Energy class" mono confidence={extraConfidence.energyClass} value={result.energyClass} onChange={(value) => { markEdited('energyClass'); setResult((current) => current ? { ...current, energyClass: value.toUpperCase() || undefined } : current); }} />}
                                    {result.energyConsumption && (
                                        <EditableDetail
                                            label={`Energy use (${result.energyConsumption.unit})`}
                                            mono
                                            confidence={extraConfidence.energyConsumption}
                                            value={String(result.energyConsumption.value)}
                                            onChange={(value) => {
                                                markEdited('energyConsumption');
                                                const parsed = Number(value.replace(',', '.'));
                                                setResult((current) => current && current.energyConsumption ? { ...current, energyConsumption: Number.isFinite(parsed) && parsed > 0 ? { ...current.energyConsumption, value: parsed } : undefined } : current);
                                            }}
                                        />
                                    )}
                                </div>
                                {[result.gwpNote, result.co2eNote].filter(Boolean).map((note) => (
                                    <p key={note} className={result.gwpNote === note ? 'text-xs text-amber-800' : helper}>{note}</p>
                                ))}
                                {result.efficiency?.some((entry) => entry.computed) && <p className={helper}>EER computed from capacity ÷ power input; it is not printed on the plate.</p>}
                                {!(result.efficiency?.length || result.energyClass || result.energyConsumption) && (
                                    <p className={helper}>No energy efficiency or energy consumption is printed on this plate.</p>
                                )}
                            </div>
                        ) : null}

                        {result.whatGasMatch && risk && (
                            <div className="flex flex-wrap items-start justify-between gap-3 border border-[#E5E0DB] bg-[#FAFAF9] p-3">
                                <div className="min-w-0">
                                    <p className="text-xs font-semibold text-[#78716C]">Matched refrigerant</p>
                                    <p className="mt-1 font-mono text-sm font-semibold text-[#1C1917]">{result.whatGasMatch.code}</p>
                                    <p className="text-xs text-[#57534E]">{result.whatGasMatch.commonName}</p>
                                    <p className="mt-1 text-xs text-[#57534E]">{result.whatGasMatch.typicalUse}</p>
                                </div>
                                <RefrigerantRiskBadge color={risk.color} label={risk.label} />
                            </div>
                        )}

                        {!hasAnyDetails(result) && (
                            <ul className="list-inside list-disc space-y-0.5 text-xs text-[#78716C]">
                                <li>Stand square to the plate so the text is not at an angle.</li>
                                <li>Avoid glare from the flash or a window. Shade the plate with your body.</li>
                                <li>Fill the frame with the plate, then drag a box around it before scanning.</li>
                            </ul>
                        )}

                        <div className="space-y-2 border-t border-[#E5E0DB] pt-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <h4 className={heading}>
                                    Suggestions{suggestionCount > 0 && <span className="ml-1.5 font-mono text-xs font-normal text-[#78716C]">{suggestionCount}</span>}
                                </h4>
                                <button
                                    type="button"
                                    onClick={runAiCheck}
                                    disabled={aiBusy || isSaving || !result.rawText.trim()}
                                    className={COMPACT_BUTTON}
                                >
                                    {aiBusy && <LoaderCircle className={`${COMPACT_ICON} animate-spin`} aria-hidden="true" />}
                                    {aiBusy ? 'Checking…' : aiSuggestion ? 'Check again' : 'Check with AI'}
                                </button>
                            </div>

                            {brandNote && <p className="text-xs text-amber-800">{brandNote}</p>}
                            {brandSuggestions.map((name) => (
                                <div key={name} className="flex flex-wrap items-center justify-between gap-2 border border-[#E5E0DB] px-3 py-1.5">
                                    <p className="text-xs text-[#44403C]"><span className="text-[#78716C]">Manufacturer:</span> {name}</p>
                                    <button type="button" onClick={() => updateResult('manufacturer', name)} className={COMPACT_BUTTON}>Apply</button>
                                </div>
                            ))}
                            {serialNote && <p className={helper}>{serialNote}</p>}
                            {serialSuggestions.map((code) => (
                                <div key={code} className="flex flex-wrap items-center justify-between gap-2 border border-[#E5E0DB] px-3 py-1.5">
                                    <p className="min-w-0 break-all text-xs text-[#44403C]"><span className="text-[#78716C]">Barcode serial:</span> <span className="font-mono">{code}</span></p>
                                    <button type="button" onClick={() => updateResult('serialNumber', code)} className={COMPACT_BUTTON}>Apply</button>
                                </div>
                            ))}

                            {aiError && <p role="alert" className="text-xs font-medium text-red-700">{aiError}</p>}
                            {aiSuggestion && (
                                aiChanges.length > 0 ? (
                                    <>
                                        {aiChanges.map((change) => (
                                            <div key={change.field} className="border border-[#E5E0DB] px-3 py-1.5 text-xs">
                                                <p className="text-[#78716C]">{change.label}</p>
                                                <p className="font-mono text-[#44403C]">
                                                    <span className="text-[#78716C] line-through">{change.from}</span> → <span className="font-semibold text-[#1C1917]">{change.to}</span>
                                                </p>
                                            </div>
                                        ))}
                                        <button type="button" onClick={applyAiSuggestions} disabled={aiApplied} className={COMPACT_BUTTON}>
                                            {aiApplied ? 'Applied. Check the fields' : 'Apply AI suggestions'}
                                        </button>
                                    </>
                                ) : (
                                    <p className={helper}>
                                        {aiApplied ? 'AI suggestions applied. Check the fields against the plate.' : 'The AI found nothing to change in the extracted text.'}
                                    </p>
                                )
                            )}
                            {aiSuggestion?.note && <p className="text-xs text-amber-800">AI note: {aiSuggestion.note}</p>}
                            <p className="text-xs text-[#78716C]">
                                AI check sends the extracted text only, never the photo. It is optional and every value still needs checking against the plate.
                            </p>
                        </div>

                        {confirmed && <p className="text-xs font-medium text-[#44403C]">Saved to scan history.</p>}

                        <div className="flex flex-wrap items-center gap-2 border-t border-[#E5E0DB] pt-3">
                            {onUseDetails ? (
                                <button
                                    type="button"
                                    onClick={() => void sendDetails()}
                                    disabled={isSaving || !hasAnyDetails(result)}
                                    className={COMPACT_PRIMARY}
                                >
                                    {isSaving && <LoaderCircle className={`${COMPACT_ICON} animate-spin`} aria-hidden="true" />}
                                    Use These Details
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    onClick={confirmScan}
                                    disabled={isSaving || confirmed || !hasAnyDetails(result)}
                                    title={hasAnyDetails(result) ? undefined : 'Enter at least one detail from the plate before saving'}
                                    className={COMPACT_PRIMARY}
                                >
                                    {isSaving && <LoaderCircle className={`${COMPACT_ICON} animate-spin`} aria-hidden="true" />}
                                    {isSaving ? 'Saving…' : confirmed ? 'Confirmed' : 'Confirm and Save'}
                                </button>
                            )}
                            {result.refrigerantCode && onUseRefrigerant && (
                                <button
                                    type="button"
                                    onClick={() => onUseRefrigerant(result.refrigerantCode!, { amountKg: result.chargeKg })}
                                    className={COMPACT_BUTTON}
                                >
                                    <Wrench className={COMPACT_ICON} aria-hidden="true" />
                                    Use in Field Toolkit
                                </button>
                            )}
                        </div>
                    </>
                ) : (
                    <p className={helper}>Scan the plate to fill in the manufacturer, model, serial, refrigerant and factory charge.</p>
                )}
            </div>

            {!embedded && history.length > 0 && (
                <div className="space-y-2 border-t border-[#E5E0DB] pt-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className={heading}>Recent scans</h3>
                        <span className="font-mono text-xs text-[#78716C]">{history.length} saved</span>
                    </div>
                    <div className="hidden grid-cols-[150px_80px_minmax(0,1fr)_minmax(0,1fr)_auto] gap-3 px-3 text-xs font-semibold text-[#78716C] sm:grid">
                        <span>Date</span><span>Refrigerant</span><span>Model</span><span>Serial</span><span className="w-16">Status</span>
                    </div>
                    <ul className="divide-y divide-[#E5E0DB] border border-[#E5E0DB] bg-white">
                        {history.map((scan) => (
                            <li key={scan.id} className="grid grid-cols-2 items-center gap-x-3 gap-y-1 px-3 py-2 text-xs text-[#44403C] sm:grid-cols-[150px_80px_minmax(0,1fr)_minmax(0,1fr)_auto]">
                                <span className="font-mono text-[#78716C]">{formatScanDate(scan.createdAt)}</span>
                                <span className="font-mono">{scan.refrigerantCode || '-'}</span>
                                <span className="min-w-0 truncate" title={scan.manufacturer || undefined}>{scan.model || scan.manufacturer || 'Unknown'}</span>
                                <span className="min-w-0 truncate font-mono">{scan.serialNumber || '-'}</span>
                                <span className={`${BADGE_SIZE} w-16 justify-center border-[#E5E0DB] bg-[#FAFAF9] text-[#44403C]`}>Saved</span>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </section>
    );
}

function hasPlateExtras(record: OcrScanRecord): boolean {
    return [record.gwp, record.co2eTonnes, record.ratedCurrentA, record.frequencyHz, record.psLowBar, record.psHighBar, record.ipRating, record.manufactureDate, record.energyClass, record.energyConsumption]
        .some((value) => value !== undefined) || (record.efficiency?.length ?? 0) > 0;
}

function ReadQuality({ value }: { value?: number }) {
    if (typeof value !== 'number') return null;
    const percent = Math.round(value * 100);
    const tone = percent >= 75
        ? 'border-[#E5E0DB] bg-[#FAFAF9] text-[#44403C]'
        : percent >= 45
            ? 'border-amber-200 bg-amber-50 text-amber-800'
            : 'border-red-200 bg-red-50 text-red-700';
    return <span className={`${BADGE_SIZE} font-mono ${tone}`}>{percent}% read quality</span>;
}

function EditableDetail({ label, value, confidence, onChange, mono, tag }: { label: string; value: string; confidence?: number; onChange: (value: string) => void; mono?: boolean; tag?: string }) {
    // Only flag fields that have a value; "Not detected" already says it all for empty ones.
    const unsure = !tag && value !== '' && (confidence === undefined || confidence < LOW_CONFIDENCE);

    return (
        <label className="block min-w-0">
            <span className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#78716C]">{label}</span>
                {tag && value !== '' && <span className="border border-[#E5E0DB] bg-[#FAFAF9] px-1.5 text-[11px] font-semibold leading-4 text-[#57534E]">{tag}</span>}
                {unsure && <span className="border border-amber-200 bg-amber-50 px-1.5 text-[11px] font-semibold leading-4 text-amber-800">Check</span>}
            </span>
            <input
                value={value}
                onChange={(event) => onChange(event.target.value)}
                placeholder="Not detected"
                className={`mt-1 ${controlClass('input', { size: 'sm', mono, className: `!h-8 !rounded-none !text-sm ${unsure ? '!border-amber-400' : ''}` })}`}
            />
        </label>
    );
}
