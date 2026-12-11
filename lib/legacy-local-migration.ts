'use client';

// One-time clean-up for devices that still hold photos from before field images moved to the
// server: older versions kept annotated images and installations (with base64 photos) in
// localStorage. Each record is sent to the API, then removed from localStorage; a record the server
// permanently refuses is dropped, and one that fails only because the network is down stays for the
// next visit. Nothing new is ever written to these keys.

import { ApiError, createFieldImageRecord, createInstallation } from '@/lib/api';
import { isRetryable } from '@/lib/gas-log-queue';
import { STORAGE_KEYS } from '@/lib/platformStore';
import type { ImageRecord, Installation } from '@/types/index';

type LegacyItem = Record<string, unknown>;

/** A stable UUID for a legacy record, so a send repeated after a crash is stored once. */
export async function legacyClientRef(kind: string, id: string): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`legacy:${kind}:${id}`)));
  const hex = Array.from(digest.slice(0, 16), (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

function readList(key: string): LegacyItem[] | null {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(key) ?? 'null');
    return Array.isArray(parsed) ? (parsed as LegacyItem[]) : null;
  } catch {
    return null;
  }
}

function writeRemaining(key: string, remaining: LegacyItem[]) {
  if (remaining.length === 0) window.localStorage.removeItem(key);
  else window.localStorage.setItem(key, JSON.stringify(remaining));
}

async function drain(key: string, kind: string, send: (item: LegacyItem, clientRef: string) => Promise<unknown>) {
  const items = readList(key);
  if (!items) {
    if (window.localStorage.getItem(key) !== null) window.localStorage.removeItem(key); // unreadable
    return;
  }
  const remaining = [...items];
  for (const item of items) {
    try {
      await send(item, await legacyClientRef(kind, String(item.id ?? JSON.stringify(item).length)));
    } catch (err) {
      if (isRetryable(err)) break; // offline or signed out: keep the rest for next time
      if (!(err instanceof ApiError) || err.status < 400 || err.status >= 500) break;
      // The server will never accept it (bad data): drop it rather than retry forever.
    }
    remaining.splice(remaining.indexOf(item), 1);
    writeRemaining(key, remaining);
  }
  writeRemaining(key, remaining);
}

let running = false;

/** Safe to call on every visit: it does nothing when there is nothing left in localStorage. */
export async function migrateLegacyLocalImages(): Promise<void> {
  if (typeof window === 'undefined' || running) return;
  if (!window.localStorage.getItem(STORAGE_KEYS.imageRecords) && !window.localStorage.getItem(STORAGE_KEYS.fieldToolkitInstallations)) return;
  running = true;
  try {
    await drain(STORAGE_KEYS.imageRecords, 'image-record', (item, clientRef) => {
      const record = item as unknown as Partial<ImageRecord>;
      if (typeof record.imageDataUrl !== 'string' || !record.imageDataUrl.startsWith('data:image/')) return Promise.reject(new ApiError('Not an image', 400));
      return createFieldImageRecord({
        jobId: record.jobId || 'legacy',
        beforeAfter: record.beforeAfter ?? 'inspection',
        annotationsJson: record.annotationsJson ?? [],
        gpsTag: record.gpsTag,
        imageDataUrl: record.imageDataUrl,
        clientRef,
        recordedAt: record.createdAt,
      });
    });
    await drain(STORAGE_KEYS.fieldToolkitInstallations, 'installation', (item, clientRef) => {
      const installation = item as unknown as Partial<Installation>;
      if (!installation.clientName || !installation.jobDetails) return Promise.reject(new ApiError('Incomplete installation', 400));
      return createInstallation({
        clientName: installation.clientName,
        location: installation.location ?? '',
        jobDetails: installation.jobDetails,
        floorSpace: installation.floorSpace ?? '',
        jobType: installation.jobType ?? 'COLD_ROOM',
        images: (installation.images ?? []).filter((image) => typeof image === 'string' && image.startsWith('data:image/')).slice(0, 10),
        checklistSnapshot: installation.checklistSnapshot ?? null,
        clientRef,
        recordedAt: installation.installationDate,
      } as Parameters<typeof createInstallation>[0]);
    });
  } finally {
    running = false;
  }
}
