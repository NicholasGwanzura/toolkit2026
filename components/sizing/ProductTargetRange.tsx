'use client';

import { AlertCircle } from 'lucide-react';
import type { SizingInputs } from '@/types/index';
import { productTargetRangeOf } from '@/lib/sizing-results';
import { Field } from './fields';

const fmt = (n: number) => String(Number(n.toFixed(2)));

/** Final product temperature as a From–To range. The load is worked out at the midpoint. */
export function ProductTargetRangeField({ inputs, update, error, hint }: {
  inputs: SizingInputs;
  update: (patch: Partial<SizingInputs>) => void;
  error?: string;
  hint?: string;
}) {
  const range = productTargetRangeOf(inputs);
  return (
    <fieldset className="space-y-1.5">
      <legend className="text-sm font-medium text-[#1C1917]">Final Product Temperature</legend>
      <div className="grid grid-cols-2 gap-2">
        <Field label="From" unit="°C" value={inputs.productTargetTempC} onChange={(v) => update({ productTargetTempC: v })} />
        <Field label="To" unit="°C" value={inputs.productTargetTempToC ?? inputs.productTargetTempC} onChange={(v) => update({ productTargetTempToC: v })} />
      </div>
      {error ? (
        <p role="alert" className="flex items-start gap-1.5 text-[13px] font-medium leading-5 text-[#B91C1C]"><AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />{error}</p>
      ) : (
        <p className="text-sm leading-5 text-[#78716C]">
          {range.isRange
            ? <>Load uses the midpoint, <span className="font-mono">{fmt(range.mid)}°C</span>.</>
            : <>{hint ? `${hint} ` : ''}Enter a different To value for a range; the load uses its midpoint.</>}
        </p>
      )}
    </fieldset>
  );
}
