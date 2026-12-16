import { describe, expect, it } from 'vitest';
import {
  normaliseAshrae,
  formatAshrae,
  parseComponents,
  parseTradeNames,
  parseSafetyClass,
  parseGasCardItem,
  splitToxicityFlammability,
} from './parse';

describe('gascard parse', () => {
  it('parses composition with comma decimals', () => {
    expect(parseComponents('HFC-32 [50,0]/HFC-125 [50,0]')).toEqual([
      { component: 'HFC-32', percent: 50 },
      { component: 'HFC-125', percent: 50 },
    ]);
    expect(parseComponents('HFC-32 [23,5]/HFC-125 [25]/HFC-134a [51,5]').map((c) => c.percent)).toEqual([23.5, 25, 51.5]);
    expect(parseComponents(null)).toEqual([]);
    expect(parseComponents('HFC-32')).toEqual([{ component: 'HFC-32', percent: null }]);
  });

  it('splits trade names and removes duplicates', () => {
    expect(parseTradeNames('Suva 410A / Forane 410A / Puron / puron')).toEqual(['Suva 410A', 'Forane 410A', 'Puron']);
    expect(parseTradeNames('')).toEqual([]);
  });

  it('parses the safety class', () => {
    expect(parseSafetyClass('A1 - Lower Toxicity and No Flammability')).toBe('A1');
    expect(parseSafetyClass('A2L - Lower Toxicity and Lower Flammability')).toBe('A2L');
    expect(parseSafetyClass('B2L - Higher Toxicity and Lower Flammability')).toBe('B2L');
    expect(parseSafetyClass('')).toBeNull();
    expect(parseSafetyClass('Unknown')).toBeNull();
    expect(splitToxicityFlammability('A2L - Lower Toxicity and Lower Flammability')).toEqual({
      toxicity: 'Lower Toxicity',
      flammability: 'Lower Flammability',
    });
  });

  it('normalises ASHRAE designations', () => {
    expect(normaliseAshrae('R-410A')).toBe('R410A');
    expect(normaliseAshrae('r410a')).toBe('R410A');
    expect(normaliseAshrae(' R 410A ')).toBe('R410A');
    expect(formatAshrae('r410a')).toBe('R-410A');
    expect(formatAshrae('R-12B2')).toBe('R-12B2');
    expect(formatAshrae('')).toBeNull();
  });

  it('maps a whole item', () => {
    const rec = parseGasCardItem({
      name: 'HFC-32',
      data: {
        'ASHRAE designation': 'R-32',
        'Global warming potential': 771,
        'Ozone depleting potential': 0,
        'Controlled Under Montreal Protocol (MP)': 'Yes',
        'Toxicity and Flammability Class': 'A2L - Lower Toxicity and Lower Flammability',
        'GWP Source': '6<sup>th</sup> Assessment Report',
        logos: ['HFC'],
      },
    });
    expect(rec).toMatchObject({ ashraeCode: 'R-32', gwp: '771', odp: '0', montrealControlled: true, safetyClass: 'A2L', logos: ['HFC'] });
    expect(rec.gwpSource).toBe('6th Assessment Report');
  });
});
