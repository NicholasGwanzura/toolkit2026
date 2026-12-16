'use client';

import { PT_REFRIGERANTS, gaugeCurve, type PtRefrigerant } from '@/lib/pt-data';
import { REFRIGERANT_REFERENCE } from '@/constants/refrigerants';
import { PSI_PER_BAR } from '@/lib/unit-conversion';
import { GroupTitle, HelpNote, Panel, SelectField } from '../fields';

const PT_COLORS: Record<PtRefrigerant, string> = {
  'R-290': '#7A6A54',
  'R-32': '#1C1917',
  'R-744': '#B45309',
  'R-22': '#78716C',
};

/** Top of the pressure axis, psi gauge; R-744 reaches about 1015 psig at 30°C. */
const PSI_MAX = 1100;
const psi = (bar: number) => bar * PSI_PER_BAR;

interface Props {
  refrigerant: PtRefrigerant;
  onRefrigerantChange: (code: PtRefrigerant) => void;
}

export function PtChart({ refrigerant, onRefrigerantChange }: Props) {
  return (
    <div className="space-y-4">
      <Panel className="space-y-4">
        <GroupTitle hint="Saturation pressure in psi gauge (sea level), from NIST data. R-744 stops at 30°C, just below its critical point.">Pressure-Temperature Chart</GroupTitle>
        <SelectField
          label="Highlight Refrigerant"
          value={refrigerant}
          onChange={(v) => onRefrigerantChange(v as PtRefrigerant)}
          options={PT_REFRIGERANTS.map((code) => ({ value: code, label: code }))}
        />
      </Panel>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Panel tone="muted">
          <p className="text-sm font-semibold text-[#57534E]">Selected Curve</p>
          <p className="mt-2 text-2xl font-bold text-[#1C1917]">{refrigerant}</p>
        </Panel>
        <Panel tone="muted">
          <p className="text-sm font-semibold text-[#57534E]">Safety Class</p>
          <p className="mt-2 text-2xl font-bold text-[#1C1917]">{REFRIGERANT_REFERENCE[refrigerant].ashraeSafetyClass}</p>
        </Panel>
        <Panel tone="muted">
          <p className="text-sm font-semibold text-[#B45309]">Reference Range</p>
          <p className="mt-2 text-sm leading-6 text-[#57534E]">Saturation values only; not an operating limit or service setpoint.</p>
        </Panel>
      </div>

      <Panel className="p-2 sm:p-4">
        <svg viewBox="0 0 700 320" className="h-auto w-full" role="img" aria-label="Saturation pressure against temperature. The values for the selected refrigerant are in the table below.">
          <rect x="0" y="0" width="700" height="320" fill="#FFFFFF" />
          {[0, 200, 400, 600, 800, 1000].map((tick) => {
            const y = 270 - (tick / PSI_MAX) * 240;
            return (
              <g key={`h-${tick}`}>
                <line x1="70" y1={y} x2="570" y2={y} stroke="#E5E0DB" />
                <text x="62" y={y + 4} textAnchor="end" fill="#57534E" fontSize="11">{tick}</text>
              </g>
            );
          })}
          {[-40, -20, 0, 20, 40, 60].map((temp) => {
            const x = 70 + ((temp + 50) / 110) * 500;
            return (
              <g key={`v-${temp}`}>
                <line x1={x} y1="30" x2={x} y2="270" stroke="#E5E0DB" />
                <text x={x} y="286" textAnchor="middle" fill="#57534E" fontSize="11">{temp}</text>
              </g>
            );
          })}
          {PT_REFRIGERANTS.map((code, index) => (
            <g key={code}>
              <polyline
                fill="none"
                stroke={PT_COLORS[code]}
                strokeWidth={code === refrigerant ? 4 : 2}
                opacity={code === refrigerant ? 1 : 0.5}
                points={gaugeCurve(code).map((point) => `${70 + ((point.temp + 50) / 110) * 500},${270 - (psi(point.pressure) / PSI_MAX) * 240}`).join(' ')}
              />
              <text x="600" y={60 + index * 22} fill={PT_COLORS[code]} fontSize="12" fontWeight="700">{code}</text>
            </g>
          ))}
          <text x="270" y="308" fill="#57534E" fontSize="12">Temperature (°C)</text>
          <text x="24" y="190" fill="#57534E" fontSize="12" transform="rotate(-90 24 190)">Pressure (psig)</text>
        </svg>
      </Panel>

      <div className="max-h-72 overflow-y-auto rounded-lg border border-[#E5E0DB] bg-white">
        <table className="w-full text-sm">
          <caption className="sr-only">{refrigerant} saturation pressure</caption>
          <thead className="sticky top-0 bg-[#F7F4EF] text-left text-[#1C1917]">
            <tr>
              <th scope="col" className="px-4 py-3 font-semibold">Temperature (°C)</th>
              <th scope="col" className="px-4 py-3 font-semibold">Pressure (psig)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E0DB]">
            {gaugeCurve(refrigerant).map((point) => (
              <tr key={point.temp}>
                <td className="px-4 py-2 tabular-nums">{point.temp}</td>
                <td className="px-4 py-2 tabular-nums">{psi(point.pressure).toFixed(1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <HelpNote>Saturation values come from NIST data at sea-level atmosphere.</HelpNote>
    </div>
  );
}
