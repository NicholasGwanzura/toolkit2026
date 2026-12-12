import { describe, expect, it } from 'vitest';
import { FIRST_AID, HAZARD_LABELS, getEmergencySafetyScriptForQuery, getEmergencySafetyScripts } from './emergencySafety';

describe('emergency scripts', () => {
  it.each(['en', 'fr'] as const)('cover every gas the app supports, with a worded hazard (%s)', (language) => {
    const codes = getEmergencySafetyScripts(language).map((script) => script.refrigerantCode);
    for (const code of ['R-290', 'R-32', 'R-744', 'R-22', 'R-717']) expect(codes).toContain(code);
    for (const code of codes) expect(HAZARD_LABELS[language][code]).toBeTruthy();
    expect(FIRST_AID[language].steps.length).toBeGreaterThan(0);
  });
  it('finds the CO2 script from a question', () => {
    expect(getEmergencySafetyScriptForQuery('leak of R744', 'en')?.refrigerantCode).toBe('R-744');
  });
});
