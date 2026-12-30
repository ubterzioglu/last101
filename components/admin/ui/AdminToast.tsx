'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { TONE_STYLES } from '@/components/site/tones';
import { cn } from '@/lib/utils/cn';

export type AdminToastTone = 'success' | 'error' | 'info';

export interface AdminToastOptions {
  /** Label of the optional action button, e.g. "Geri al". */
  actionLabel?: string;
  onAction?: () => void | Promise<void>;
  /** Defaults: 5 s, 8 s with an action, 7 s for errors. */
  durationMs?: number;
}

interface ToastItem extends AdminToastOptions {
  id: number;
  tone: AdminToastTone;
  message: string;
}

export interface AdminToastApi {
  show: (message: string, tone?: AdminToastTone, options?: AdminToastOptions) => void;
  success: (message: string, options?: AdminToastOptions) => void;
  error: (message: string, options?: AdminToastOptions) => void;
  info: (message: string, options?: AdminToastOptions) => void;
}

const TONES = {
  success: TONE_STYLES.green,
  error: TONE_STYLES.red,
  info: TONE_STYLES.blue,
} as const;

const AdminToastContext = createContext<AdminToastApi | null>(null);

function ToastRow({ toast, onDismiss }: { toast: ToastItem; onDismiss: (id: number) => void }) {
  const [busy, setBusy] = useState(false);
  const styles = TONES[toast.tone];
  const duration = toast.durationMs ?? (toast.onAction ? 8000 : toast.tone === 'error' ? 7000 : 5000);
  const timerRef = useRef<number | null>(null);

  const start = useCallback(() => {
    timerRef.current = window.setTimeout(() => onDismiss(toast.id), duration);
  }, [duration, onDismiss, toast.id]);
  const stop = () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
  };

  useEffect(() => {
    start();
    return stop;
  }, [start]);

  return (
    <li
      onMouseEnter={stop}
      onMouseLeave={start}
      onFocus={stop}
      onBlur={start}
      className={cn(
        'pointer-events-auto flex items-start gap-3 rounded-card border border-l-4 bg-white px-4 py-3 text-sm text-ink shadow-float',
        'border-line',
        toast.tone === 'success' && 'border-l-alm-green',
        toast.tone === 'error' && 'border-l-alm-red',
        toast.tone === 'info' && 'border-l-alm-blue',
      )}
    >
      <p className={cn('min-w-0 flex-1 py-1 font-medium', toast.tone === 'error' && styles.text)}>{toast.message}</p>
      {toast.actionLabel && toast.onAction ? (
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await toast.onAction?.();
            } finally {
              onDismiss(toast.id);
            }
          }}
          className="min-h-[36px] shrink-0 rounded-btn px-2 font-semibold text-brand-700 underline underline-offset-4 hover:text-brand-800 disabled:opacity-50"
        >
          {toast.actionLabel}
        </button>
      ) : null}
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Bildirimi kapat"
        className="-mr-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-btn text-muted hover:text-ink"
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
    </li>
  );
}

/** Toast stack for the admin panel (bottom right, bottom full width on phones). */
export function AdminToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const api = useMemo<AdminToastApi>(() => {
    const show = (message: string, tone: AdminToastTone = 'info', options: AdminToastOptions = {}) => {
      const id = nextId.current++;
      setToasts((current) => [...current.slice(-3), { id, tone, message, ...options }]);
    };
    return {
      show,
      success: (message, options) => show(message, 'success', options),
      error: (message, options) => show(message, 'error', options),
      info: (message, options) => show(message, 'info', options),
    };
  }, []);

  const errors = toasts.filter((toast) => toast.tone === 'error');
  const others = toasts.filter((toast) => toast.tone !== 'error');

  return (
    <AdminToastContext.Provider value={api}>
      {children}
      <div className="pointer-events-none fixed inset-x-4 bottom-4 z-[60] flex flex-col gap-2 sm:left-auto sm:right-6 sm:w-[380px]">
        <ol role="alert" aria-live="assertive" className="flex flex-col gap-2">
          {errors.map((toast) => (
            <ToastRow key={toast.id} toast={toast} onDismiss={dismiss} />
          ))}
        </ol>
        <ol role="status" aria-live="polite" className="flex flex-col gap-2">
          {others.map((toast) => (
            <ToastRow key={toast.id} toast={toast} onDismiss={dismiss} />
          ))}
        </ol>
      </div>
    </AdminToastContext.Provider>
  );
}

const NOOP_TOAST: AdminToastApi = {
  show: () => undefined,
  success: () => undefined,
  error: () => undefined,
  info: () => undefined,
};

/** Toast API; a no-op outside `AdminToastProvider` (e.g. in unit-rendered components). */
export function useAdminToast(): AdminToastApi {
  return useContext(AdminToastContext) ?? NOOP_TOAST;
}
