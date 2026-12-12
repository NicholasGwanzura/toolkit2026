import { describe, expect, it } from 'vitest';
import {
  PROVINCES, ZIMBABWE_TOWNS, findTown, matchesSite, pressureFromAltitudeKpa, siteConditions, siteLabel, townsInProvince,
} from './zimbabwe-climate';

describe('standard atmosphere pressure', () => {
  it('is 101.325 kPa at sea level', () => {
    expect(pressureFromAltitudeKpa(0)).toBeCloseTo(101.325, 6);
  });
  it('gives about 84.7 kPa at Harare, 1490 m', () => {
    const p = pressureFromAltitudeKpa(1490);
    expect(p).toBeGreaterThan(84.4);
    expect(p).toBeLessThan(85.0);
  });
  it('gives about 89.9 kPa at 1000 m, the textbook value', () => {
    expect(pressureFromAltitudeKpa(1000)).toBeCloseTo(89.87, 1);
  });
});

describe('Zimbabwe towns', () => {
  it('covers all ten provinces', () => {
    expect(PROVINCES).toHaveLength(10);
    for (const province of PROVINCES) expect(townsInProvince(province).length).toBeGreaterThan(0);
  });
  it('has unique ids and whole-degree temperatures', () => {
    expect(new Set(ZIMBABWE_TOWNS.map((town) => town.id)).size).toBe(ZIMBABWE_TOWNS.length);
    for (const town of ZIMBABWE_TOWNS) {
      for (const value of [town.lowC, town.midC, town.highC]) expect(Number.isInteger(value)).toBe(true);
    }
  });
  it('orders low, mid and high, with sane humidity and altitude', () => {
    for (const town of ZIMBABWE_TOWNS) {
      expect(town.lowC).toBeLessThan(town.midC);
      expect(town.midC).toBeLessThan(town.highC);
      expect(town.summerRH).toBeGreaterThanOrEqual(20);
      expect(town.summerRH).toBeLessThanOrEqual(90);
      expect(town.altitudeM).toBeGreaterThan(300);
      expect(town.altitudeM).toBeLessThan(2000);
    }
  });
  it('has the hot low-lying towns hotter than the highveld', () => {
    const high = (name: string) => ZIMBABWE_TOWNS.find((town) => town.town === name)!.highC;
    expect(high('Kariba')).toBeGreaterThan(high('Harare'));
    expect(high('Beitbridge')).toBeGreaterThan(high('Bulawayo'));
    expect(high('Chiredzi')).toBeGreaterThan(high('Masvingo'));
  });
});

describe('site conditions', () => {
  const harare = findTown('Harare:Harare')!;
  it('sets temperature by level, with humidity and pressure from the town', () => {
    expect(siteConditions(harare, 'high')).toEqual({ ambientTemp: 33, ambientRH: 45, sitePressureKpa: 84.7 });
    expect(siteConditions(harare, 'low').ambientTemp).toBe(7);
    expect(siteConditions(harare, 'mid').ambientTemp).toBe(18);
  });
  it('detects a hand-edited value as custom', () => {
    const set = siteConditions(harare, 'high');
    expect(matchesSite(set, harare, 'high')).toBe(true);
    expect(matchesSite({ ...set, ambientTemp: 36 }, harare, 'high')).toBe(false);
    expect(matchesSite(set, harare, 'low')).toBe(false);
  });
  it('labels the site, or Custom once a value is edited', () => {
    const set = siteConditions(harare, 'high');
    expect(siteLabel('Harare:Harare', 'high', set)).toEqual({ text: 'Harare, Harare · High (33°C)', custom: false });
    expect(siteLabel('Harare:Harare', 'high', { ...set, ambientRH: 80 }).custom).toBe(true);
    expect(siteLabel(null, 'high', set)).toEqual({ text: 'Custom', custom: true });
  });
});
