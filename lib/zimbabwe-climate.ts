// Outdoor conditions for Zimbabwean towns, so a sizing job can start from the site instead of a guess.
//
// Sources (each town lists its own in `sources`):
//  - ASHRAE Handbook - Fundamentals climatic design conditions (ashrae-meteo.info, 2021 edition). ASHRAE has
//    only two Zimbabwe stations, Harare (677750) and Masvingo (679750), so only those towns have a design
//    dry-bulb (the 0.4% annual cooling value).
//  - WMO 1961-1990 climate normals: NOAA/GCOS normals tables, the Deutscher Wetterdienst climate tables (DWD,
//    from the same WMO normals) and the WMO World Weather Information Service (worldweather.wmo.int, supplied
//    by the Zimbabwe Meteorological Services Department). Used for the July mean minimum, the annual mean and
//    the hottest month's mean daily maximum.
//  - NOAA NCEI Integrated Surface Database station list for station altitude where the normals do not give it.
// Values are rounded to whole degrees (halves round up). Planning values only: confirm site conditions.

export const CLIMATE_SOURCE_NOTE =
  'Sources: ASHRAE Handbook - Fundamentals climatic design data (ashrae-meteo.info); WMO 1961-1990 climate normals (NOAA, Deutscher Wetterdienst, WMO World Weather Information Service). Confirm site conditions.';

export type ClimateLevel = 'low' | 'mid' | 'high';

export const CLIMATE_LEVELS: Record<ClimateLevel, { label: string; description: string }> = {
  low: { label: 'Low', description: 'July mean daily minimum. Use it to check head-pressure control and winter operation.' },
  mid: { label: 'Mid', description: 'Annual mean temperature.' },
  high: { label: 'High', description: 'ASHRAE 0.4% annual cooling dry-bulb where the town has one; otherwise an estimate: the hottest month\'s mean daily maximum plus 4°C. Size the plant for this.' },
};

export const DEFAULT_CLIMATE_LEVEL: ClimateLevel = 'high';

/** Where highC comes from: an ASHRAE design value, or the weaker hottest-month mean daily maximum from WMO normals. */
export type HighBasis = 'ashrae-0.4' | 'hottest-month-mean-max';

export interface TownClimate {
  id: string;
  town: string;
  province: string;
  /** Station altitude, m. */
  altitudeM: number;
  /** Station name and WMO id the values come from. */
  station: string;
  /** July mean daily minimum, °C (WMO 1961-1990 normals). */
  lowC: number;
  /** Annual mean temperature, °C (WMO 1961-1990 normals). */
  midC: number;
  /** Hot-season temperature, °C. See highBasis: an ASHRAE 0.4% cooling design dry-bulb, or a hottest-month mean daily maximum. */
  highC: number;
  highBasis: HighBasis;
  /** Mean daily relative humidity averaged over October and November, %. */
  summerRH: number;
  /** One short string with a URL per value group: station and altitude, temperatures, high, humidity. */
  sources: readonly string[];
}

export const PROVINCES = [
  'Harare', 'Bulawayo', 'Manicaland', 'Mashonaland Central', 'Mashonaland East',
  'Mashonaland West', 'Masvingo', 'Matabeleland North', 'Matabeleland South', 'Midlands',
] as const;
export type Province = (typeof PROVINCES)[number];

const ASHRAE = 'https://ashrae-meteo.info';
const DWD = (wmo: string) => `https://www.dwd.de/DWD/klima/beratung/ak/ak_${wmo}_kt.pdf`;
const WWIS = (id: number) => `https://worldweather.wmo.int/en/city.html?cityId=${id}`;
const NOAA = (wmo: string) => `https://web.archive.org/web/20210302170223/ftp://ftp.atdd.noaa.gov/pub/GCOS/WMO-Normals/TABLES/REG__I/ZI/${wmo}.TXT`;
const ISD = 'https://www.ncei.noaa.gov/pub/data/noaa/isd-history.csv';

const t = (
  province: Province, town: string, station: string, altitudeM: number,
  lowC: number, midC: number, highC: number, highBasis: HighBasis, summerRH: number, sources: readonly string[],
): TownClimate => ({ id: `${province}:${town}`, province, town, station, altitudeM, lowC, midC, highC, highBasis, summerRH, sources });

export const ZIMBABWE_TOWNS: readonly TownClimate[] = [
  t('Harare', 'Harare', 'Harare Kutsaga (WMO 67775); design data Harare Intl (WMO 677750)', 1490, 6, 18, 31, 'ashrae-0.4', 56, [
    `Altitude 1490 m, ASHRAE station 677750: ${ASHRAE}`,
    `July minimum 5.5 and annual mean 18.4, WMO 1961-1990 normals, Kutsaga 67775: ${NOAA('67775')}`,
    `High: ASHRAE 0.4% annual cooling dry-bulb 31.2 (mean coincident wet-bulb 16.3), station 677750: ${ASHRAE}`,
    `Humidity: October 48% and November 63%, DWD table for Kutsaga 677750: ${DWD('677750')}`,
  ]),
  t('Bulawayo', 'Bulawayo', 'Bulawayo Airport (WMO 67965); humidity Bulawayo Goetz (WMO 67964)', 1326, 7, 19, 29, 'hottest-month-mean-max', 49, [
    `Altitude 1326 m and July minimum 7.2, annual mean 18.9, WMO 1961-1990 normals, Airport 67965: ${NOAA('67965')}`,
    `High: October mean daily maximum 29.4, WMO World Weather Information Service (no ASHRAE station): ${WWIS(950)}`,
    `Humidity: October 43% and November 55%, DWD table for Goetz 679640: ${DWD('679640')}`,
  ]),
  t('Manicaland', 'Mutare', 'Mutare (WMO World Weather Information Service); altitude of Mutare/Grand Reef (WMO 67885), about 19 km away', 1019, 8, 19, 28, 'hottest-month-mean-max', 72, [
    `July minimum 7.6, annual mean 19.2 (mean of monthly maximum and minimum), hottest month mean daily maximum 27.6 (November), 1961-1990: ${WWIS(954)}`,
    `Altitude 1019 m, NOAA station list, 678850 Mutare/Grand Reef: ${ISD}`,
    `Humidity: no Mutare record found, so Chipinge (about 137 km south) is used: October 69% and November 75%: ${DWD('679830')}`,
  ]),
  t('Manicaland', 'Chipinge', 'Chipinge (WMO 67983)', 1132, 10, 18, 26, 'hottest-month-mean-max', 72, [
    `Altitude 1132 m, NOAA station list: ${ISD}`,
    `July minimum 10.0, annual mean 18.2, November mean daily maximum 26.2, 1961-1990, DWD table: ${DWD('679830')}`,
    `Humidity: October 69% and November 75%, DWD table: ${DWD('679830')}`,
  ]),
  t('Mashonaland Central', 'Mount Darwin', 'Mount Darwin (WMO 67779)', 966, 6, 21, 32, 'hottest-month-mean-max', 56, [
    `Altitude 966 m, NOAA station list: ${ISD}`,
    `July minimum 6.1, annual mean 20.7 (mean of monthly maximum and minimum), October mean daily maximum 31.5, 1961-1990: ${WWIS(956)}`,
    `Humidity: no Mount Darwin record found, so Harare Kutsaga (about 139 km southwest) is used: ${DWD('677750')}`,
  ]),
  t('Mashonaland East', 'Marondera', 'Marondera / Grasslands (WMO 67877)', 1632, 6, 17, 26, 'hottest-month-mean-max', 56, [
    `Altitude 1632 m, NOAA station list, 678770 Grasslands: ${ISD}`,
    `July minimum 5.9, annual mean 17.3 (mean of monthly maximum and minimum), October mean daily maximum 26.0, 1961-1990: ${WWIS(958)}`,
    `Humidity: no Marondera record found, so Harare Kutsaga (about 56 km northwest) is used: ${DWD('677750')}`,
  ]),
  t('Mashonaland West', 'Kariba', 'Kariba (WMO 67761)', 518, 11, 24, 35, 'hottest-month-mean-max', 56, [
    `Altitude 518 m, DWD table for Kariba 677610: ${DWD('677610')}`,
    `July minimum 11.1, annual mean 24.5 (mean of monthly maximum and minimum), October mean daily maximum 35.1, 1961-1990: ${WWIS(966)}`,
    `Humidity: no Kariba record found, so Harare Kutsaga (about 290 km southeast) is used. Kariba is lower and hotter, so treat this as weak: ${DWD('677750')}`,
  ]),
  t('Masvingo', 'Masvingo', 'Masvingo Intl (WMO 679750)', 1096, 6, 19, 34, 'ashrae-0.4', 60, [
    `Altitude 1096 m, ASHRAE station 679750: ${ASHRAE}`,
    `July minimum 5.5 and annual mean 19.4, 1961-1990, DWD table: ${DWD('679750')}`,
    `High: ASHRAE 0.4% annual cooling dry-bulb 33.7 (mean coincident wet-bulb 17.6), station 679750: ${ASHRAE}`,
    `Humidity: October 54% and November 66%, DWD table: ${DWD('679750')}`,
  ]),
  t('Matabeleland North', 'Victoria Falls', 'Victoria Falls Intl (WMO 67843)', 1061, 6, 21, 33, 'hottest-month-mean-max', 46, [
    `Altitude 1061 m, DWD table for 678430: ${DWD('678430')}`,
    `July minimum 5.6, annual mean 21.4 (mean of monthly maximum and minimum), October mean daily maximum 33.4, 1961-1990: ${WWIS(962)}`,
    `Humidity: October 37% and November 55%, DWD table (1967-1976): ${DWD('678430')}`,
  ]),
  t('Matabeleland South', 'Beitbridge', 'Beitbridge (WMO 67991)', 456, 8, 23, 34, 'hottest-month-mean-max', 51, [
    `Altitude 456 m, DWD table for 679910: ${DWD('679910')}`,
    `July minimum 7.9, annual mean 23.2 (mean of monthly maximum and minimum), January mean daily maximum 33.5, 1961-1990: ${WWIS(963)}`,
    `Humidity: October 48% and November 53%, DWD table: ${DWD('679910')}`,
  ]),
  t('Midlands', 'Gweru', 'Gweru Thornhill (WMO 67867)', 1428, 5, 18, 28, 'hottest-month-mean-max', 60, [
    `Altitude 1428 m, DWD table for 678670: ${DWD('678670')}`,
    `July minimum 4.5, annual mean 17.9 (mean of monthly maximum and minimum), October mean daily maximum 28.3, 1961-1990: ${WWIS(953)}`,
    `Humidity: no Gweru record found, so Masvingo (about 128 km southeast) is used: October 54% and November 66%: ${DWD('679750')}`,
  ]),
];

export const townsInProvince = (province: string) => ZIMBABWE_TOWNS.filter((town) => town.province === province);
/** True when the town's High value is an ASHRAE design dry-bulb rather than a hottest-month mean daily maximum. */
export const highIsDesign = (town: TownClimate) => town.highBasis === 'ashrae-0.4';
/**
 * Gap between the ASHRAE 0.4% cooling dry-bulb and the WMO hottest-month mean daily maximum at the two stations that
 * have both: Harare 31 vs 28 (+3 °C) and Masvingo 34 vs 29 (+5 °C). The mean, +4 °C, turns a mean maximum into an
 * estimated design temperature for towns ASHRAE does not cover. It is a derived estimate, not published design data.
 */
export const DESIGN_ESTIMATE_OFFSET_C = 4;
/** The temperature the High level sizes against: ASHRAE where available, otherwise mean maximum + DESIGN_ESTIMATE_OFFSET_C. */
export const sizingHighC = (town: TownClimate) => (highIsDesign(town) ? town.highC : town.highC + DESIGN_ESTIMATE_OFFSET_C);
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
    ambientTemp: level === 'low' ? town.lowC : level === 'mid' ? town.midC : sizingHighC(town),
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
