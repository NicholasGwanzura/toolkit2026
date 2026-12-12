'use client';

// The offline queues used by the Field Toolkit and by the app shell, with what each one sends.
import { createFieldImageRecord, createInstallation } from '@/lib/api';
import { useOfflineQueue, type QueuedItem } from '@/lib/offline-queue';
import type { ImageRecord } from '@/types/index';

export type NewInstallation = Parameters<typeof createInstallation>[0];
export type NewFieldImage = Omit<ImageRecord, 'id' | 'createdAt'>;

const sendInstallation = (item: QueuedItem<NewInstallation>) =>
  createInstallation({ ...item.payload, clientRef: item.ref, recordedAt: item.savedAt });

const sendFieldImage = (item: QueuedItem<NewFieldImage>) =>
  createFieldImageRecord({ ...item.payload, clientRef: item.ref, recordedAt: item.savedAt });

export const useInstallationQueue = (userId: string | undefined) => useOfflineQueue<NewInstallation>('installations', userId, sendInstallation);

export const useFieldImageQueue = (userId: string | undefined) => useOfflineQueue<NewFieldImage>('field-images', userId, sendFieldImage);
