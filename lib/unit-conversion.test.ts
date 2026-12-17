import { describe, expect, it } from 'vitest';
import { convertValue, kwToBtuh, kwToTr } from './unit-conversion';

describe('unit conversion', () => {
  it('converts temperatures through Celsius', () => {
    expect(convertValue(25, 'temperature', 'C', 'F')).toBeCloseTo(77, 6);
    expect(convertValue(-40, 'temperature', 'F', 'C')).toBeCloseTo(-40, 6);
    expect(convertValue(0, 'temperature', 'C', 'K')).toBeCloseTo(273.15, 6);
    expect(convertValue(300, 'temperature', 'K', 'F')).toBeCloseTo(80.33, 2);
  });
  it('converts pressure', () => {
    expect(convertValue(1, 'pressure', 'bar', 'psi')).toBeCloseTo(14.5038, 4);
    expect(convertValue(100000, 'pressure', 'Pa', 'bar')).toBeCloseTo(1, 9);
    expect(convertValue(14.5038, 'pressure', 'psi', 'Pa')).toBeCloseTo(100000, 0);
  });
  it('converts mass and airflow both ways', () => {
    expect(convertValue(1, 'mass', 'kg', 'lb')).toBeCloseTo(2.20462, 5);
    expect(convertValue(10, 'mass', 'lb', 'kg')).toBeCloseTo(4.5359, 3);
    expect(convertValue(100, 'airflow', 'CFM', 'm3/h')).toBeCloseTo(169.9, 1);
    expect(convertValue(169.9, 'airflow', 'm3/h', 'CFM')).toBeCloseTo(100, 1);
  });
  it('converts power between kW, BTU/h and TR', () => {
    expect(convertValue(1, 'energy', 'kW', 'BTU/h')).toBeCloseTo(3412.142, 3);
    expect(convertValue(12000, 'energy', 'BTU/h', 'TR')).toBeCloseTo(1, 2);
    expect(convertValue(1, 'energy', 'TR', 'kW')).toBeCloseTo(3.51685, 5);
    expect(kwToBtuh(10)).toBeCloseTo(34121.42, 1);
    expect(kwToTr(3.51685)).toBeCloseTo(1, 9);
  });
  it('returns the value unchanged when the units match', () => {
    expect(convertValue(42, 'pressure', 'bar', 'bar')).toBe(42);
  });
});

describe('compressor hp', () => {
  it('rounds motor input up to a trade size', async () => {
    const { tradeCompressorHp, kwToHp } = await import('./unit-conversion');
    expect(kwToHp(0.7457)).toBeCloseTo(1, 5);
    expect(tradeCompressorHp(0.3)).toBe('1/2 hp');
    expect(tradeCompressorHp(0.7457)).toBe('1 hp');
    expect(tradeCompressorHp(4)).toBe('6 hp');
    expect(tradeCompressorHp(500)).toBe('671 hp');
  });
});
