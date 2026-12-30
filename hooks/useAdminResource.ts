'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { isAbortError } from '@/lib/admin/adminFetch';
import { buildAdminListUrl, fetchAdminList, getErrorMessage, type AdminQuery } from '@/lib/admin/adminResource';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';

const DEFAULT_SEARCH_KEYS = ['q', 'search'] as const;

export interface UseAdminResourceOptions<T> {
  /** Admin list endpoint, e.g. `/api/broken-link-reports-admin-list`. */
  url: string;
  /** Filter values sent as query params (see `buildAdminListUrl`). Any change reloads the list. */
  query?: AdminQuery;
  /** Loads automatically while true (default). */
  enabled?: boolean;
  initialData: T;
  /** Maps the JSON payload to `data`. May be an inline function. */
  select: (payload: unknown) => T;
  /** When set, load failures are logged as `console.error(errorLogLabel, error)`. */
  errorLogLabel?: string;
  /** Query keys typed into a search box; their changes wait `debounceMs` (default `q`, `search`). */
  searchKeys?: readonly string[];
  debounceMs?: number;
}

export interface AdminResource<T> {
  data: T;
  /** For local updates after an action, e.g. dropping a deleted row without a reload. */
  setData: Dispatch<SetStateAction<T>>;
  /** True while a request is in flight. */
  loading: boolean;
  /** True once the first request has finished (success or failure): show empty states only then. */
  loaded: boolean;
  /** Message of the last failed load; cleared when a load starts. */
  error: string;
  reload: () => Promise<void>;
}

function splitQuery(query: AdminQuery | undefined, searchKeys: readonly string[]) {
  const immediate: Record<string, string | number | null | undefined> = {};
  const search: Record<string, string | number | null | undefined> = {};
  for (const [key, value] of Object.entries(query ?? {})) {
    if (searchKeys.includes(key)) search[key] = value;
    else immediate[key] = value;
  }
  return { immediate: JSON.stringify(immediate), search: JSON.stringify(search) };
}

/**
 * List state of an admin page: loads `url` + `query` with the session cookie, tracks loading and
 * error, and reloads when the query changes. Search keys are debounced, and a newer request
 * aborts the one still running, so results never arrive out of order.
 */
export function useAdminResource<T>({
  url,
  query,
  enabled = true,
  initialData,
  select,
  errorLogLabel,
  searchKeys = DEFAULT_SEARCH_KEYS,
  debounceMs = 300,
}: UseAdminResourceOptions<T>): AdminResource<T> {
  const [data, setData] = useState<T>(initialData);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState('');

  // Read through a ref so an inline `select` does not re-create `reload` (and reload) every render.
  const selectRef = useRef(select);
  useEffect(() => {
    selectRef.current = select;
  });

  const parts = splitQuery(query, searchKeys);
  const debouncedSearch = useDebouncedValue(parts.search, debounceMs);
  const requestUrl = useMemo(
    () => buildAdminListUrl(url, { ...JSON.parse(parts.immediate), ...JSON.parse(debouncedSearch) }),
    [url, parts.immediate, debouncedSearch],
  );

  const controllerRef = useRef<AbortController | null>(null);

  const reload = useCallback(async () => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setLoading(true);
    setError('');

    try {
      const payload = await fetchAdminList(requestUrl, controller.signal);
      if (controller.signal.aborted) return;
      setData(selectRef.current(payload));
    } catch (loadError) {
      if (isAbortError(loadError) || controller.signal.aborted) return;
      if (errorLogLabel) console.error(errorLogLabel, loadError);
      setError(getErrorMessage(loadError));
    } finally {
      if (controllerRef.current === controller) {
        setLoading(false);
        setLoaded(true);
      }
    }
  }, [requestUrl, errorLogLabel]);

  useEffect(() => {
    if (enabled) void reload();
  }, [enabled, reload]);

  useEffect(() => () => controllerRef.current?.abort(), []);

  return { data, setData, loading, loaded, error, reload };
}
