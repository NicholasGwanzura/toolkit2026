'use client';

import { useState, type FormEvent } from 'react';
import { Camera, ChevronDown } from 'lucide-react';
import { Dialog } from '@/components/course-management/Dialog';
import { RefrigerantAutocomplete, refrigerantLabel } from '@/components/RefrigerantAutocomplete';
import { ZIMBABWE_PROVINCES } from '@/constants/registry';
import { createEquipmentRecord, searchRefrigerantsOnce, updateEquipmentRecord } from '@/lib/api';
import { OcrNameplateScanner, type ScannedDetails } from '@/components/OcrNameplateScanner';
import { COMPACT_BUTTON, COMPACT_ICON } from '@/components/ui/compact';
import { ELECTRICAL_SCAN_KEYS, describeScanMerge, mergeScanIntoForm, pickRefrigerantMatch } from '@/lib/equipment-scan-merge';
import { SAFETY_CLASSES } from '@/lib/equipment-record';
import { findCommonRefrigerant, safetyClassFor, searchCommonRefrigerants } from '@/lib/common-refrigerants';
import type { EquipmentRecord, Refrigerant } from '@/types/index';
import { controlClass } from '@/components/ui/field-styles';

const field = controlClass('input', { className: 'mt-1' });
const labelClass = 'block text-sm font-semibold text-[#44403C]';
const unitClass = 'ml-1 font-mono text-xs font-normal text-[#78716C]';
const num = (value: string) => (value.trim() === '' ? undefined : Number(value));

/** The catalogue gas for a plate's code: the live catalogue first, the built-in list if it cannot be reached. */
async function resolvePlateGas(code: string): Promise<Refrigerant | null> {
  try {
    const found = pickRefrigerantMatch((await searchRefrigerantsOnce({ q: code, pageSize: 20 })).data, code);
    if (found) return found;
  } catch {
    // Fall through to the built-in list.
  }
  return pickRefrigerantMatch(searchCommonRefrigerants(code), code);
}

/** Adds equipment to the register, or edits it when given a record. */
export function AddEquipmentDialog({ record, onClose, onSaved }: { record?: EquipmentRecord; onClose: () => void; onSaved: (equipmentId: string) => void }) {
  const [form, setForm] = useState({
    equipmentId: record?.equipmentId ?? '',
    clientName: record?.clientName ?? '',
    province: record?.province ?? '',
    manufacturer: record?.manufacturer ?? '',
    model: record?.model ?? '',
    serialNumber: record?.serialNumber ?? '',
    ashraeSafetyClass: record?.ashraeSafetyClass ?? '',
    lastServiceDate: record?.lastServiceDate ?? '',
    nextServiceDue: record?.nextServiceDue ?? '',
    chargeKg: record?.chargeKg != null ? String(record.chargeKg) : '',
    ratedPowerKw: record?.ratedPowerKw != null ? String(record.ratedPowerKw) : '',
    voltageV: record?.voltageV != null ? String(record.voltageV) : '',
    phase: record?.phase ?? '',
    coolingCapacityKw: record?.coolingCapacityKw != null ? String(record.coolingCapacityKw) : '',
  });
  const [scanOpen, setScanOpen] = useState(false);
  const [scanNote, setScanNote] = useState('');
  const [gasOpen, setGasOpen] = useState(Boolean(record && (record.refrigerantType || record.chargeKg || record.ratedPowerKw || record.voltageV || record.phase || record.coolingCapacityKw)));
  const [refrigerant, setRefrigerant] = useState<Refrigerant | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  // The class comes from the gas and is locked. It is only chosen by hand when the gas has none on record.
  const gasClass = refrigerant ? safetyClassFor(refrigerant) : findCommonRefrigerant(record?.refrigerantType)?.safetyClass;
  const safetyClass = gasClass ?? form.ashraeSafetyClass;
  const hasGas = Boolean(refrigerant || record?.refrigerantType);
  const chooseRefrigerant = (next: Refrigerant | null, keepClass = '') => {
    setRefrigerant(next);
    setForm((current) => ({ ...current, ashraeSafetyClass: safetyClassFor(next) ?? keepClass }));
  };
  const set = (key: keyof typeof form) => (event: { target: { value: string } }) => setForm((current) => ({ ...current, [key]: event.target.value }));

  // A scan only pre-fills: typed values stay, and the technician is told what happened.
  const applyScan = async (details: ScannedDetails) => {
    const asText = (value: number | string | undefined) => (value === undefined ? undefined : String(value));
    const merged = mergeScanIntoForm(form, {
      manufacturer: details.manufacturer,
      model: details.model,
      serialNumber: details.serialNumber,
      chargeKg: asText(details.chargeKg),
      ratedPowerKw: asText(details.ratedPowerKw),
      voltageV: asText(details.voltageV),
      phase: details.phase,
      coolingCapacityKw: asText(details.coolingCapacityKw),
    });
    setForm(merged.values);
    let note = describeScanMerge(merged.filled, merged.kept);
    // The class locks to the chosen gas. A scanned class only fills it when the gas has none on record and the field is empty.
    let gasHasClass = Boolean(gasClass);
    let openGas = merged.filled.some((key) => ELECTRICAL_SCAN_KEYS.includes(key));
    if (details.refrigerantCode) {
      if (hasGas) {
        note += ' Kept your refrigerant.';
      } else {
        openGas = true;
        const gas = await resolvePlateGas(details.refrigerantCode);
        if (gas) {
          gasHasClass = Boolean(safetyClassFor(gas));
          chooseRefrigerant(gas, merged.values.ashraeSafetyClass);
          note += ` Set refrigerant to ${refrigerantLabel(gas)}.`;
        } else {
          note += ` Refrigerant ${details.refrigerantCode} from the plate isn't in the catalogue — pick it below.`;
        }
      }
    }
    if (details.safetyClass && !gasHasClass) {
      if (merged.values.ashraeSafetyClass.trim()) {
        note += ' Kept your safety class.';
      } else {
        setForm((current) => ({ ...current, ashraeSafetyClass: current.ashraeSafetyClass || details.safetyClass! }));
        note += ' Filled safety class.';
        openGas = true;
      }
    }
    if (openGas) setGasOpen(true);
    setScanNote(note);
    setScanOpen(false);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      // Editing keeps the current gas unless a new one was chosen.
      const body = {
        ...form,
        ashraeSafetyClass: safetyClass,
        chargeKg: num(form.chargeKg),
        ratedPowerKw: num(form.ratedPowerKw),
        voltageV: num(form.voltageV),
        coolingCapacityKw: num(form.coolingCapacityKw),
        phase: form.phase || undefined,
        refrigerantId: refrigerant ? refrigerant.id : record?.refrigerantId,
        refrigerantType: refrigerant ? refrigerantLabel(refrigerant) : record?.refrigerantType ?? '',
      };
      const saved = record ? await updateEquipmentRecord(record.id, body) : await createEquipmentRecord(body);
      onSaved(saved.equipmentId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the equipment.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog isOpen onOpenChange={(open) => { if (!open && !busy) onClose(); }} size="lg" title={record ? `Edit ${record.equipmentId}` : 'Add equipment'} description="Service alerts come from the dates you enter.">
      <>
      {/* Outside the form so Enter in a scanner field never submits the equipment. */}
        <div className="mb-4 space-y-2">
          <button type="button" onClick={() => setScanOpen((open) => !open)} aria-expanded={scanOpen} className={COMPACT_BUTTON}>
            <Camera className={COMPACT_ICON} aria-hidden="true" />
            {scanOpen ? 'Hide Scanner' : 'Scan Nameplate'}
          </button>
          {scanNote && !scanOpen && <p role="status" className="text-xs text-[#57534E]">{scanNote}</p>}
          {scanOpen && (
            <div className="border border-[#E5E0DB] p-3">
              <OcrNameplateScanner embedded onUseDetails={(details) => void applyScan(details)} />
            </div>
          )}
        </div>
      <form onSubmit={(event) => void submit(event)} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={labelClass}>Equipment ID (required)<input required value={form.equipmentId} onChange={set('equipmentId')} placeholder="e.g. CR-014" className={field} /></label>
          <label className={labelClass}>Client (required)<input required value={form.clientName} onChange={set('clientName')} className={field} /></label>
          <label className={labelClass}>Province (required)
            <select required value={form.province} onChange={set('province')} className={field}>
              <option value="">Choose a province</option>
              {ZIMBABWE_PROVINCES.map((province) => <option key={province.id} value={province.name}>{province.name}</option>)}
            </select>
          </label>
          <label className={labelClass}>Last service (required)<input required type="date" value={form.lastServiceDate} onChange={set('lastServiceDate')} className={field} /></label>
          <label className={labelClass}>Next service due (required)<input required type="date" value={form.nextServiceDue} onChange={set('nextServiceDue')} className={field} /></label>
          <label className={labelClass}>Manufacturer<input value={form.manufacturer} onChange={set('manufacturer')} className={field} /></label>
          <label className={labelClass}>Model<input value={form.model} onChange={set('model')} className={field} /></label>
          <label className={labelClass}>Serial number<input value={form.serialNumber} onChange={set('serialNumber')} className={field} /></label>
        </div>
        <section className="border border-[#E5E0DB]">
          <button type="button" onClick={() => setGasOpen((open) => !open)} aria-expanded={gasOpen} className="flex w-full items-center justify-between px-3 py-2.5 text-left text-sm font-semibold text-[#1C1917]">
            Refrigerant &amp; Electrical (optional)
            <ChevronDown className={`h-4 w-4 transition-transform ${gasOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
          </button>
          {gasOpen && (
            <div className="grid gap-4 border-t border-[#E5E0DB] p-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <p className={`${labelClass} mb-1`}>Refrigerant</p>
                <RefrigerantAutocomplete value={refrigerant} onSelect={chooseRefrigerant} placeholder={record?.refrigerantType ? `Current: ${record.refrigerantType}. Search to change` : 'Search gas, e.g. R290, R-32'} />
              </div>
              {hasGas && (
                <label className={labelClass}>Refrigerant safety class (required)
                  <select required value={safetyClass} onChange={set('ashraeSafetyClass')} disabled={Boolean(gasClass)} className={`${field} disabled:bg-[#F5F5F4]`}>
                    <option value="">Choose a class</option>
                    {SAFETY_CLASSES.map((item) => <option key={item} value={item}>{item}</option>)}
                  </select>
                  {gasClass && <span className="mt-1 block text-xs font-normal text-[#57534E]">Set by the refrigerant.</span>}
                </label>
              )}
              <label className={labelClass}>Charge<span className={unitClass}>kg</span><input type="number" inputMode="decimal" min="0" step="any" value={form.chargeKg} onChange={set('chargeKg')} className={field} /></label>
              <label className={labelClass}>Rated power<span className={unitClass}>kW</span><input type="number" inputMode="decimal" min="0" step="any" value={form.ratedPowerKw} onChange={set('ratedPowerKw')} className={field} /></label>
              <label className={labelClass}>Voltage<span className={unitClass}>V</span><input type="number" inputMode="decimal" min="0" step="any" value={form.voltageV} onChange={set('voltageV')} className={field} /></label>
              <label className={labelClass}>Phase
                <select value={form.phase} onChange={set('phase')} className={field}>
                  <option value="">Not recorded</option>
                  <option value="single">Single phase</option>
                  <option value="three">Three phase</option>
                </select>
              </label>
              <label className={labelClass}>Cooling capacity<span className={unitClass}>kW</span><input type="number" inputMode="decimal" min="0" step="any" value={form.coolingCapacityKw} onChange={set('coolingCapacityKw')} className={field} /></label>
            </div>
          )}
        </section>
        {error && <p role="alert" className="text-sm font-medium text-red-700">{error}</p>}
        <div className="flex justify-end gap-2 border-t border-[#E5E0DB] pt-4">
          <button type="button" onClick={onClose} disabled={busy} className="min-h-11 rounded-lg border border-[#D6D3D1] bg-white px-4 text-sm font-semibold text-[#1C1917] hover:bg-[#FAFAF9]">Cancel</button>
          <button type="submit" disabled={busy} className="min-h-11 rounded-lg bg-[#B45309] px-4 text-sm font-semibold text-white hover:bg-[#92400E] disabled:opacity-60">{busy ? 'Saving…' : record ? 'Save Changes' : 'Add Equipment'}</button>
        </div>
      </form>
      </>
    </Dialog>
  );
}
