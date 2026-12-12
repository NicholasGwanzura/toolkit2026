'use client';

import type { ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';
import type { SizingInputs } from '@/types/index';
import type { CoolingLoadResults } from '@/lib/sizing-calculations';
import { loadBreakdown } from '@/lib/sizing-results';

interface Props {
  inputs: SizingInputs;
  results: CoolingLoadResults;
  roomTempC: number;
}

const kw = (value: number) => `${value.toFixed(2)} kW`;

/** A scannable bar list of the load, with the working for each part one tap away. */
export function LoadBreakdown({ inputs, results, roomTempC }: Props) {
  const items = loadBreakdown(results);
  const max = Math.max(...items.map((item) => item.kw), 0.0001);
  const details: Record<string, ReactNode> = {
    transmission: (
      <>
        <p>Walls {results.wallAreaM2.toFixed(1)} m²; ceiling and floor {results.floorAreaM2.toFixed(1)} m² each. Each surface is area × U × temperature difference ÷ 1000.</p>
        <Line label={`Walls (U ${inputs.wallUValue.toFixed(3)}, ${inputs.ambientTemp} to ${roomTempC}°C)`} value={results.wallTransmissionKw} />
        <Line label={`Ceiling (U ${inputs.ceilingUValue.toFixed(3)}, ${inputs.ceilingBoundaryTempC} to ${roomTempC}°C)`} value={results.ceilingTransmissionKw} />
        <Line label={`Floor (U ${inputs.floorUValue.toFixed(3)}, ${inputs.floorBoundaryTempC} to ${roomTempC}°C)`} value={results.floorTransmissionKw} />
        <p>A surface at or below the room temperature adds no load.</p>
      </>
    ),
    product: (
      <>
        <Line label="Sensible Heat Above Freezing" value={results.productSensibleAboveFreezeKw} />
        <Line label="Latent Heat Of Freezing" value={results.productLatentKw} />
        <Line label="Sensible Heat Below Freezing" value={results.productSensibleBelowFreezeKw} />
        <p>{inputs.productMass} kg from {inputs.productTemp}°C to {inputs.productTargetTempC}°C over {results.productLoadHours.toFixed(2)} h, {results.productEnergyKjKg.toFixed(1)} kJ/kg in total.</p>
      </>
    ),
    infiltration: (
      <>
        <p>{inputs.infiltrationAirflowM3h} m³/h at {inputs.sitePressureKpa} kPa gives {results.dryAirMassFlowKgS.toFixed(4)} kg/s of dry air.</p>
        <p>Outdoor air {inputs.ambientTemp}°C / {inputs.ambientRH}% is {results.outdoorAirEnthalpyKjKg.toFixed(1)} kJ/kg; room air {roomTempC}°C / {inputs.holdRH}% is {results.roomAirEnthalpyKjKg.toFixed(1)} kJ/kg. Load is mass flow × the enthalpy difference, so it includes moisture.</p>
      </>
    ),
    internal: <p>Your combined allowance for lights, people and equipment: {inputs.internalLoadKw} kW.</p>,
    defrost: <p>{inputs.defrostHeaterPowerKw} kW × {inputs.holdDefrostDurationMin} min × {inputs.holdDefrostCyclesPerDay} cycles ÷ 1440 min per day.</p>,
    margin: <p>{results.designMarginPct.toFixed(1)}% of the {kw(results.subtotalKw)} subtotal. This is the margin you entered, not an automatic factor.</p>,
  };

  return (
    <section className="space-y-3" aria-labelledby="breakdown-title">
      <div>
        <h3 id="breakdown-title" className="text-base font-semibold text-[#1C1917]">Where The Load Comes From</h3>
        <p className="text-sm text-[#57534E]">Bars show each part against the largest. Tap a row to see the working.</p>
      </div>
      <ul className="space-y-2">
        {items.map((item) => (
          <li key={item.id}>
            <details className="group rounded-lg border border-[#E5E0DB] bg-white">
              <summary className="flex min-h-14 cursor-pointer list-none flex-col justify-center gap-1.5 px-3 py-2 [&::-webkit-details-marker]:hidden">
                <span className="flex items-center justify-between gap-3">
                  <span className="text-sm font-semibold text-[#1C1917]">{item.label}</span>
                  <span className="flex shrink-0 items-center gap-2 text-sm tabular-nums">
                    <span className="font-semibold text-[#1C1917]">{kw(item.kw)}</span>
                    <span className="w-12 text-right text-[#78716C]">{item.sharePct.toFixed(0)}%</span>
                    <ChevronRight className="h-4 w-4 text-[#78716C] group-open:rotate-90" aria-hidden="true" />
                  </span>
                </span>
                <span className="block h-2 w-full rounded-sm bg-[#F5F5F4]" aria-hidden="true">
                  <span
                    className={`block h-2 rounded-sm ${item.id === 'margin' ? 'bg-[#B45309]' : 'bg-[#5A7D5A]'}`}
                    style={{ width: `${Math.max(item.kw > 0 ? 2 : 0, (item.kw / max) * 100)}%` }}
                  />
                </span>
              </summary>
              <div className="space-y-1.5 border-t border-[#E5E0DB] px-3 py-3 text-sm leading-6 text-[#57534E] [overflow-wrap:anywhere]">{details[item.id]}</div>
            </details>
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-between rounded-lg border border-[#E5E0DB] bg-[#FAFAF9] px-3 py-3 text-sm font-semibold">
        <span>Total Design Load</span>
        <span className="tabular-nums">{kw(results.totalKw)}</span>
      </div>
    </section>
  );
}

function Line({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <span>{label}</span>
      <span className="shrink-0 font-semibold tabular-nums text-[#1C1917]">{kw(value)}</span>
    </div>
  );
}
