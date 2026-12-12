'use client';

// Offline-first queue for refrigerant logs. A log is saved on the device first, then synced one at
// a time. A log the server refuses (bad data) is marked failed with the reason instead of retrying
// forever; a log that only failed because the network is down stays queued.
//
// There is one queue per person, shared by every component that shows it, so the app shell can send
// waiting logs on load while the gas register shows the same list.

import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { ApiError, createGasLogs, searchRefrigerantsOnce } from '@/lib/api';
import { STORAGE_KEYS } from '@/lib/platformStore';
import type { RefrigerantLog } from '@/types/index';

interface StoredQueue {
  logs?: RefrigerantLog[];
  failed?: Record<string, string>;
  // Older versions stored pending ids separately; they are all still queued logs.
  ids?: string[];
}

/** Worth trying again later: no connection, an expired session, rate limiting or a server fault. */
export function isRetryable(err: unknown): boolean {
  if (err instanceof TypeError) return true; // fetch could not reach the server
  if (err instanceof ApiError) return err.status === 401 || err.status === 408 || err.status === 429 || err.status >= 500;
  return false;
}

interface QueueState {
  queue: RefrigerantLog[];
  failed: Record<string, string>;
  syncing: boolean;
}

const EMPTY: QueueState = { queue: [], failed: {}, syncing: false };

interface Store {
  state: QueueState;
  listeners: Set<() => void>;
}

const stores = new Map<string, Store>();

function readStored(key: string): QueueState {
  try {
    const stored = JSON.parse(window.localStorage.getItem(key) ?? '{}') as StoredQueue;
    const ids = new Set(stored.ids ?? (stored.logs ?? []).map(log => log.id));
    return { queue: (stored.logs ?? []).filter(log => ids.has(log.id)), failed: stored.failed ?? {}, syncing: false };
  } catch {
    return EMPTY;
  }
}

function getStore(key: string): Store {
  let store = stores.get(key);
  if (!store) {
    store = { state: readStored(key), listeners: new Set() };
    stores.set(key, store);
  }
  return store;
}

function update(key: string, change: (state: QueueState) => QueueState) {
  const store = getStore(key);
  store.state = change(store.state);
  try {
    const { queue, failed } = store.state;
    window.localStorage.setItem(key, JSON.stringify({ ids: queue.map(log => log.id), logs: queue, failed }));
  } catch (err) {
    console.error('Could not save the offline log queue:', err);
  }
  store.listeners.forEach(listener => listener());
}

/** A gas chosen from the built-in offline list has no registry id yet. Find it before sending, so GWP and ODP are recorded. */
async function withRegistryId(log: RefrigerantLog): Promise<RefrigerantLog> {
  if (log.refrigerantId) return log;
  const found = await searchRefrigerantsOnce({ q: log.refrigerantType, pageSize: 20 });
  const match = found.data.find(item => item.ashraeCode?.toUpperCase() === log.refrigerantType.toUpperCase());
  return match ? { ...log, refrigerantId: match.id } : log;
}

async function syncAll(key: string) {
  const store = getStore(key);
  if (store.state.syncing || !navigator.onLine) return;
  const todo = store.state.queue.filter(log => !store.state.failed[log.id]);
  if (todo.length === 0) return;
  update(key, state => ({ ...state, syncing: true }));
  let stopped = false;
  try {
    for (const log of todo) {
      // Removed while an earlier one was sending.
      if (!getStore(key).state.queue.some(item => item.id === log.id)) continue;
      try {
        await createGasLogs([await withRegistryId(log)]);
        update(key, state => ({ ...state, queue: state.queue.filter(item => item.id !== log.id) }));
      } catch (err) {
        if (isRetryable(err)) { stopped = true; break; } // offline, signed out or server trouble: keep everything queued and stop
        update(key, state => ({ ...state, failed: { ...state.failed, [log.id]: err instanceof Error ? err.message : 'The server refused this log.' } }));
      }
    }
  } finally {
    update(key, state => ({ ...state, syncing: false }));
  }
  // Anything saved while this run was sending.
  const sent = new Set(todo.map(log => log.id));
  const { queue, failed } = getStore(key).state;
  if (!stopped && queue.some(log => !sent.has(log.id) && !failed[log.id])) void syncAll(key);
}

export function useGasLogQueue(userId: string | undefined) {
  const key = userId ? `${STORAGE_KEYS.fieldToolkitPendingSync}:${userId}` : null;
  const [isOnline, setIsOnline] = useState(true);

  const subscribe = useCallback((listener: () => void) => {
    if (!key) return () => {};
    const store = getStore(key);
    store.listeners.add(listener);
    return () => { store.listeners.delete(listener); };
  }, [key]);
  const { queue, failed, syncing } = useSyncExternalStore(subscribe, () => (key ? getStore(key).state : EMPTY), () => EMPTY);

  // Send anything waiting from an earlier visit, and again whenever the connection comes back.
  useEffect(() => {
    setIsOnline(navigator.onLine);
    if (key) void syncAll(key);
    const online = () => { setIsOnline(true); if (key) void syncAll(key); };
    const offline = () => setIsOnline(false);
    window.addEventListener('online', online);
    window.addEventListener('offline', offline);
    return () => {
      window.removeEventListener('online', online);
      window.removeEventListener('offline', offline);
    };
  }, [key]);

  const submit = useCallback((log: RefrigerantLog) => {
    if (!key) return;
    update(key, state => ({ ...state, queue: [log, ...state.queue] }));
    void syncAll(key);
  }, [key]);

  const retry = useCallback(() => { if (key) void syncAll(key); }, [key]);

  /** Give a failed log another go, for example after the person has been told what was wrong. */
  const retryFailed = useCallback((id: string) => {
    if (!key) return;
    update(key, state => {
      const next = { ...state.failed };
      delete next[id];
      return { ...state, failed: next };
    });
    void syncAll(key);
  }, [key]);

  const discard = useCallback((id: string) => {
    if (!key) return;
    update(key, state => {
      const next = { ...state.failed };
      delete next[id];
      return { ...state, queue: state.queue.filter(log => log.id !== id), failed: next };
    });
  }, [key]);

  return { queue, failed, isOnline, syncing, submit, retry, retryFailed, discard };
}
