'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Camera, X } from 'lucide-react';
import { createCocRequest, updateInstallation, useEquipmentRecords } from '@/lib/api';
import { COC_SECTOR_HELP, MAX_CHARGE_KG, MAX_COC_PHOTOS, SECTORS, SECTOR_LABELS, isCocEligible, isSector, sectorLabel, validateCocRequest, type Sector } from '@/lib/coc-eligibility';
import { MAX_UPLOAD_BYTES, formatMb } from '@/lib/upload-limits';
import { formatDay } from '@/lib/format-date';
import { RefrigerantAutocomplete, refrigerantLabel } from '@/components/RefrigerantAutocomplete';
import { GasDetailsCard, loadRefrigerant, resolveGasByCode } from '@/components/refrigerant/GasDetailsCard';
import { Modal } from '@/components/ui/Modal';
import { Steps } from '@/components/ui/Steps';
import { DetailList } from '@/components/ui/DetailList';
import { Checkbox, Input, Select } from '@/components/ui/Field';
import { Notice } from '@/components/dashboard/DashboardCard';
import { BTN_PRIMARY, BTN_SECONDARY } from '@/components/supplier/styles';
import { cn } from '@/lib/utils';
import { JobTypeLabels, type Installation, type Refrigerant } from '@/types/index';

const STEPS = [
    { id: 'installation', label: 'Choose Installation', hint: 'Which job the certificate is for' },
    { id: 'evidence', label: 'Gas And Evidence', hint: 'Refrigerant, charge and photos' },
    { id: 'review', label: 'Review And Certify', hint: 'Check, then submit' },
];

const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const checklistDone = (i: Installation) => {
    const snapshot = i.checklistSnapshot;
    return !!snapshot && snapshot.totalItems > 0 && snapshot.completedItems === snapshot.totalItems;
};

/** Installations that still have a CoC to request: not yet requested, checklist complete, with a site. */
export const requestable = (installations: readonly Installation[]) =>
    installations.filter((i) => !i.cocRequested && checklistDone(i) && !!i.location?.trim());

type Errors = { installation?: string; gas?: string; charge?: string; photos?: string; certify?: string };

export interface RequestCocFlowProps {
    installations: readonly Installation[];
    initialInstallationId?: string;
    onClose: () => void;
    onSubmitted: (message: string) => void;
}

/** The 3-step CoC request: Choose Installation, Gas And Evidence, Review And Certify. Mount it to open it. */
export function RequestCocFlow({ installations, initialInstallationId, onClose, onSubmitted }: RequestCocFlowProps) {
    const { data: equipment } = useEquipmentRecords();
    const candidates = useMemo(() => requestable(installations), [installations]);
    const eligible = candidates.filter((i) => isCocEligible(i.sector));
    const needSector = candidates.filter((i) => !isSector(i.sector));

    const [step, setStep] = useState(0);
    const [installationId, setInstallationId] = useState(initialInstallationId ?? '');
    const [gas, setGas] = useState<Refrigerant | null>(null);
    const [chargeKg, setChargeKg] = useState('');
    const [serialNumber, setSerialNumber] = useState('');
    const [newPhotos, setNewPhotos] = useState<string[]>([]);
    const [certified, setCertified] = useState(false);
    const [errors, setErrors] = useState<Errors>({});
    const [notice, setNotice] = useState('');
    const [submitError, setSubmitError] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [settingSector, setSettingSector] = useState<string | null>(null);
    const fileInput = useRef<HTMLInputElement>(null);

    const selected = eligible.find((i) => i.id === installationId) ?? null;
    const savedPhotos = selected?.imageCount ?? selected?.images.length ?? 0;
    const photoTotal = savedPhotos + newPhotos.length;

    // Start from what the linked equipment record already says about its gas and serial number.
    useEffect(() => {
        if (!selected?.equipmentId) return;
        const record = (equipment ?? []).find((e) => e.id === selected.equipmentId);
        if (!record) return;
        let cancelled = false;
        setSerialNumber((current) => current || record.serialNumber || '');
        const found = record.refrigerantId
            ? loadRefrigerant(record.refrigerantId).catch(() => null)
            : record.refrigerantType ? resolveGasByCode(record.refrigerantType).catch(() => null) : Promise.resolve(null);
        void found.then((g) => { if (!cancelled && g) setGas((current) => current ?? g); });
        return () => { cancelled = true; };
    }, [selected?.equipmentId, equipment]);

    const setSector = async (installation: Installation, sector: Sector) => {
        setSettingSector(installation.id);
        setNotice('');
        try {
            await updateInstallation(installation.id, { sector });
            if (sector === 'domestic') setNotice(`${installation.clientName} is domestic, so it is not eligible for a Certificate of Conformity.`);
        } catch (err) {
            setNotice(err instanceof Error ? err.message : 'The sector could not be saved. Try again.');
        } finally {
            setSettingSector(null);
        }
    };

    const addPhotos = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(event.target.files ?? []);
        event.target.value = '';
        if (files.length === 0) return;
        if (photoTotal + files.length > MAX_COC_PHOTOS) return setErrors((c) => ({ ...c, photos: `An installation can hold up to ${MAX_COC_PHOTOS} photos.` }));
        const tooBig = files.find((f) => f.size > MAX_UPLOAD_BYTES);
        if (tooBig) return setErrors((c) => ({ ...c, photos: `${tooBig.name} is ${formatMb(tooBig.size)} MB. Photos must be 5 MB or less.` }));
        const wrong = files.find((f) => !PHOTO_TYPES.includes(f.type));
        if (wrong) return setErrors((c) => ({ ...c, photos: `${wrong.name} is not a JPEG, PNG or WebP photo.` }));
        try {
            const urls = await Promise.all(files.map((file) => new Promise<string>((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => (typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('unreadable')));
                reader.onerror = () => reject(new Error('unreadable'));
                reader.readAsDataURL(file);
            })));
            setNewPhotos((prev) => [...prev, ...urls]);
            setErrors((c) => ({ ...c, photos: undefined }));
        } catch {
            setErrors((c) => ({ ...c, photos: 'A photo could not be read. Try again.' }));
        }
    };

    const validate = (index: number): Errors => {
        const next: Errors = {};
        if (index === 0 && !selected) next.installation = 'Choose an installation to continue.';
        if (index === 1) {
            const result = validateCocRequest({ sector: selected?.sector, refrigerantCode: gas ? refrigerantLabel(gas) : '', chargeKg, photoCount: photoTotal });
            if (!result.ok) {
                if (!gas) next.gas = result.error;
                else if (/charge/i.test(result.error)) next.charge = result.error;
                else next.photos = result.error;
            }
        }
        if (index === 2 && !certified) next.certify = 'Confirm the certification to submit.';
        return next;
    };

    const goTo = (target: number) => {
        for (let index = step; index < target; index++) {
            const found = validate(index);
            if (Object.keys(found).length > 0) {
                setErrors(found);
                setStep(index);
                return;
            }
        }
        setErrors({});
        setSubmitError('');
        setStep(target);
    };

    const submit = async () => {
        const problem = [0, 1, 2].find((index) => Object.keys(validate(index)).length > 0);
        if (problem !== undefined) { setErrors(validate(problem)); setStep(problem); return; }
        if (!selected || !gas) return;
        setSubmitting(true);
        setSubmitError('');
        try {
            // New photos join the installation first, so the certificate and the installation share one set of evidence.
            if (newPhotos.length > 0) {
                await updateInstallation(selected.id, { addImages: newPhotos });
                setNewPhotos([]);
            }
            await createCocRequest({
                installationId: selected.id,
                clientName: selected.clientName,
                location: selected.location ?? '',
                equipmentType: JobTypeLabels[selected.jobType] ?? selected.jobType,
                serialNumber: serialNumber.trim() || undefined,
                installationDate: selected.installationDate.slice(0, 10),
                details: selected.jobDetails || undefined,
                refrigerantCode: refrigerantLabel(gas),
                refrigerantId: gas.id,
                chargeKg: Number(chargeKg),
                complianceCheck: certified,
            });
            onSubmitted(`Certificate request for ${selected.clientName} sent to HEVACRAZ for review. You will be notified of the decision.`);
        } catch (err) {
            setSubmitError(err instanceof Error ? err.message : 'The request could not be submitted. Try again.');
            setSubmitting(false);
        }
    };

    const lastStep = step === 2;

    return (
        <Modal
            open
            onClose={onClose}
            title="Request Certificate"
            description="Choose the installation, add the gas and photos, then send it for HEVACRAZ review."
            size="lg"
            footer={
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <button type="button" onClick={step === 0 ? onClose : () => goTo(step - 1)} className={BTN_SECONDARY}>
                        {step === 0 ? 'Cancel' : (<><ArrowLeft className="h-4 w-4" aria-hidden="true" />Back</>)}
                    </button>
                    <button type="submit" form="coc-flow-form" disabled={submitting} className={BTN_PRIMARY}>
                        {lastStep ? (submitting ? 'Submitting…' : 'Submit For HEVACRAZ Review') : (<>Continue<ArrowRight className="h-4 w-4" aria-hidden="true" /></>)}
                    </button>
                </div>
            }
        >
            <form
                id="coc-flow-form"
                noValidate
                onSubmit={(event) => { event.preventDefault(); if (lastStep) void submit(); else goTo(step + 1); }}
                className="space-y-6"
            >
                <Steps steps={STEPS} current={step} onStepClick={(index) => { setSubmitError(''); setStep(index); }} />

                {step === 0 && (
                    <div className="space-y-5">
                        <p className="text-sm text-[#44403C]">{COC_SECTOR_HELP}</p>
                        {notice && <Notice tone="info" role="status">{notice}</Notice>}

                        {eligible.length > 0 && (
                            <fieldset className="space-y-2">
                                <legend className="text-sm font-semibold text-[#1C1917]">Ready For A Certificate</legend>
                                <div className="grid grid-cols-1 gap-2">
                                    {eligible.map((i) => {
                                        const on = i.id === installationId;
                                        const photos = i.imageCount ?? i.images.length;
                                        return (
                                            <button
                                                key={i.id}
                                                type="button"
                                                aria-pressed={on}
                                                onClick={() => { setInstallationId(i.id); setErrors({}); }}
                                                className={cn(
                                                    'flex flex-col gap-2 border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309]',
                                                    on ? 'border-[#1C1917] bg-[#FAFAF9]' : 'border-[#E5E0DB] bg-white hover:border-[#1C1917]',
                                                )}
                                            >
                                                <span className="text-sm font-semibold text-[#1C1917]">{i.clientName}</span>
                                                <DetailList
                                                    columns={3}
                                                    items={[
                                                        { label: 'Site', value: i.location },
                                                        { label: 'Sector', value: sectorLabel(i.sector) },
                                                        { label: 'Equipment', value: JobTypeLabels[i.jobType] ?? i.jobType },
                                                        { label: 'Installed', value: formatDay(i.installationDate), mono: true },
                                                        { label: 'Checklist', value: `${i.checklistSnapshot?.completedItems ?? 0} of ${i.checklistSnapshot?.totalItems ?? 0} done`, mono: true },
                                                        { label: 'Photos', value: String(photos), mono: true },
                                                    ]}
                                                />
                                            </button>
                                        );
                                    })}
                                </div>
                            </fieldset>
                        )}

                        {needSector.length > 0 && (
                            <fieldset className="space-y-2">
                                <legend className="text-sm font-semibold text-[#1C1917]">Needs A Sector</legend>
                                <p className="text-xs text-[#57534E]">These were recorded before the sector was asked. Set it to see whether they can have a certificate.</p>
                                {needSector.map((i) => (
                                    <div key={i.id} className="flex flex-col gap-3 border border-[#E5E0DB] bg-white p-3 sm:flex-row sm:items-end sm:justify-between">
                                        <div className="min-w-0">
                                            <p className="text-sm font-semibold text-[#1C1917]">{i.clientName}</p>
                                            <p className="text-xs text-[#57534E]">{i.location}</p>
                                        </div>
                                        <Select
                                            label="Sector"
                                            value=""
                                            disabled={settingSector === i.id}
                                            onChange={(event) => { if (isSector(event.target.value)) void setSector(i, event.target.value); }}
                                            wrapperClassName="sm:w-48"
                                        >
                                            <option value="">Choose a sector</option>
                                            {SECTORS.map((s) => <option key={s} value={s}>{SECTOR_LABELS[s]}</option>)}
                                        </Select>
                                    </div>
                                ))}
                            </fieldset>
                        )}

                        {eligible.length === 0 && needSector.length === 0 && (
                            <Notice tone="info">
                                No installation is ready. A certificate needs a commercial or industrial installation with a site and a complete checklist.
                            </Notice>
                        )}
                        {errors.installation && <p role="alert" className="text-xs text-red-700">{errors.installation}</p>}
                    </div>
                )}

                {step === 1 && selected && (
                    <div className="space-y-5">
                        <div className="space-y-1">
                            <label htmlFor="coc-gas-search" className="block text-sm font-medium text-[#1C1917]">Refrigerant</label>
                            <RefrigerantAutocomplete
                                label="Search Refrigerants"
                                value={gas}
                                onSelect={(g) => { setGas(g); setErrors((c) => ({ ...c, gas: undefined })); }}
                                placeholder="Search a refrigerant, for example R-404A"
                            />
                            {errors.gas && <p role="alert" className="text-xs text-red-700">{errors.gas}</p>}
                        </div>
                        {gas && <GasDetailsCard refrigerant={gas} />}

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <Input
                                id="coc-charge"
                                label="Charge (kg)"
                                type="number"
                                min="0.01"
                                max={MAX_CHARGE_KG}
                                step="0.01"
                                inputMode="decimal"
                                mono
                                value={chargeKg}
                                onChange={(event) => { setChargeKg(event.target.value); setErrors((c) => ({ ...c, charge: undefined })); }}
                                error={errors.charge}
                                hint="Total refrigerant in the system, for example 12"
                            />
                            <Input
                                id="coc-serial"
                                label="Serial Number"
                                optional
                                maxLength={100}
                                mono
                                value={serialNumber}
                                onChange={(event) => setSerialNumber(event.target.value)}
                                hint="From the unit nameplate"
                            />
                        </div>

                        <div className="space-y-2">
                            <p className="text-sm font-medium text-[#1C1917]">Evidence Photos</p>
                            <p className="text-sm text-[#44403C]">
                                {savedPhotos > 0
                                    ? <>This installation already has <span className="font-mono">{savedPhotos}</span> photo{savedPhotos === 1 ? '' : 's'}. Add more if they help the reviewer.</>
                                    : 'This installation has no photos yet. Add at least one photo of the finished work.'}
                            </p>
                            <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={addPhotos} className="hidden" aria-label="Add evidence photos" />
                            <button type="button" onClick={() => fileInput.current?.click()} className={BTN_SECONDARY}>
                                <Camera className="h-4 w-4" aria-hidden="true" />
                                Add Photos
                            </button>
                            <p className="text-xs text-[#57534E]">JPEG, PNG or WebP, 5 MB each.</p>
                            {newPhotos.length > 0 && (
                                <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5">
                                    {newPhotos.map((image, index) => (
                                        <li key={index} className="relative overflow-hidden border border-[#E5E0DB] bg-[#F5F5F4]">
                                            {/* eslint-disable-next-line @next/next/no-img-element */}
                                            <img src={image} alt={`New evidence photo ${index + 1}`} className="h-20 w-full object-cover" />
                                            <button type="button" onClick={() => setNewPhotos((prev) => prev.filter((_, i) => i !== index))} aria-label={`Remove photo ${index + 1}`} className="absolute right-1 top-1 flex h-8 w-8 items-center justify-center bg-[#1C1917]/80 text-white hover:bg-[#1C1917]">
                                                <X className="h-4 w-4" aria-hidden="true" />
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            )}
                            {errors.photos && <p role="alert" className="text-xs text-red-700">{errors.photos}</p>}
                        </div>
                    </div>
                )}

                {step === 2 && selected && gas && (
                    <div className="space-y-5">
                        {submitError && <Notice tone="danger" role="alert">{submitError}</Notice>}
                        <DetailList
                            columns={2}
                            items={[
                                { label: 'Client', value: selected.clientName },
                                { label: 'Site', value: selected.location },
                                { label: 'Sector', value: sectorLabel(selected.sector) },
                                { label: 'Equipment', value: JobTypeLabels[selected.jobType] ?? selected.jobType },
                                { label: 'Installation Date', value: formatDay(selected.installationDate), mono: true },
                                { label: 'Refrigerant', value: refrigerantLabel(gas), mono: true },
                                { label: 'Charge', value: `${Number(chargeKg).toLocaleString('en-GB')} kg`, mono: true },
                                { label: 'Serial Number', value: serialNumber.trim() || 'Not provided', mono: !!serialNumber.trim() },
                                { label: 'Checklist', value: `${selected.checklistSnapshot?.completedItems ?? 0} of ${selected.checklistSnapshot?.totalItems ?? 0} items done`, mono: true },
                                { label: 'Evidence Photos', value: String(photoTotal), mono: true },
                            ]}
                        />
                        <div className="border border-[#E5E0DB] bg-[#FAFAF9] p-4">
                            <Checkbox
                                id="coc-certify"
                                checked={certified}
                                onChange={(event) => { setCertified(event.target.checked); setErrors({}); }}
                                error={errors.certify}
                                label="I certify that this installation complies with the Zimbabwe National Refrigeration Standards and that all safety protocols for high-pressure systems were followed."
                            />
                        </div>
                        <p className="text-sm text-[#44403C]">HEVACRAZ reviews the request and notifies you of the decision.</p>
                    </div>
                )}
            </form>
        </Modal>
    );
}
