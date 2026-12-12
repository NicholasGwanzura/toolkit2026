'use client';

// Saves field records on this device first, then sends them when there is a connection. Kept in
// IndexedDB, which has room for photos, separately for each signed-in person. Each item carries its
// own reference, so a send retried after a dropped connection is stored only once on the server.

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { isRetryable } from '@/lib/gas-log-queue';

export interface QueuedItem<T> {
  ref: string;
  payload: T;
  /** When the work was saved on the device, which the server keeps as its time. */
  savedAt: string;
}

interface StoredQueue<T> {
  items: QueuedItem<T>[];
  failed: Record<string, string>;
}

const DB_NAME = 'coolpro-offline';
const STORE = 'queues';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function readQueue<T>(key: string): Promise<StoredQueue<T>> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const request = db.transaction(STORE, 'readonly').objectStore(STORE).get(key);
    request.onsuccess = () => resolve((request.result as StoredQueue<T> | undefined) ?? { items: [], failed: {} });
    request.onerror = () => reject(request.error);
  });
}

async function writeQueue<T>(key: string, value: StoredQueue<T>): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

interface QueueState<T> {
  items: QueuedItem<T>[];
  failed: Record<string, string>;
  syncing: boolean;
  storageProblem: string;
}

const EMPTY_STATE: QueueState<never> = { items: [], failed: {}, syncing: false, storageProblem: '' };

// One queue per kind and person, shared by every component that shows it, so the app shell can send
// waiting records while a toolkit tab shows the same list.
interface Store<T> {
  state: QueueState<T>;
  listeners: Set<() => void>;
  loaded: Promise<void> | null;
}

const stores = new Map<string, Store<unknown>>();

function getStore<T>(key: string): Store<T> {
  let store = stores.get(key);
  if (!store) {
    store = { state: EMPTY_STATE, listeners: new Set(), loaded: null };
    stores.set(key, store);
  }
  return store as Store<T>;
}

function setState<T>(key: string, change: (state: QueueState<T>) => QueueState<T>, persist = true) {
  const store = getStore<T>(key);
  store.state = change(store.state);
  store.listeners.forEach((listener) => listener());
  if (!persist || store.state.storageProblem) return;
  const { items, failed } = store.state;
  // Wait for the saved copy to be read first, so it is never overwritten with a shorter list.
  void (store.loaded ?? Promise.resolve())
    .then(() => writeQueue(key, { items: getStore<T>(key).state.items, failed: getStore<T>(key).state.failed ?? failed }))
    .catch(() => setState<T>(key, (state) => ({ ...state, storageProblem: items.length ? 'Could not save on this device. Free some storage space and try again.' : state.storageProblem }), false));
}

function load<T>(key: string): Promise<void> {
  const store = getStore<T>(key);
  store.loaded ??= readQueue<T>(key)
    .then((stored) => {
      setState<T>(key, (state) => ({
        ...state,
        items: [...stored.items, ...state.items.filter((item) => !stored.items.some((saved) => saved.ref === item.ref))],
        failed: { ...stored.failed, ...state.failed },
      }), false);
    })
    .catch(() => {
      setState<T>(key, (state) => ({ ...state, storageProblem: 'This browser cannot keep records on the device, so they need a connection to save.' }), false);
    });
  return store.loaded;
}

async function syncAll<T>(key: string, send: (item: QueuedItem<T>) => Promise<unknown>) {
  await load<T>(key);
  const { state } = getStore<T>(key);
  if (state.syncing || !navigator.onLine) return;
  const todo = state.items.filter((item) => !state.failed[item.ref]);
  if (todo.length === 0) return;
  setState<T>(key, (current) => ({ ...current, syncing: true }), false);
  let stopped = false;
  try {
    for (const item of todo) {
      if (!getStore<T>(key).state.items.some((entry) => entry.ref === item.ref)) continue;
      try {
        await send(item);
        setState<T>(key, (current) => ({ ...current, items: current.items.filter((entry) => entry.ref !== item.ref) }));
      } catch (err) {
        if (isRetryable(err)) { stopped = true; break; } // offline, signed out or server trouble: keep it and try later
        setState<T>(key, (current) => ({ ...current, failed: { ...current.failed, [item.ref]: err instanceof Error ? err.message : 'The server refused this record.' } }));
      }
    }
  } finally {
    setState<T>(key, (current) => ({ ...current, syncing: false }), false);
  }
  const sent = new Set(todo.map((item) => item.ref));
  const after = getStore<T>(key).state;
  if (!stopped && after.items.some((item) => !sent.has(item.ref) && !after.failed[item.ref])) void syncAll(key, send);
}

export function useOfflineQueue<T>(kind: string, userId: string | undefined, send: (item: QueuedItem<T>) => Promise<unknown>) {
  const key = userId ? `${kind}:${userId}` : null;
  const [isOnline, setIsOnline] = useState(true);
  const sendRef = useRef(send);
  useEffect(() => { sendRef.current = send; }, [send]);

  const subscribe = useCallback((listener: () => void) => {
    if (!key) return () => {};
    const store = getStore<T>(key);
    store.listeners.add(listener);
    return () => { store.listeners.delete(listener); };
  }, [key]);
  const { items, failed, syncing, storageProblem } = useSyncExternalStore(
    subscribe,
    () => (key ? getStore<T>(key).state : (EMPTY_STATE as QueueState<T>)),
    () => EMPTY_STATE as QueueState<T>,
  );

  const run = useCallback(() => {
    if (key) void syncAll<T>(key, (item) => sendRef.current(item));
  }, [key]);

  // Load what was saved on this device, send anything waiting, and send again when the connection returns.
  useEffect(() => {
    setIsOnline(navigator.onLine);
    run();
    const online = () => { setIsOnline(true); run(); };
    const offline = () => setIsOnline(false);
    window.addEventListener('online', online);
    window.addEventListener('offline', offline);
    return () => {
      window.removeEventListener('online', online);
      window.removeEventListener('offline', offline);
    };
  }, [run]);

  const submit = useCallback((payload: T) => {
    const item: QueuedItem<T> = { ref: crypto.randomUUID(), payload, savedAt: new Date().toISOString() };
    if (key) {
      void load<T>(key);
      setState<T>(key, (state) => ({ ...state, items: [...state.items, item] }));
      run();
    }
    return item.ref;
  }, [key, run]);

  const retryFailed = useCallback((ref: string) => {
    if (!key) return;
    setState<T>(key, (state) => {
      const next = { ...state.failed };
      delete next[ref];
      return { ...state, failed: next };
    });
    run();
  }, [key, run]);

  const discard = useCallback((ref: string) => {
    if (!key) return;
    setState<T>(key, (state) => {
      const next = { ...state.failed };
      delete next[ref];
      return { ...state, items: state.items.filter((item) => item.ref !== ref), failed: next };
    });
  }, [key]);

  return { items, failed, isOnline, syncing, storageProblem, submit, retry: run, retryFailed, discard };
}
