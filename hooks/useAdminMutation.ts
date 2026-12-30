'use client';

import { useCallback, useRef, useState } from 'react';
import { adminErrorMessage } from '@/lib/admin/adminFetch';
import { useAdminToast, type AdminToastOptions } from '@/components/admin/ui/AdminToast';

export interface AdminMutationOptions<R> {
  /** Toast shown on success (string, or built from the result). */
  success?: string | ((result: R) => string);
  /** Options for the success toast, e.g. a "Geri al" action. */
  successToast?: AdminToastOptions | ((result: R) => AdminToastOptions | undefined);
  /** Fallback error text when the error carries no message. */
  errorFallback?: string;
  /** Suppress the error toast (the caller shows the error itself). */
  silentError?: boolean;
}

export interface AdminMutation {
  /**
   * Runs `task` with `key` marked busy. Resolves with the result, or `undefined` when it failed
   * (the error is shown as a toast; a 401 also sends the admin to the login page).
   */
  run: <R>(key: string, task: () => Promise<R>, options?: AdminMutationOptions<R>) => Promise<R | undefined>;
  isBusy: (key: string) => boolean;
  /** True while any mutation runs. */
  busy: boolean;
}

/** Busy tracking per row/button plus success and error toasts for admin actions. */
export function useAdminMutation(): AdminMutation {
  const toast = useAdminToast();
  const [busyKeys, setBusyKeys] = useState<ReadonlySet<string>>(new Set());
  const runningRef = useRef(new Set<string>());

  const run = useCallback(
    async <R,>(key: string, task: () => Promise<R>, options: AdminMutationOptions<R> = {}) => {
      if (runningRef.current.has(key)) return undefined;
      runningRef.current.add(key);
      setBusyKeys(new Set(runningRef.current));
      try {
        const result = await task();
        if (options.success) {
          const message = typeof options.success === 'function' ? options.success(result) : options.success;
          const toastOptions =
            typeof options.successToast === 'function' ? options.successToast(result) : options.successToast;
          toast.success(message, toastOptions);
        }
        return result;
      } catch (error) {
        if (!options.silentError) toast.error(adminErrorMessage(error, options.errorFallback));
        return undefined;
      } finally {
        runningRef.current.delete(key);
        setBusyKeys(new Set(runningRef.current));
      }
    },
    [toast],
  );

  const isBusy = useCallback((key: string) => busyKeys.has(key), [busyKeys]);

  return { run, isBusy, busy: busyKeys.size > 0 };
}
