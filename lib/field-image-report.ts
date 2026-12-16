// Pure helpers for the annotated field image report. No browser or PDF dependencies, so they are testable.
import type { ImageRecord } from '@/types/index';

export const TAG_LABELS: Record<ImageRecord['beforeAfter'], string> = {
    before: 'Before',
    after: 'After',
    inspection: 'Inspection',
};

export interface Coordinates { lat: number; lng: number }

/**
 * Reads "lat, lng" in decimal degrees, as the workbench writes it. Accepts spaces, a semicolon,
 * or a space alone as the separator. Returns null for anything out of range or not a coordinate pair.
 */
export function parseCoordinates(tag: string | undefined | null): Coordinates | null {
    if (!tag) return null;
    const match = /^\s*(-?\d{1,3}(?:\.\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/.exec(tag);
    if (!match) return null;
    const lat = Number(match[1]);
    const lng = Number(match[2]);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
    return { lat, lng };
}

function dms(value: number, positive: string, negative: string): string {
    const hemisphere = value < 0 ? negative : positive;
    let abs = Math.abs(value);
    let degrees = Math.floor(abs);
    abs = (abs - degrees) * 60;
    let minutes = Math.floor(abs);
    let seconds = Math.round((abs - minutes) * 60 * 10) / 10;
    if (seconds >= 60) { seconds = 0; minutes += 1; }
    if (minutes >= 60) { minutes = 0; degrees += 1; }
    return `${degrees}° ${String(minutes).padStart(2, '0')}' ${seconds.toFixed(1).padStart(4, '0')}" ${hemisphere}`;
}

/** e.g. 17° 49' 45.1" S, 31° 03' 07.9" E */
export function formatDms({ lat, lng }: Coordinates): string {
    return `${dms(lat, 'N', 'S')}, ${dms(lng, 'E', 'W')}`;
}

/** e.g. -17.82920, 31.05220 */
export function formatDecimal({ lat, lng }: Coordinates): string {
    return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
}

/** Largest size with the same aspect ratio that fits inside maxW × maxH. */
export function fitWithin(width: number, height: number, maxW: number, maxH: number): { width: number; height: number } {
    if (!(width > 0) || !(height > 0)) return { width: maxW, height: maxH };
    const scale = Math.min(maxW / width, maxH / height);
    return { width: width * scale, height: height * scale };
}

/** A safe file name: hevacraz-field-image-inspection-meikles-hotel-2026-12-16.pdf */
export function reportFileName(tag: ImageRecord['beforeAfter'], jobLabel: string, capturedAt: string): string {
    const slug = jobLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '').slice(0, 40) || 'job';
    return `hevacraz-field-image-${tag}-${slug}-${capturedAt.slice(0, 10)}.pdf`;
}
