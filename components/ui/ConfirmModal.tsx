'use client';

import { ReactNode, useEffect, useRef } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'warning' | 'default';
  onConfirm: () => void;
  onCancel: () => void;
  children?: ReactNode;
}

const CONFIRM_STYLES: Record<string, string> = {
  danger:  'bg-red-600 hover:bg-red-700 text-white',
  warning: 'bg-[#B45309] hover:bg-[#92400E] text-white',
  default: 'bg-[#2C2420] hover:bg-[#3d342f] text-white',
};

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  onConfirm,
  onCancel,
  children,
}: ConfirmModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const onCancelRef = useRef(onCancel);
  useEffect(() => { onCancelRef.current = onCancel; });

  // Focus starts on Cancel, Escape closes, Tab stays inside, and focus returns where it came from.
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    cancelRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { onCancelRef.current(); return; }
      if (event.key !== 'Tab') return;
      const items = panelRef.current?.querySelectorAll<HTMLElement>('button:not([disabled]), input, select, textarea, a[href]');
      if (!items || items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      previous?.focus();
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-title"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={onCancel}
        aria-hidden="true"
      />

      {/* Panel */}
      <div ref={panelRef} className="relative bg-white rounded-2xl shadow-lg w-full max-w-md p-6 flex flex-col gap-4">
        <div className="flex items-start gap-3">
          <div className={cn(
            'flex-shrink-0 h-10 w-10 rounded-full flex items-center justify-center',
            variant === 'danger' ? 'bg-red-100' : 'bg-[#FEF3C7]'
          )}>
            <AlertTriangle className={cn(
              'h-5 w-5',
              variant === 'danger' ? 'text-red-600' : 'text-[#FF6B35]'
            )} />
          </div>
          <div className="flex-1 min-w-0">
            <h2 id="confirm-title" className="text-base font-semibold text-[#1C1917]">{title}</h2>
            <p className="mt-1 text-sm text-[#78716C]">{description}</p>
          </div>
          <button
            onClick={onCancel}
            className="flex-shrink-0 text-[#78716C] hover:text-[#57534E] transition-colors"
            aria-label="Close dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {children && <div className="text-sm text-[#57534E]">{children}</div>}

        <div className="flex gap-3 justify-end pt-2">
          <button
            ref={cancelRef}
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-[#44403C] bg-[#F5F5F4] hover:bg-[#F5F5F4] rounded-xl transition-colors"
          >
            {cancelLabel}
          </button>
          <button
            onClick={onConfirm}
            className={cn('px-4 py-2 text-sm font-medium rounded-xl transition-colors', CONFIRM_STYLES[variant])}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
