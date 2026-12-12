// Typical outdoor conditions for Zimbabwean towns, so a sizing job can start from the site instead of a guess.
//
// Source note: typical values for planning, rounded to whole degrees from published climate normals
// (Zimbabwe Meteorological Services Department and WMO station normals) as best known. They are not
// official design data. Confirm site conditions before relying on them.

export const CLIMATE_SOURCE_NOTE = 'Typical values for planning. Confirm site conditions.';

export type ClimateLevel = 'low' | 'mid' | 'high';

export const CLIMATE_LEVELS: Record<ClimateLevel, { label: string; description: string }> = {
  low: { label: 'Low', description: 'Typical July minimum. Use it to check head-pressure control and winter operation.' },
  mid: { label: 'Mid', description: 'Annual mean temperature.' },
  high: { label: 'High', description: 'Hot-season design temperature (about the 1% value, October to November). Size the plant for this.' },
};

export const DEFAULT_CLIMATE_LEVEL: ClimateLevel = 'high';

export interface TownClimate {
  id: string;
  town: string;
  province: string;
  altitudeM: number;
  /** Typical winter (July) mean minimum, °C. */
  lowC: number;
  /** Annual mean temperature, °C. */
  midC: number;
  /** Hot-season design dry-bulb, °C: roughly the 1% value, not the average daily maximum. */
  highC: number;
  /** Typical summer relative humidity, %. */
  summerRH: number;
}

export const PROVINCES = [
  'Harare', 'Bulawayo', 'Manicaland', 'Mashonaland Central', 'Mashonaland East',
  'Mashonaland West', 'Masvingo', 'Matabeleland North', 'Matabeleland South', 'Midlands',
] as const;
export type Province = (typeof PROVINCES)[number];

const t = (province: Province, town: string, altitudeM: number, lowC: number, midC: number, highC: number, summerRH: number): TownClimate =>
  ({ id: `${province}:${town}`, province, town, altitudeM, lowC, midC, highC, summerRH });

export const ZIMBABWE_TOWNS: readonly TownClimate[] = [
  t('Harare', 'Harare', 1490, 7, 18, 33, 45),
  t('Bulawayo', 'Bulawayo', 1340, 6, 19, 34, 40),
  t('Manicaland', 'Mutare', 1020, 8, 19, 33, 55),
  t('Manicaland', 'Chipinge', 1100, 8, 18, 31, 65),
  t('Mashonaland Central', 'Bindura', 1100, 7, 19, 34, 45),
  t('Mashonaland East', 'Marondera', 1620, 5, 17, 31, 45),
  t('Mashonaland West', 'Chinhoyi', 1150, 8, 20, 35, 40),
  t('Mashonaland West', 'Kariba', 520, 14, 25, 41, 40),
  t('Masvingo', 'Masvingo', 1100, 8, 19, 34, 40),
  t('Masvingo', 'Chiredzi', 430, 11, 23, 39, 40),
  t('Matabeleland North', 'Hwange', 1010, 5, 21, 36, 35),
  t('Matabeleland North', 'Victoria Falls', 900, 6, 22, 37, 40),
  t('Matabeleland North', 'Binga', 580, 12, 25, 40, 40),
  t('Matabeleland South', 'Gwanda', 970, 7, 22, 37, 35),
  t('Matabeleland South', 'Beitbridge', 460, 9, 24, 41, 35),
  t('Midlands', 'Gweru', 1430, 5, 18, 32, 45),
];

export const townsInProvince = (province: string) => ZIMBABWE_TOWNS.filter((town) => town.province === province);
export const findTown = (id: string) => ZIMBABWE_TOWNS.find((town) => town.id === id) ?? null;

/** Standard atmosphere: P = 101.325 (1 - 2.25577e-5 h) ^ 5.25588 kPa, h in metres. */
export function pressureFromAltitudeKpa(altitudeM: number): number {
  return 101.325 * Math.pow(1 - 2.25577e-5 * altitudeM, 5.25588);
}

export interface SiteConditions {
  ambientTemp: number;
  ambientRH: number;
  sitePressureKpa: number;
}

/** What choosing a town and level sets on the sizing inputs. Pressure is rounded to 0.1 kPa. */
export function siteConditions(town: TownClimate, level: ClimateLevel): SiteConditions {
  return {
    ambientTemp: level === 'low' ? town.lowC : level === 'mid' ? town.midC : town.highC,
    ambientRH: town.summerRH,
    sitePressureKpa: Math.round(pressureFromAltitudeKpa(town.altitudeM) * 10) / 10,
  };
}

/** True while the inputs still equal what the town and level would set; false once any is changed by hand. */
export function matchesSite(inputs: SiteConditions, town: TownClimate, level: ClimateLevel): boolean {
  const expected = siteConditions(town, level);
  return inputs.ambientTemp === expected.ambientTemp
    && inputs.ambientRH === expected.ambientRH
    && Math.abs(inputs.sitePressureKpa - expected.sitePressureKpa) < 0.05;
}

/** A short description of where the outdoor conditions came from, for the summary and the report. */
export function siteLabel(townId: string | null, level: ClimateLevel, current: SiteConditions): { text: string; custom: boolean } {
  const town = findTown(townId ?? '');
  if (!town) return { text: 'Custom', custom: true };
  if (!matchesSite(current, town, level)) return { text: `Custom (started from ${town.town})`, custom: true };
  return { text: `${town.town}, ${town.province} · ${CLIMATE_LEVELS[level].label} (${current.ambientTemp}°C)`, custom: false };
}
