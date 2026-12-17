'use client';

import type { SizingInputs } from '@/types/index';
import { SIZING_LIMITS, type SizingValidation } from '@/lib/sizing-validation';
import type { SiteSelection } from '@/lib/sizing-session';
import { CLIMATE_LEVELS, findTown, type SiteConditions } from '@/lib/zimbabwe-climate';
import { Lock } from 'lucide-react';
import { COMPACT_BUTTON } from '@/components/ui/compact';
import { Field, GroupTitle, HelpNote } from '../fields';
import { SiteConditionsPicker } from '../SiteConditions';
import { ProductTargetRangeField } from '../ProductTargetRange';
import { batchCapacity, otherHeatIncluded } from '@/lib/sizing-presets';

interface Props {
  inputs: SizingInputs;
  update: (patch: Partial<SizingInputs>) => void;
  errors: SizingValidation['fieldErrors'];
  /** No longer shown on this step; room temperature and humidity are both set in step 1. */
  roomTempC: number;
  site: SiteSelection;
  onPickSite: (site: SiteSelection, conditions: SiteConditions) => void;
}

/** Step 2: the weather the plant works against, the product, and the other heat sources. */
export function ConditionsStep({ inputs, update, errors, site, onPickSite }: Props) {
  const capacity = batchCapacity(inputs);
  const blasting = inputs.processingMode === 'BLASTING';
  const limit = SIZING_LIMITS;

  const current: SiteConditions = { ambientTemp: inputs.ambientTemp, ambientRH: inputs.ambientRH, sitePressureKpa: inputs.sitePressureKpa };
  // A picked town sets all three from its climate record and altitude, so they are locked while it is picked.
  const town = findTown(site.townId ?? '');
  const source = town ? `From ${town.town} (${town.altitudeM} m) · ${CLIMATE_LEVELS[site.level].label}` : '';

  return (
    <div className="space-y-6">
      <section className="space-y-4">
        <SiteConditionsPicker site={site} current={current} onPick={onPickSite} />
        {town ? (
          <div className="space-y-2">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <LockedValue label="Outdoor Air Temperature" value={inputs.ambientTemp} unit="°C" />
              <LockedValue label="Outdoor Humidity" value={inputs.ambientRH} unit="%" />
              <LockedValue label="Site Pressure" value={inputs.sitePressureKpa} unit="kPa" />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-mono text-xs text-[#78716C]">{source}</p>
              <button type="button" onClick={() => onPickSite({ townId: null, level: site.level }, current)} className={COMPACT_BUTTON}>
                Enter By Hand
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Field label="Outdoor Air Temperature" unit="°C" min={limit.ambientTemp.min} max={limit.ambientTemp.max} value={inputs.ambientTemp} onChange={(v) => update({ ambientTemp: v })} error={errors.ambientTemp} />
            <Field label="Outdoor Humidity" unit="%" min={0} max={100} value={inputs.ambientRH} onChange={(v) => update({ ambientRH: v })} error={errors.ambientRH} />
            <Field label="Site Pressure" unit="kPa" min={limit.sitePressureKpa.min} max={limit.sitePressureKpa.max} value={inputs.sitePressureKpa} onChange={(v) => update({ sitePressureKpa: v })} error={errors.sitePressureKpa} hint="Pick a town to set this from its altitude." />
          </div>
        )}
      </section>

      <section className="space-y-3 border-t border-[#E5E0DB] pt-6">
        <GroupTitle hint="The product that has to be cooled in each batch. Replace the example food properties with product data.">Product Batch</GroupTitle>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Entering Product Temperature" unit="°C" value={inputs.productTemp} onChange={(v) => update({ productTemp: v })} error={errors.productTemp} />
          <ProductTargetRangeField inputs={inputs} update={update} error={errors.productTargetTempC} />
          {capacity ? (
            <div>
              <LockedValue label="Batch Mass (Permissible Load)" value={capacity.permissibleKg} unit="kg" lockedBy="Set by the freezer size" />
              <p className="mt-1 text-xs leading-5 text-[#78716C]">
                {capacity.source === 'rated' ? 'Rated maximum for this freezer.' : 'Estimated from the C40 (200 kg) by volume.'} Locked for C-series freezers.
              </p>
            </div>
          ) : (
            <Field label="Batch Mass" unit="kg" min={0} value={inputs.productMass} onChange={(v) => update({ productMass: v })} error={errors.productMass} />
          )}
          <Field
            label="Pull-Down Time"
            unit="h"
            min={0.1}
            value={blasting ? inputs.blastCycleDurationMinutes / 60 : inputs.loadingTimeHours}
            onChange={(v) => update({ loadingTimeHours: v, ...(blasting ? { blastCycleDurationMinutes: v * 60 } : {}) })}
            error={blasting ? errors.blastCycleDurationMinutes : errors.loadingTimeHours}
            hint="Hours to bring the batch to its final temperature."
          />
        </div>
        <details className="rounded-md border border-[#E5E0DB] bg-[#FAFAF9]">
          <summary className="flex min-h-12 cursor-pointer items-center px-3 text-sm font-semibold">Product Properties</summary>
          <div className="space-y-3 border-t border-[#E5E0DB] p-3">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Specific Heat Above Freezing" unit="kJ/kg·K" min={0.01} value={inputs.productCp} onChange={(v) => update({ productCp: v })} error={errors.productCp} />
              <Field label="Specific Heat Below Freezing" unit="kJ/kg·K" min={0.01} value={inputs.productCpFrozen} onChange={(v) => update({ productCpFrozen: v })} error={errors.productCpFrozen} />
              <Field label="Freezing Point" unit="°C" value={inputs.productFreezingPointC} onChange={(v) => update({ productFreezingPointC: v })} error={errors.productFreezingPointC} />
              <Field label="Water Fraction" unit="0 to 1" min={0} max={1} step={0.05} value={inputs.productWaterFraction} onChange={(v) => update({ productWaterFraction: v })} error={errors.productWaterFraction} hint="Latent heat is water fraction × 333.55 kJ/kg, only when the product freezes." />
            </div>
            <HelpNote>Packaging heat and produce respiration are not included.</HelpNote>
          </div>
        </details>
      </section>

      <section className="space-y-3 border-t border-[#E5E0DB] pt-6">
        <GroupTitle hint="Optional. Average loads, entered directly rather than guessed from the room area. Usually left out for C-series chest freezers.">Other Heat Sources</GroupTitle>
        <label className="flex items-center gap-2 text-sm font-medium text-[#1C1917]">
          <input
            type="checkbox"
            className="h-4 w-4 accent-[#1C1917]"
            checked={otherHeatIncluded(inputs)}
            onChange={(e) => update({ includeOtherHeat: e.target.checked })}
          />
          Include lights, people, equipment and defrost
        </label>
        {otherHeatIncluded(inputs) && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Lights, People And Equipment" unit="kW" min={0} value={inputs.internalLoadKw} onChange={(v) => update({ internalLoadKw: v })} error={errors.internalLoadKw} hint="Combined average inside the room, including evaporator fan motors." />
          <Field label="Defrost Heater Power" unit="kW" min={0} value={inputs.defrostHeaterPowerKw} onChange={(v) => update({ defrostHeaterPowerKw: v })} error={errors.defrostHeaterPowerKw} hint="Electrical input from the evaporator data plate." />
          <Field label="Defrost Cycles" unit="per day" min={0} max={24} value={inputs.holdDefrostCyclesPerDay} onChange={(v) => update({ holdDefrostCyclesPerDay: v })} error={errors.holdDefrostCyclesPerDay} />
          <Field label="Defrost Duration" unit="min" min={0} max={120} value={inputs.holdDefrostDurationMin} onChange={(v) => update({ holdDefrostDurationMin: v })} error={errors.holdDefrostDurationMin} />
        </div>
        )}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Design Margin" unit="%" min={0} max={100} value={inputs.designMarginPct} onChange={(v) => update({ designMarginPct: v })} error={errors.designMarginPct} hint="Zero unless the designer specifies one. 10% is common." />
        </div>
        {otherHeatIncluded(inputs) && <HelpNote>Defrost is averaged over the day and assumes all heater power ends up as refrigeration load.</HelpNote>}
      </section>
    </div>
  );
}

/** A value set by the picked town: shown like a field, but not editable. */
function LockedValue({ label, value, unit, lockedBy = 'Set by the town' }: { label: string; value: number; unit: string; lockedBy?: string }) {
  return (
    <div className="space-y-1.5">
      <p className="flex items-center gap-1.5 text-sm font-medium text-[#1C1917]">
        {label}
        <Lock className="h-3.5 w-3.5 text-[#78716C]" aria-label={lockedBy} />
      </p>
      <p className="flex min-h-11 items-center justify-between border border-[#E5E0DB] bg-[#F5F5F4] px-3 font-mono text-base tabular-nums text-[#44403C]">
        <span>{value}</span>
        <span className="font-sans text-sm text-[#78716C]">{unit}</span>
      </p>
    </div>
  );
}
