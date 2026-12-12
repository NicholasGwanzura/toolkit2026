'use client';

import { useCallback, useRef, useState } from 'react';
import { ConfirmModal } from '@/components/ui/ConfirmModal';

export interface ConfirmRequest {
  title: string;
  /** Say who it affects and what will happen. */
  description: string;
  confirmLabel: string;
  variant?: 'danger' | 'warning' | 'default';
}

/** `if (!(await confirm({...}))) return;` — render `dialog` once anywhere on the page. */
export function useConfirm() {
  const [request, setRequest] = useState<ConfirmRequest | null>(null);
  const resolver = useRef<(answer: boolean) => void>(() => {});

  const confirm = useCallback((next: ConfirmRequest) => {
    setRequest(next);
    return new Promise<boolean>((resolve) => { resolver.current = resolve; });
  }, []);

  const answer = (value: boolean) => {
    setRequest(null);
    resolver.current(value);
  };

  const dialog = (
    <ConfirmModal
      open={request !== null}
      title={request?.title ?? ''}
      description={request?.description ?? ''}
      confirmLabel={request?.confirmLabel}
      variant={request?.variant ?? 'default'}
      onConfirm={() => answer(true)}
      onCancel={() => answer(false)}
    />
  );

  return { confirm, dialog };
}
