import { describe, expect, it } from 'vitest';
import { csvCell, toCsv } from './csv';

describe('csvCell', () => {
  it('stops applicant text being run as a spreadsheet formula', () => {
    for (const bad of ['=1+1', '+263 70', '-2', '@SUM(A1)', '\tx']) expect(csvCell(bad).replace(/^"/, ''), bad).toMatch(/^'/);
    expect(csvCell('=HYPERLINK("x","y")')).toBe(`"'=HYPERLINK(""x"",""y"")"`);
  });
  it('leaves numbers and ordinary text alone', () => {
    expect(csvCell(-3)).toBe('-3');
    expect(csvCell('Harare')).toBe('Harare');
    expect(csvCell(undefined)).toBe('');
  });
  it('quotes commas and new lines', () => {
    expect(toCsv([['a,b', 'c\nd']])).toBe('"a,b","c\nd"');
  });
});
