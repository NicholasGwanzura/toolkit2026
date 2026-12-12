'use client';

// Incident reports are saved on the device first, like gas logs, so one can be filed with no signal.
import { createOccupationalAccident } from '@/lib/api';
import { useOfflineQueue, type QueuedItem } from '@/lib/offline-queue';

export type NewIncident = Parameters<typeof createOccupationalAccident>[0];

export const MIN_INCIDENT_DESCRIPTION = 20;

const sendIncident = (item: QueuedItem<NewIncident>) => createOccupationalAccident(item.payload);

export const useIncidentQueue = (userId: string | undefined) => useOfflineQueue<NewIncident>('incidents', userId, sendIncident);
