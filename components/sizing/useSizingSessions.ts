'use client';

import { useEffect, useRef, useState } from 'react';
import {
  clearSizingDraft, deleteSizingSession, readSizingDraft, readSizingSessions, saveSizingSession, writeSizingDraft,
  type SizingDraft, type SizingSession,
} from '@/lib/sizing-session';

export type SessionSnapshot = Omit<SizingDraft, 'savedAt'>;

interface Options {
  storeId: string | null;
  /** Everything needed to restore the work. Rebuilt every render; changes are detected by value. */
  snapshot: SessionSnapshot;
  user: { id?: string; name?: string } | null;
  onRestore: (saved: SizingSession | SizingDraft) => void;
}

/** Saved cases and the autosaved draft, kept on this device per signed-in technician. */
export function useSizingSessions({ storeId, snapshot, user, onRestore }: Options) {
  const [sessions, setSessions] = useState<SizingSession[]>([]);
  const [draft, setDraft] = useState<SizingDraft | null>(null);
  const [notice, setNotice] = useState('');
  const lastSnapshot = useRef<string | null>(null);

  useEffect(() => {
    if (!storeId) return;
    setSessions(readSizingSessions(storeId));
    setDraft(readSizingDraft(storeId));
  }, [storeId]);

  // Progress is kept on the device while it is typed, so a reload or a dropped signal costs nothing.
  const serialised = JSON.stringify(snapshot);
  useEffect(() => {
    if (!storeId) return;
    if (lastSnapshot.current === null) { lastSnapshot.current = serialised; return; }
    if (lastSnapshot.current === serialised) return;
    lastSnapshot.current = serialised;
    setDraft(null);
    const timer = setTimeout(() => writeSizingDraft(storeId, { savedAt: new Date().toISOString(), ...(JSON.parse(serialised) as SessionSnapshot) }), 700);
    return () => clearTimeout(timer);
  }, [storeId, serialised]);

  return {
    sessions,
    draft,
    notice,
    dismissNotice: () => setNotice(''),
    save(label: string) {
      if (!storeId) return;
      const session: SizingSession = {
        id: crypto.randomUUID(),
        label,
        technicianId: user?.id,
        technicianName: user?.name,
        ...snapshot,
        savedAt: new Date().toISOString(),
      };
      setSessions(saveSizingSession(storeId, session));
      setDraft(null);
      setNotice(`“${label}” saved on this device. Find it under Saved Cases.`);
    },
    resume(saved: SizingSession | SizingDraft) {
      onRestore(saved);
      setDraft(null);
      setNotice('Session restored. Keep going where you left off.');
    },
    remove(id: string) {
      if (storeId) setSessions(deleteSizingSession(storeId, id));
    },
    discardDraft() {
      if (storeId) clearSizingDraft(storeId);
      setDraft(null);
    },
  };
}
