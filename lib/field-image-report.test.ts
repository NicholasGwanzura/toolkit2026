import { describe, expect, it } from 'vitest';
import { fitWithin, formatDecimal, formatDms, parseCoordinates, reportFileName } from './field-image-report';

describe('parseCoordinates', () => {
    it('reads the workbench format and common variants', () => {
        expect(parseCoordinates('-17.82920, 31.05220')).toEqual({ lat: -17.8292, lng: 31.0522 });
        expect(parseCoordinates('-17.8292;31.0522')).toEqual({ lat: -17.8292, lng: 31.0522 });
        expect(parseCoordinates(' -17.8292 31.0522 ')).toEqual({ lat: -17.8292, lng: 31.0522 });
    });
    it('rejects free text and out-of-range values', () => {
        expect(parseCoordinates('Harare CBD')).toBeNull();
        expect(parseCoordinates('95, 31')).toBeNull();
        expect(parseCoordinates('-17, 190')).toBeNull();
        expect(parseCoordinates('')).toBeNull();
        expect(parseCoordinates(undefined)).toBeNull();
    });
});

describe('coordinate formatting', () => {
    it('formats decimal to five places and DMS with hemispheres', () => {
        const harare = { lat: -17.8292, lng: 31.0522 };
        expect(formatDecimal(harare)).toBe('-17.82920, 31.05220');
        expect(formatDms(harare)).toBe(`17° 49' 45.1" S, 31° 03' 07.9" E`);
        expect(formatDms({ lat: 51.5, lng: -0.1275 })).toBe(`51° 30' 00.0" N, 0° 07' 39.0" W`);
    });
    it('carries rounded seconds into minutes', () => {
        expect(formatDms({ lat: 10.999999, lng: 0 })).toBe(`11° 00' 00.0" N, 0° 00' 00.0" E`);
    });
});

describe('fitWithin', () => {
    it('keeps the aspect ratio inside the box', () => {
        expect(fitWithin(1280, 960, 170, 120)).toEqual({ width: 160, height: 120 });
        expect(fitWithin(960, 1280, 170, 120)).toEqual({ width: 90, height: 120 });
        expect(fitWithin(1280, 400, 170, 120)).toEqual({ width: 170, height: 53.125 });
    });
    it('falls back to the box for unknown sizes', () => {
        expect(fitWithin(0, 0, 170, 120)).toEqual({ width: 170, height: 120 });
    });
});

describe('reportFileName', () => {
    it('builds a safe, dated name', () => {
        expect(reportFileName('inspection', 'Meikles Hotel, 2026-12-16', '2026-12-16T09:30:00.000Z'))
            .toBe('hevacraz-field-image-inspection-meikles-hotel-2026-12-16-2026-12-16.pdf');
        expect(reportFileName('after', '***', '2026-01-02T00:00:00Z')).toBe('hevacraz-field-image-after-job-2026-01-02.pdf');
    });
});
