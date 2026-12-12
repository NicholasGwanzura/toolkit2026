// Saturation pressure of pure refrigerants, from the NIST Chemistry WebBook (NIST Standard
// Reference Database 69, "Thermophysical Properties of Fluid Systems", saturation properties).
// https://webbook.nist.gov/chemistry/fluid/
//
// The table holds NIST's figures as published, in bar ABSOLUTE. Gauges read relative to the air
// around them, so the tool shows bar GAUGE using standard sea-level atmosphere (1.01325 bar).
// All four are single-component fluids, so there is one saturation temperature (no glide).
export type PtRefrigerant = 'R-290' | 'R-32' | 'R-744' | 'R-22';

export const ATMOSPHERE_BAR = 1.01325;

/** [temperature °C, saturation pressure bar absolute] */
export const SATURATION_BAR_ABS: Record<PtRefrigerant, ReadonlyArray<readonly [number, number]>> = {
  'R-290': [
    [-40, 1.1112], [-35, 1.3723], [-30, 1.6783], [-25, 2.0343], [-20, 2.4452], [-15, 2.9162], [-10, 3.4528],
    [-5, 4.0604], [0, 4.7446], [5, 5.5112], [10, 6.366], [15, 7.3151], [20, 8.3646], [25, 9.5207], [30, 10.79],
    [35, 12.179], [40, 13.694], [45, 15.343], [50, 17.133], [55, 19.072], [60, 21.167],
  ],
  'R-32': [
    [-40, 1.7741], [-35, 2.2138], [-30, 2.7344], [-25, 3.3456], [-20, 4.0575], [-15, 4.8807], [-10, 5.8263],
    [-5, 6.9058], [0, 8.131], [5, 9.5145], [10, 11.069], [15, 12.808], [20, 14.746], [25, 16.896], [30, 19.275],
    [35, 21.898], [40, 24.783], [45, 27.948], [50, 31.412], [55, 35.199], [60, 39.332],
  ],
  // CO2 has no saturation temperature above its critical point (30.98 °C, 73.77 bar absolute).
  'R-744': [
    [-50, 6.8234], [-45, 8.3184], [-40, 10.045], [-35, 12.024], [-30, 14.278], [-25, 16.827], [-20, 19.696],
    [-15, 22.908], [-10, 26.487], [-5, 30.459], [0, 34.851], [5, 39.695], [10, 45.022], [15, 50.871],
    [20, 57.291], [25, 64.342], [30, 72.137],
  ],
  'R-22': [
    [-40, 1.0523], [-35, 1.3203], [-30, 1.6389], [-25, 2.0143], [-20, 2.4531], [-15, 2.962], [-10, 3.5478],
    [-5, 4.218], [0, 4.9798], [5, 5.8411], [10, 6.8094], [15, 7.8931], [20, 9.1001], [25, 10.439], [30, 11.919],
    [35, 13.548], [40, 15.336], [45, 17.292], [50, 19.427], [55, 21.751], [60, 24.275],
  ],
};

export const PT_REFRIGERANTS = Object.keys(SATURATION_BAR_ABS) as PtRefrigerant[];

export const toGauge = (barAbsolute: number) => barAbsolute - ATMOSPHERE_BAR;

/** The table as bar gauge, for charts. */
export function gaugeCurve(code: PtRefrigerant): { temp: number; pressure: number }[] {
  return SATURATION_BAR_ABS[code].map(([temp, abs]) => ({ temp, pressure: toGauge(abs) }));
}

export function pressureRangeGauge(code: PtRefrigerant): { min: number; max: number } {
  const curve = gaugeCurve(code);
  return { min: curve[0].pressure, max: curve[curve.length - 1].pressure };
}

/**
 * Saturation temperature (°C) for a gauge pressure, or null when it is outside the table. Between
 * points it interpolates ln(P absolute) against 1/T (Clausius-Clapeyron), which stays within a few
 * hundredths of a kelvin over 5 K steps. It never extrapolates or clamps.
 */
export function saturationTempC(code: PtRefrigerant, barGauge: number): number | null {
  const table = SATURATION_BAR_ABS[code];
  const abs = barGauge + ATMOSPHERE_BAR;
  if (!Number.isFinite(abs)) return null;
  // A hundredth of a bar of tolerance, so the printed end values are accepted.
  if (abs < table[0][1] - 0.005 || abs > table[table.length - 1][1] + 0.005) return null;
  let i = 0;
  while (i < table.length - 2 && abs > table[i + 1][1]) i += 1;
  const [t1, p1] = table[i];
  const [t2, p2] = table[i + 1];
  const ratio = Math.log(abs / p1) / Math.log(p2 / p1);
  const inverse = 1 / (t1 + 273.15) + ratio * (1 / (t2 + 273.15) - 1 / (t1 + 273.15));
  return 1 / inverse - 273.15;
}
