'use client';

import { useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useDialogBehaviour } from './useDialogBehaviour';

export type DrawerSize = 'md' | 'lg' | 'xl';

const SIZE_CLASSES: Record<DrawerSize, string> = {
  md: 'sm:max-w-md',
  lg: 'sm:max-w-xl',
  xl: 'sm:max-w-3xl',
};

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  /** Short line under the title, e.g. a status or a registration number. */
  description?: ReactNode;
  children: ReactNode;
  /** Sticky footer, usually the record's actions (Approve / Reject). */
  footer?: ReactNode;
  size?: DrawerSize;
}

/**
 * Side panel for viewing or acting on one record without leaving the list. It slides in from the right on
 * desktop and fills the screen on phones. Use Modal for short confirmations and Drawer for record detail.
 */
export function Drawer({ open, onClose, title, description, children, footer, size = 'lg' }: DrawerProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useDialogBehaviour(open, onClose, panelRef);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div className="fixed inset-0 z-[60] flex justify-end" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <div className="absolute inset-0 bg-[#1C1917]/40" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        tabIndex={-1}
        className={cn(
          'relative flex h-full w-full flex-col border-l border-[#E5E0DB] bg-white outline-none',
          SIZE_CLASSES[size],
        )}
      >
        <div className="flex items-start gap-3 border-b border-[#E5E0DB] px-5 py-4 sm:px-6">
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="text-lg font-semibold text-[#1C1917]">{title}</h2>
            {description && <div className="mt-1 text-sm text-[#78716C]">{description}</div>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[#78716C] hover:bg-[#F7F4EF] hover:text-[#1C1917] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1C1917]"
            aria-label="Close panel"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
        {footer && <div className="border-t border-[#E5E0DB] bg-[#F7F4EF] px-5 py-4 sm:px-6">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}
