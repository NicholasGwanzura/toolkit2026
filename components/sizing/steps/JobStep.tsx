'use client';

import { Cuboid, Refrigerator, Snowflake, ThermometerSnowflake, Warehouse, type LucideIcon } from 'lucide-react';
import {
  JobTypeDescriptions, JobTypeLabels, ProcessingModeDescriptions, ProcessingModeLabels,
  type JobType, type ProcessingMode, type SizingInputs,
} from '@/types/index';
import { COMMON_PANEL_THICKNESSES_MM, INSULATION_TYPES, type InsulationType } from '@/lib/panel-insulation';
import { applyJobType, applyPanels, applyProcessingMode, applyStandardSize, matchingStandardSize, STANDARD_SIZES } from '@/lib/sizing-presets';
import { SIZING_LIMITS, type SizingValidation } from '@/lib/sizing-validation';
import { Field, GroupTitle, HelpNote, SelectField } from '../fields';
import { BlastPanel, FreezePanel, HoldPanel } from '../ModePanels';

const JOB_ICONS: Record<JobType, LucideIcon> = {
  C40_FREEZER: Refrigerator,
  C60_FREEZER: Cuboid,
  C90_FREEZER: Snowflake,
  COLD_ROOM: Warehouse,
  FREEZER_ROOM: ThermometerSnowflake,
};

interface Props {
  inputs: SizingInputs;
  setInputs: (next: SizingInputs) => void;
  errors: SizingValidation['fieldErrors'];
}

/** Step 1: what is being built, how it runs, how big it is and what it is made of. */
export function JobStep({ inputs, setInputs, errors }: Props) {
  const update = (patch: Partial<SizingInputs>) => setInputs({ ...inputs, ...patch });
  const limit = SIZING_LIMITS;

  return (
    <div className="space-y-6">
      <section className="space-y-3" aria-labelledby="job-type-title">
        <div id="job-type-title"><GroupTitle hint="The job type sets the starting temperature and pull-down time. It is a preset and a report label; no hidden multipliers are applied.">Job Type</GroupTitle></div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2" role="radiogroup" aria-labelledby="job-type-title">
          {(Object.keys(JobTypeLabels) as JobType[]).map((type) => {
            const Icon = JOB_ICONS[type];
            const selected = inputs.jobType === type;
            return (
              <button
                key={type}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setInputs(applyJobType(inputs, type))}
                className={`flex min-h-16 items-center gap-3 rounded-lg border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309] focus-visible:ring-offset-2 ${
                  selected ? 'border-[#1C1917] bg-[#FAFAF9] ring-1 ring-[#1C1917]' : 'border-[#E5E0DB] bg-white hover:bg-[#FAFAF9]'
                }`}
              >
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-md ${selected ? 'bg-[#5A7D5A] text-white' : 'bg-[#F5F5F4] text-[#57534E]'}`}>
                  <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-[#1C1917]">{JobTypeLabels[type]}</span>
                  <span className="block text-sm leading-5 text-[#57534E]">{JobTypeDescriptions[type]}</span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="space-y-3 border-t border-[#E5E0DB] pt-6" aria-labelledby="mode-title">
        <div id="mode-title"><GroupTitle>How The Room Is Used</GroupTitle></div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3" role="radiogroup" aria-labelledby="mode-title">
          {(Object.keys(ProcessingModeLabels) as ProcessingMode[]).map((mode) => {
            const selected = inputs.processingMode === mode;
            return (
              <button
                key={mode}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setInputs(applyProcessingMode(inputs, mode))}
                className={`min-h-16 rounded-lg border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309] focus-visible:ring-offset-2 ${
                  selected ? 'border-[#1C1917] bg-[#1C1917] text-white' : 'border-[#E5E0DB] bg-white text-[#1C1917] hover:bg-[#FAFAF9]'
                }`}
              >
                <span className="block text-sm font-semibold">{ProcessingModeLabels[mode]}</span>
                <span className={`block text-sm leading-5 ${selected ? 'text-white/80' : 'text-[#57534E]'}`}>{ProcessingModeDescriptions[mode]}</span>
              </button>
            );
          })}
        </div>
        {inputs.processingMode === 'BLASTING' && <BlastPanel inputs={inputs} update={update} errors={errors} />}
        {inputs.processingMode === 'HOLDING' && <HoldPanel inputs={inputs} update={update} errors={errors} />}
        {inputs.processingMode === 'FREEZING' && <FreezePanel inputs={inputs} update={update} errors={errors} />}
      </section>

      <section className="space-y-3 border-t border-[#E5E0DB] pt-6">
        <GroupTitle hint="Pick a standard size, then change any dimension to suit the site.">Room Size</GroupTitle>
        <label className="block text-xs font-semibold text-[#57534E]">
          Standard Size
          <select
            className="mt-1 block h-7 w-full border border-[#E5E0DB] bg-white px-2.5 text-xs text-[#1C1917] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309] sm:w-80"
            value={matchingStandardSize(inputs)?.id ?? 'CUSTOM'}
            onChange={(e) => { if (e.target.value !== 'CUSTOM') setInputs(applyStandardSize(inputs, e.target.value)); }}
          >
            {STANDARD_SIZES.map((s) => (
              <option key={s.id} value={s.id}>{`${s.label} (${s.length} × ${s.width} × ${s.height} m)`}</option>
            ))}
            <option value="CUSTOM">Custom Size</option>
          </select>
          {matchingStandardSize(inputs) && <span className="mt-1 block font-normal text-[#78716C]">{matchingStandardSize(inputs)?.note}</span>}
        </label>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Field label="Width" unit="m" min={limit.roomWidth.min} max={limit.roomWidth.max} value={inputs.roomWidth} onChange={(v) => update({ roomWidth: v })} error={errors.roomWidth} />
          <Field label="Length" unit="m" min={limit.roomLength.min} max={limit.roomLength.max} value={inputs.roomLength} onChange={(v) => update({ roomLength: v })} error={errors.roomLength} />
          <Field label="Height" unit="m" min={limit.roomHeight.min} max={limit.roomHeight.max} value={inputs.roomHeight} onChange={(v) => update({ roomHeight: v })} error={errors.roomHeight} />
        </div>
        <p className="text-sm text-[#78716C]">
          Floor area {(inputs.roomWidth * inputs.roomLength || 0).toFixed(1)} m² · volume {(inputs.roomWidth * inputs.roomLength * inputs.roomHeight || 0).toFixed(1)} m³
        </p>
      </section>

      <section className="space-y-3 border-t border-[#E5E0DB] pt-6">
        <GroupTitle hint="Pick the panel type and enter the thickness as written on the panel or the quote. The U-value is worked out for you.">Insulation</GroupTitle>
        <SelectField
          label="Panel Type"
          value={inputs.insulationType}
          onChange={(value) => setInputs(applyPanels(inputs, { insulationType: value as InsulationType }))}
          options={(Object.keys(INSULATION_TYPES) as InsulationType[]).map((type) => ({ value: type, label: INSULATION_TYPES[type].label }))}
        />
        <datalist id="panel-thicknesses">{COMMON_PANEL_THICKNESSES_MM.map((mm) => <option key={mm} value={mm} />)}</datalist>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Wall Panel" unit="mm" list="panel-thicknesses" step={5} min={limit.wallPanelMm.min} max={limit.wallPanelMm.max} value={inputs.wallPanelMm} onChange={(v) => setInputs(applyPanels(inputs, { wallPanelMm: v }))} error={errors.wallPanelMm} hint={`U ≈ ${inputs.wallUValue.toFixed(3)} W/m²·K`} />
          <Field label="Ceiling Panel" unit="mm" list="panel-thicknesses" step={5} min={limit.ceilingPanelMm.min} max={limit.ceilingPanelMm.max} value={inputs.ceilingPanelMm} onChange={(v) => setInputs(applyPanels(inputs, { ceilingPanelMm: v }))} error={errors.ceilingPanelMm} hint={`U ≈ ${inputs.ceilingUValue.toFixed(3)} W/m²·K`} />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <p className="text-sm font-semibold text-[#1C1917]">Ambient Temperature (Above The Ceiling)</p>
            <p className="mt-1.5 flex min-h-11 items-center border border-[#E5E0DB] bg-[#FAFAF9] px-3 font-mono text-sm tabular-nums text-[#44403C]">{inputs.ambientTemp}°C</p>
            <p className="mt-1 text-sm leading-5 text-[#78716C]">Taken from the site's province and town, chosen in the Conditions step.</p>
          </div>
        </div>
        <HelpNote>The floor is not included in the load. Joints, thermal bridges and door panels are not modelled separately.</HelpNote>
      </section>
    </div>
  );
}
