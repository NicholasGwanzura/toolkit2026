import { describe, expect, it } from 'vitest';
import {
  PROVINCES, ZIMBABWE_TOWNS, findTown, highIsDesign, sizingHighC, DESIGN_ESTIMATE_OFFSET_C, matchesSite, pressureFromAltitudeKpa, siteConditions, siteLabel, townsInProvince,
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
    }
  });
  it('names a station and a source for every town', () => {
    for (const town of ZIMBABWE_TOWNS) {
      expect(town.station).toMatch(/WMO \d{5}/);
      expect(town.sources.length).toBeGreaterThanOrEqual(3);
      for (const source of town.sources) expect(source).toMatch(/https?:\/\//);
    }
  });
  it('has an ASHRAE design high only for Harare and Masvingo', () => {
    expect(ZIMBABWE_TOWNS.filter(highIsDesign).map((town) => town.town)).toEqual(['Harare', 'Masvingo']);
  });
  it('keeps altitude in range', () => {
    for (const town of ZIMBABWE_TOWNS) {
      expect(town.altitudeM).toBeGreaterThan(300);
      expect(town.altitudeM).toBeLessThan(2000);
    }
  });
  it('has the hot low-lying towns hotter than the highveld', () => {
    const high = (name: string) => ZIMBABWE_TOWNS.find((town) => town.town === name)!.highC;
    expect(high('Kariba')).toBeGreaterThan(high('Harare'));
    expect(high('Beitbridge')).toBeGreaterThan(high('Bulawayo'));
    expect(high('Kariba')).toBeGreaterThan(high('Masvingo'));
  });
});

describe('estimated design high', () => {
  it('uses ASHRAE where available and mean max + offset elsewhere', () => {
    expect(sizingHighC(findTown('Harare:Harare')!)).toBe(31);
    expect(sizingHighC(findTown('Masvingo:Masvingo')!)).toBe(34);
    const kariba = ZIMBABWE_TOWNS.find((town) => town.town === 'Kariba')!;
    expect(sizingHighC(kariba)).toBe(kariba.highC + DESIGN_ESTIMATE_OFFSET_C);
    expect(siteConditions(kariba, 'high').ambientTemp).toBe(39);
  });
});

describe('site conditions', () => {
  const harare = findTown('Harare:Harare')!;
  it('sets temperature by level, with humidity and pressure from the town', () => {
    expect(siteConditions(harare, 'high')).toEqual({ ambientTemp: 31, ambientRH: 56, sitePressureKpa: 84.7 });
    expect(siteConditions(harare, 'low').ambientTemp).toBe(6);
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
    expect(siteLabel('Harare:Harare', 'high', set)).toEqual({ text: 'Harare, Harare · High (31°C)', custom: false });
    expect(siteLabel('Harare:Harare', 'high', { ...set, ambientRH: 80 }).custom).toBe(true);
    expect(siteLabel(null, 'high', set)).toEqual({ text: 'Custom', custom: true });
  });
});
