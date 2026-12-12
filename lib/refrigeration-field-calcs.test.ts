import { describe, expect, it } from 'vitest';
import { leakCo2eqTonnes, subcoolingK, subcoolingStatus, superheatK, superheatStatus } from './refrigeration-field-calcs';

describe('field calculations', () => {
  it('superheat is suction temperature minus saturation temperature', () => {
    expect(superheatK(8, -2)).toBe(10);
    expect(superheatK(8, null)).toBeNull();
  });
  it('subcooling is saturation temperature minus liquid temperature', () => {
    expect(subcoolingK(30, 38.5)).toBe(8.5);
    expect(subcoolingK(30, null)).toBeNull();
  });
  it('bands superheat at 5 and 12 K', () => {
    expect(superheatStatus(4.9)).toBe('low');
    expect(superheatStatus(5)).toBe('optimal');
    expect(superheatStatus(12)).toBe('optimal');
    expect(superheatStatus(12.1)).toBe('high');
    expect(superheatStatus(null)).toBe('check');
  });
  it('bands subcooling at 3 and 10 K', () => {
    expect(subcoolingStatus(2.9)).toBe('low');
    expect(subcoolingStatus(10)).toBe('optimal');
    expect(subcoolingStatus(10.1)).toBe('high');
  });
  it('turns kilograms leaked into tonnes of CO2 equivalent', () => {
    expect(leakCo2eqTonnes(12, 675)).toBe(8.1);
    expect(leakCo2eqTonnes(10, 1810)).toBe(18.1);
    expect(leakCo2eqTonnes(5, 4)).toBe(0.02);
  });
});
