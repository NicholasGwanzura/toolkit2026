'use client';

import type { SizingInputs } from '@/types/index';
import { Field, GroupTitle, HelpNote, Notice, Panel, SliderField } from './fields';
import { ProductTargetRangeField } from './ProductTargetRange';
import type { SizingValidation } from '@/lib/sizing-validation';

interface PanelProps {
  inputs: SizingInputs;
  update: (patch: Partial<SizingInputs>) => void;
  errors: SizingValidation['fieldErrors'];
}

export function BlastPanel({ inputs, update, errors }: PanelProps) {
  return (
    <Panel tone="muted" className="space-y-4">
      <GroupTitle hint="Blast-air temperature and cycle length drive the load. Air velocity is recorded for the report only; core freezing time is not calculated.">Blast Freezing Settings</GroupTitle>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <SliderField
          label="Blast Air Temperature"
          value={inputs.blastAirTemp}
          min={inputs.blastPharmaMode ? -120 : -65}
          max={-25}
          unit="°C"
          onChange={(v) => update({ blastAirTemp: v })}
          hint="Industrial blast freezers run at -30 to -40°C."
        />
        {/* Stored in minutes; shown and entered in hours. */}
        <SliderField
          label="Cycle Duration"
          value={Math.round((inputs.blastCycleDurationMinutes / 60) * 100) / 100}
          min={0.5}
          max={24}
          step={0.25}
          unit=" h"
          onChange={(v) => update({ blastCycleDurationMinutes: Math.round(v * 60), loadingTimeHours: v })}
          hint="Hours per blast cycle, in quarter-hour steps."
        />
        <SliderField label="Room Humidity" value={inputs.holdRH} min={40} max={95} unit="%" onChange={(v) => update({ holdRH: v })} hint="Recorded for the report; does not change the kW." />
        <Field label="Air Velocity" unit="m/s" min={1} max={10} step={0.5} value={inputs.blastAirVelocity} onChange={(v) => update({ blastAirVelocity: v })} hint="Typically 3 to 6 m/s." />
        <ProductTargetRangeField inputs={inputs} update={update} error={errors.productTargetTempC} hint="Core target, normally -18°C." />
      </div>
      <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-semibold">
        <input
          type="checkbox"
          checked={inputs.blastPharmaMode}
          onChange={(e) => update({ blastPharmaMode: e.target.checked, blastAirTemp: e.target.checked ? -80 : -35 })}
          className="h-5 w-5 accent-[#7A6A54]"
        />
        <span>Pharmaceutical Mode <span className="font-normal text-[#78716C]">(-65°C to -120°C)</span></span>
      </label>
    </Panel>
  );
}

export function HoldPanel({ inputs, update, errors }: PanelProps) {
  return (
    <Panel tone="muted" className="space-y-4">
      <GroupTitle hint="Room temperature and humidity are set together here. Humidity is recorded for the report; it does not change the kW.">Storage Settings</GroupTitle>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Field label="Room Air Temperature" unit="°C" step={0.1} value={inputs.holdTargetTemp} onChange={(v) => update({ holdTargetTemp: v })} error={errors.roomTempC} hint="Chilled food: 1 to 3.3°C. Never above 4°C." />
        <div className="space-y-2">
          <SliderField label="Room Humidity" value={inputs.holdRH} min={40} max={95} unit="%" onChange={(v) => update({ holdRH: v })} />
          <div className="grid grid-cols-2 gap-2">
            {([['general', 'General', 65], ['meat-produce', 'Meat Or Produce', 88]] as const).map(([preset, label, rh]) => (
              <button
                key={preset}
                type="button"
                onClick={() => update({ holdRH: rh, holdRHPreset: preset })}
                className={`min-h-11 rounded-md border px-2 text-sm font-semibold ${inputs.holdRHPreset === preset && inputs.holdRH === rh ? 'border-[#1C1917] bg-[#1C1917] text-white' : 'border-[#E5E0DB] bg-white hover:bg-[#F7F4EF]'}`}
              >
                {label} ({rh}%)
              </button>
            ))}
          </div>
        </div>
      </div>
      <ProcessNotes inputs={inputs} update={update} mode="HOLDING" />
    </Panel>
  );
}

export function FreezePanel({ inputs, update, errors }: PanelProps) {
  return (
    <Panel tone="muted" className="space-y-4">
      <GroupTitle hint="The storage temperature sets the envelope load. Rate, velocity and thickness are recorded only; freezing time is not calculated.">Freezing Settings</GroupTitle>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <SliderField
          label="Storage Temperature"
          value={inputs.freezeStorageTemp}
          min={inputs.freezeBioStorage ? -80 : -30}
          max={-15}
          unit="°C"
          onChange={(v) => update({ freezeStorageTemp: v })}
          hint="Normally -18 to -25°C."
        />
        <ProductTargetRangeField inputs={inputs} update={update} error={errors.productTargetTempC} hint="Core target, normally -18°C." />
        <SliderField label="Room Humidity" value={inputs.holdRH} min={40} max={95} unit="%" onChange={(v) => update({ holdRH: v })} hint="Recorded for the report; does not change the kW." />
      </div>
      <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-semibold">
        <input
          type="checkbox"
          checked={inputs.freezeBioStorage}
          onChange={(e) => update({ freezeBioStorage: e.target.checked, freezeStorageTemp: e.target.checked ? -60 : -20 })}
          className="h-5 w-5 accent-[#7A6A54]"
        />
        <span>Biological Or Medical Storage <span className="font-normal text-[#78716C]">(down to -80°C)</span></span>
      </label>
      <ProcessNotes inputs={inputs} update={update} mode="FREEZING" />
    </Panel>
  );
}

/** Settings that are kept for the report but do not change the calculated kW. */
function ProcessNotes({ inputs, update, mode }: { inputs: SizingInputs; update: PanelProps['update']; mode: 'HOLDING' | 'FREEZING' }) {
  return (
    <details className="rounded-md border border-[#E5E0DB] bg-white">
      <summary className="flex min-h-12 cursor-pointer items-center px-3 text-sm font-semibold">Process Notes (Do Not Change The Load)</summary>
      <div className="space-y-4 border-t border-[#E5E0DB] p-3">
        <HelpNote>These are operational guidance only and do not alter the calculated kW.</HelpNote>
        {mode === 'HOLDING' ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Air Velocity" unit="m/s" min={0.05} max={1} step={0.05} value={inputs.holdAirVelocity} onChange={(v) => update({ holdAirVelocity: v })} hint="0.1 to 0.3 m/s. High airflow dries uncovered product." />
            <SliderField label="Recovery Time After Door Opening" value={inputs.holdRecoveryTimeSec} min={30} max={180} step={5} unit=" s" onChange={(v) => update({ holdRecoveryTimeSec: v })} />
            <Notice tone="warning">Keep 15 cm clear of the floor and 5 to 10 cm from the back wall for airflow.</Notice>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <SliderField label="Freezing Rate" value={inputs.freezeRateCHour} min={1} max={30} unit="°C/h" onChange={(v) => update({ freezeRateCHour: v })} hint="Blast freezing: 5 to 30°C/h." />
            <Field label="Air Velocity" unit="m/s" min={0.5} max={10} step={0.5} value={inputs.freezeAirVelocity} onChange={(v) => update({ freezeAirVelocity: v })} hint="1.5 to 6 m/s." />
            <SliderField label="Product Thickness" value={inputs.freezeProductThicknessMm} min={10} max={250} step={5} unit=" mm" onChange={(v) => update({ freezeProductThicknessMm: v })} hint="Blocks over 150 mm freeze slowly at the core." />
            <Notice tone="warning">Pass the -1 to -5°C zone as fast as possible to avoid large ice crystals.</Notice>
          </div>
        )}
      </div>
    </details>
  );
}
