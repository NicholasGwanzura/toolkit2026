import { describe, expect, it } from 'vitest';
import { ATMOSPHERE_BAR, PT_REFRIGERANTS, SATURATION_BAR_ABS, saturationTempC, toGauge } from './pt-data';

// Reference points: normal boiling points and well-known saturation pressures.
describe('saturation data', () => {
  it.each([
    ['R-290', 0, 4.74],
    ['R-290', 40, 13.69],
    ['R-32', 0, 8.13],
    ['R-32', 40, 24.78],
    ['R-744', -20, 19.7],
    ['R-744', 0, 34.85],
    ['R-22', 0, 4.98],
    ['R-22', 40, 15.34],
  ] as const)('%s at %i C is about %f bar absolute', (code, temp, bar) => {
    expect(saturationTempC(code, toGauge(bar))).toBeCloseTo(temp, 0);
  });

  // Normal boiling points (0 bar gauge), a check independent of the table's grid.
  it.each([
    ['R-290', -42.1],
    ['R-22', -40.8],
  ] as const)('%s boils below the table, near %f C', (code, boiling) => {
    expect(boiling).toBeLessThan(SATURATION_BAR_ABS[code][0][0]);
    expect(saturationTempC(code, 0)).toBeNull();
  });

  it('puts the R-32 normal boiling point just below the table', () => {
    expect(saturationTempC('R-32', 1.7741 - ATMOSPHERE_BAR)).toBeCloseTo(-40, 1);
  });

  it('interpolates between points', () => {
    // NIST: R-290 saturates at 4.74 bar abs at 0 C and 5.51 at 5 C.
    expect(saturationTempC('R-290', 5.11 - ATMOSPHERE_BAR)).toBeCloseTo(2.5, 0);
  });

  it('rejects pressures outside the table instead of clamping', () => {
    expect(saturationTempC('R-744', 80)).toBeNull(); // above CO2's critical pressure
    expect(saturationTempC('R-290', 50)).toBeNull();
    expect(saturationTempC('R-290', -1)).toBeNull();
    expect(saturationTempC('R-290', Number.NaN)).toBeNull();
  });

  it('rises with temperature for every gas, and stops below the CO2 critical point', () => {
    for (const code of PT_REFRIGERANTS) {
      const table = SATURATION_BAR_ABS[code];
      for (let i = 1; i < table.length; i += 1) {
        expect(table[i][0]).toBeGreaterThan(table[i - 1][0]);
        expect(table[i][1]).toBeGreaterThan(table[i - 1][1]);
      }
    }
    expect(SATURATION_BAR_ABS['R-744'].at(-1)![0]).toBeLessThan(31);
  });
});
