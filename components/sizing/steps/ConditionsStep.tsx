'use client';

import type { SizingInputs } from '@/types/index';
import { SIZING_LIMITS, type SizingValidation } from '@/lib/sizing-validation';
import type { SiteSelection } from '@/lib/sizing-session';
import type { SiteConditions } from '@/lib/zimbabwe-climate';
import { Field, GroupTitle, HelpNote } from '../fields';
import { SiteConditionsPicker } from '../SiteConditions';

interface Props {
  inputs: SizingInputs;
  update: (patch: Partial<SizingInputs>) => void;
  errors: SizingValidation['fieldErrors'];
  roomTempC: number;
  site: SiteSelection;
  onPickSite: (site: SiteSelection, conditions: SiteConditions) => void;
}

/** Step 2: the weather the plant works against, the product, and the other heat sources. */
export function ConditionsStep({ inputs, update, errors, roomTempC, site, onPickSite }: Props) {
  const blasting = inputs.processingMode === 'BLASTING';
  const limit = SIZING_LIMITS;

  // Editing any of the three by hand leaves the picked town in place; the picker shows "Custom".
  const current: SiteConditions = { ambientTemp: inputs.ambientTemp, ambientRH: inputs.ambientRH, sitePressureKpa: inputs.sitePressureKpa };

  return (
    <div className="space-y-6">
      <section className="space-y-4">
        <SiteConditionsPicker site={site} current={current} onPick={onPickSite} />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Field label="Outdoor Air Temperature" unit="°C" min={limit.ambientTemp.min} max={limit.ambientTemp.max} value={inputs.ambientTemp} onChange={(v) => update({ ambientTemp: v })} error={errors.ambientTemp} />
          <Field label="Outdoor Humidity" unit="%" min={0} max={100} value={inputs.ambientRH} onChange={(v) => update({ ambientRH: v })} error={errors.ambientRH} />
          <Field label="Site Pressure" unit="kPa" min={limit.sitePressureKpa.min} max={limit.sitePressureKpa.max} value={inputs.sitePressureKpa} onChange={(v) => update({ sitePressureKpa: v })} error={errors.sitePressureKpa} hint="Set from the town altitude." />
        </div>
      </section>

      <section className="space-y-3 border-t border-[#E5E0DB] pt-6">
        <GroupTitle hint={`The room is held at ${roomTempC}°C (set in step 1).`}>Room Air And Infiltration</GroupTitle>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {inputs.processingMode !== 'HOLDING' && (
            <Field label="Room Humidity" unit="%" min={0} max={100} value={inputs.holdRH} onChange={(v) => update({ holdRH: v })} error={errors.holdRH} />
          )}
          <Field label="Infiltration Airflow" unit="m³/h" min={0} value={inputs.infiltrationAirflowM3h} onChange={(v) => update({ infiltrationAirflowM3h: v })} error={errors.infiltrationAirflowM3h} hint="Warm air entering through the door. Zero leaves it out." />
        </div>
        <HelpNote>Use a measured or design airflow, or work it out from door size and traffic. This tool does not guess it from the room volume.</HelpNote>
      </section>

      <section className="space-y-3 border-t border-[#E5E0DB] pt-6">
        <GroupTitle hint="The product that has to be cooled in each batch. Replace the example food properties with product data.">Product Batch</GroupTitle>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Entering Product Temperature" unit="°C" value={inputs.productTemp} onChange={(v) => update({ productTemp: v })} error={errors.productTemp} />
          <Field label="Final Product Temperature" unit="°C" value={inputs.productTargetTempC} onChange={(v) => update({ productTargetTempC: v })} error={errors.productTargetTempC} />
          <Field label="Batch Mass" unit="kg" min={0} value={inputs.productMass} onChange={(v) => update({ productMass: v })} error={errors.productMass} />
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
        <GroupTitle hint="Average loads, entered directly rather than guessed from the room area.">Other Heat Sources</GroupTitle>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Lights, People And Equipment" unit="kW" min={0} value={inputs.internalLoadKw} onChange={(v) => update({ internalLoadKw: v })} error={errors.internalLoadKw} hint="Combined average inside the room, including evaporator fan motors." />
          <Field label="Defrost Heater Power" unit="kW" min={0} value={inputs.defrostHeaterPowerKw} onChange={(v) => update({ defrostHeaterPowerKw: v })} error={errors.defrostHeaterPowerKw} hint="Electrical input from the evaporator data plate." />
          <Field label="Defrost Cycles" unit="per day" min={0} max={24} value={inputs.holdDefrostCyclesPerDay} onChange={(v) => update({ holdDefrostCyclesPerDay: v })} error={errors.holdDefrostCyclesPerDay} />
          <Field label="Defrost Duration" unit="min" min={0} max={120} value={inputs.holdDefrostDurationMin} onChange={(v) => update({ holdDefrostDurationMin: v })} error={errors.holdDefrostDurationMin} />
          <Field label="Design Margin" unit="%" min={0} max={100} value={inputs.designMarginPct} onChange={(v) => update({ designMarginPct: v })} error={errors.designMarginPct} hint="Zero unless the designer specifies one. 10% is common." />
        </div>
        <HelpNote>Defrost is averaged over the day and assumes all heater power ends up as refrigeration load.</HelpNote>
      </section>
    </div>
  );
}
