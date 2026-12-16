import { describe, expect, it } from 'vitest';
import { aggregateByWorkKind, classifyWorkKind, NOT_RECORDED, provinceFor, type WorkKindLogRow } from './work-kind-analytics';

const row = (over: Partial<WorkKindLogRow>): WorkKindLogRow => ({
    actionType: 'Charge', refrigerant: 'R-410A', kg: 1, gwp: null, firstCharge: false,
    jobNewSystem: null, jobProvince: null, technicianProvince: null, ...over,
});

const noGwp = () => undefined;

describe('classifyWorkKind', () => {
    it('takes the linked job over the log', () => {
        expect(classifyWorkKind({ jobNewSystem: true, firstCharge: false })).toBe('installation');
        expect(classifyWorkKind({ jobNewSystem: false, firstCharge: true })).toBe('servicing');
    });
    it('treats an unlinked first charge as an installation and everything else as servicing', () => {
        expect(classifyWorkKind({ jobNewSystem: null, firstCharge: true })).toBe('installation');
        expect(classifyWorkKind({ jobNewSystem: null, firstCharge: false })).toBe('servicing');
    });
});

describe('provinceFor', () => {
    it('prefers the job site, then the technician, then Not recorded', () => {
        expect(provinceFor({ jobProvince: 'Bulawayo', technicianProvince: 'Harare' })).toBe('Bulawayo');
        expect(provinceFor({ jobProvince: '  ', technicianProvince: 'Harare' })).toBe('Harare');
        expect(provinceFor({ jobProvince: null, technicianProvince: null })).toBe(NOT_RECORDED);
    });
});

describe('aggregateByWorkKind', () => {
    it('splits used and recovered kg by work kind, nationally and per province', () => {
        const result = aggregateByWorkKind([
            row({ jobNewSystem: true, jobProvince: 'Harare', kg: 12 }),
            row({ firstCharge: true, technicianProvince: 'Bulawayo', kg: 3 }),
            row({ actionType: 'Leak Repair', technicianProvince: 'Harare', kg: 1.5 }),
            row({ actionType: 'Recovery', technicianProvince: 'Harare', kg: 2 }),
        ], noGwp, ['Bulawayo', 'Harare', 'Manicaland']);

        expect(result.national.installation).toEqual({ usedKg: 15, usedTco2e: 0, recoveredKg: 0, logs: 2 });
        expect(result.national.servicing).toEqual({ usedKg: 1.5, usedTco2e: 0, recoveredKg: 2, logs: 2 });
        expect(result.provinces.map((p) => p.province)).toEqual(['Bulawayo', 'Harare', 'Manicaland']);
        const harare = result.provinces.find((p) => p.province === 'Harare')!;
        expect(harare.installation.usedKg).toBe(12);
        expect(harare.servicing).toEqual({ usedKg: 1.5, usedTco2e: 0, recoveredKg: 2, logs: 2 });
        expect(result.provinces.find((p) => p.province === 'Manicaland')!.servicing.logs).toBe(0);
        expect(result.basis).toEqual({ fromJob: 1, fromLog: 3, provinceFromJob: 1, provinceFromTechnician: 3, provinceNotRecorded: 0 });
    });

    it('works out CO₂e of gas used from the catalogue GWP, falling back to the log', () => {
        const lookup = (gas: string) => (gas === 'R-410A' ? 2088 : undefined);
        const result = aggregateByWorkKind([
            row({ kg: 10, firstCharge: true }),
            row({ refrigerant: 'R-22', kg: 2, gwp: 1810 }),
            row({ refrigerant: 'Mystery', kg: 5 }),
            row({ actionType: 'Recovery', kg: 4 }),
        ], lookup);
        expect(result.national.installation.usedTco2e).toBeCloseTo(20.88);
        expect(result.national.servicing.usedTco2e).toBeCloseTo(3.62);
        expect(result.national.servicing.usedKg).toBe(7);
        expect(result.national.servicing.recoveredKg).toBe(4);
    });

    it('keeps logs with no province in a Not recorded row, after unexpected names, and matches case', () => {
        const result = aggregateByWorkKind([
            row({ technicianProvince: 'harare' }),
            row({ technicianProvince: 'Atlantis' }),
            row({}),
        ], noGwp, ['Harare']);
        expect(result.provinces.map((p) => p.province)).toEqual(['Harare', 'Atlantis', NOT_RECORDED]);
        expect(result.provinces[0].servicing.logs).toBe(1);
        expect(result.basis.provinceNotRecorded).toBe(1);
    });

    it('ignores negative or missing amounts in the totals but still counts the log', () => {
        const result = aggregateByWorkKind([row({ kg: Number.NaN }), row({ kg: -3 })], noGwp);
        expect(result.national.servicing).toEqual({ usedKg: 0, usedTco2e: 0, recoveredKg: 0, logs: 2 });
    });
});
