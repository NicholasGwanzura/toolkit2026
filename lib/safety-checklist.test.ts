import { describe, expect, it } from 'vitest';
import { parseSafetyChecklist } from './safety-checklist';

describe('parseSafetyChecklist', () => {
  it('restores what was saved', () => {
    const saved = { '1': { completed: true, date: '2026-12-01', place: 'Plant room' } };
    expect(parseSafetyChecklist(JSON.stringify(saved))).toEqual(saved);
  });
  it('never marks a check done from damaged data', () => {
    expect(parseSafetyChecklist('not json')).toEqual({});
    expect(parseSafetyChecklist('[1]')).toEqual({});
    expect(parseSafetyChecklist('{"1":{"completed":"yes"}}')['1'].completed).toBe(false);
  });
});
