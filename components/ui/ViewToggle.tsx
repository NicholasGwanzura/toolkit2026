'use client';

import { useCallback, useEffect, useState } from 'react';
import { LayoutGrid, List } from 'lucide-react';
import { cn } from '@/lib/utils';

export type ViewMode = 'list' | 'cards';

/**
 * Remembered List / Cards choice. First paint is "list" (matches the server); after mount it adopts the saved
 * choice, or Cards on a phone and List on desktop when nothing is saved yet.
 */
export function useViewMode(storageKey: string): [ViewMode, (view: ViewMode) => void] {
  const [view, setView] = useState<ViewMode>('list');
  useEffect(() => {
    const saved = window.localStorage.getItem(storageKey);
    const next: ViewMode = saved === 'list' || saved === 'cards' ? saved : window.matchMedia('(max-width: 639px)').matches ? 'cards' : 'list';
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is only readable after mount
    setView(next);
  }, [storageKey]);
  const choose = useCallback((next: ViewMode) => {
    setView(next);
    window.localStorage.setItem(storageKey, next);
  }, [storageKey]);
  return [view, choose];
}

/** Pill segmented control: List | Cards. */
export function ViewToggle({ value, onChange, label = 'View' }: { value: ViewMode; onChange: (view: ViewMode) => void; label?: string }) {
  const options = [
    { id: 'list' as const, label: 'List', Icon: List },
    { id: 'cards' as const, label: 'Cards', Icon: LayoutGrid },
  ];
  return (
    <div role="group" aria-label={label} className="inline-flex items-center gap-1 rounded-full border border-[#E5E0DB] bg-white p-1">
      {options.map(({ id, label: text, Icon }) => (
        <button
          key={id}
          type="button"
          aria-pressed={value === id}
          onClick={() => onChange(id)}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1C1917] focus-visible:ring-offset-1',
            value === id ? 'bg-[#1C1917] text-white' : 'text-[#57534E] hover:bg-[#FAFAF9]',
          )}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
          {text}
        </button>
      ))}
    </div>
  );
}
