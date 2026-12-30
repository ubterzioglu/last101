'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  adminErrorMessage,
  adminFetch,
  buildLoginRedirect,
  formatRetryAfter,
  setAdminUnauthorizedHandler,
  translateAdminError,
} from '@/lib/admin/adminFetch';
import type { AdminSummary } from '@/lib/admin/summary';
import { useConfirm } from '@/components/admin/ui/AdminConfirm';

/* ------------------------------------------------------------------ session */

export type AdminSessionStatus = 'checking' | 'anonymous' | 'authed';
export type AdminSessionScope = 'admin' | 'corner';

export interface AdminSessionState {
  status: AdminSessionStatus;
  actor: string | null;
  scope: AdminSessionScope | null;
  expiresAt: string | null;
  /** `database` mode asks for a key label (username) as well. */
  mode: 'simple' | 'database';
  /** Set when the session ran out while the panel was open. */
  expired: boolean;
}

export interface AdminSessionApi extends AdminSessionState {
  login: (password: string, username?: string) => Promise<{ ok: true } | { ok: false; error: string }>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

interface SessionPayload {
  authenticated?: boolean;
  actor?: string;
  scope?: AdminSessionScope;
  expiresAt?: string;
  mode?: 'simple' | 'database';
}

const SessionContext = createContext<AdminSessionApi | null>(null);

export function AdminSessionProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [state, setState] = useState<AdminSessionState>({
    status: 'checking',
    actor: null,
    scope: null,
    expiresAt: null,
    mode: 'simple',
    expired: false,
  });

  const applyPayload = useCallback((payload: SessionPayload, expired = false) => {
    setState((current) =>
      payload.authenticated
        ? {
            status: 'authed',
            actor: payload.actor ?? 'admin',
            scope: payload.scope === 'corner' ? 'corner' : 'admin',
            expiresAt: payload.expiresAt ?? null,
            mode: current.mode,
            expired: false,
          }
        : {
            status: 'anonymous',
            actor: null,
            scope: null,
            expiresAt: null,
            mode: payload.mode ?? current.mode,
            expired: expired || current.expired,
          },
    );
  }, []);

  const refresh = useCallback(async () => {
    try {
      const payload = await adminFetch<SessionPayload>('/api/admin/session', { skipAuthRedirect: true });
      applyPayload(payload);
    } catch {
      applyPayload({ authenticated: false });
    }
  }, [applyPayload]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // Any 401 from adminFetch lands here: drop the session, then show the login form on /admin or
  // send the admin there with `next` so they come back after signing in again.
  const pathnameRef = useRef(pathname);
  useEffect(() => {
    pathnameRef.current = pathname;
  }, [pathname]);

  useEffect(() => {
    setAdminUnauthorizedHandler(() => {
      applyPayload({ authenticated: false }, true);
      const current = pathnameRef.current || '/admin';
      if (current !== '/admin') {
        router.replace(buildLoginRedirect(`${current}${window.location.search}`));
      }
    });
    return () => setAdminUnauthorizedHandler(null);
  }, [applyPayload, router]);

  // Expire the session in the UI when its cookie lifetime runs out.
  useEffect(() => {
    if (state.status !== 'authed' || !state.expiresAt) return;
    const remaining = Date.parse(state.expiresAt) - Date.now();
    if (!Number.isFinite(remaining)) return;
    const timer = window.setTimeout(() => void refresh(), Math.max(remaining + 1000, 1000));
    return () => window.clearTimeout(timer);
  }, [refresh, state.expiresAt, state.status]);

  const login = useCallback<AdminSessionApi['login']>(
    async (password, username) => {
      try {
        const response = await fetch('/api/admin/session', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ password, username: username || undefined }),
        });
        const payload = (await response.json().catch(() => ({}))) as SessionPayload & { error?: string };
        if (response.status === 429) {
          return { ok: false, error: formatRetryAfter(Number(response.headers.get('Retry-After')) || undefined) };
        }
        if (!response.ok) {
          return { ok: false, error: translateAdminError(payload.error || 'Giriş başarısız.', response.status) };
        }
        applyPayload(payload);
        await refresh();
        return { ok: true };
      } catch (error) {
        return { ok: false, error: adminErrorMessage(error, 'Giriş başarısız.') };
      }
    },
    [applyPayload, refresh],
  );

  const logout = useCallback(async () => {
    try {
      await adminFetch('/api/admin/session', { method: 'DELETE', skipAuthRedirect: true });
    } catch {
      // The cookie is HttpOnly; even if the request failed, the UI forgets the session.
    }
    setState((current) => ({ ...current, status: 'anonymous', actor: null, scope: null, expiresAt: null, expired: false }));
    router.replace('/admin');
  }, [router]);

  const api = useMemo(() => ({ ...state, login, logout, refresh }), [state, login, logout, refresh]);
  return <SessionContext.Provider value={api}>{children}</SessionContext.Provider>;
}

export function useAdminSession(): AdminSessionApi {
  const api = useContext(SessionContext);
  if (!api) throw new Error('useAdminSession must be used inside AdminSessionProvider');
  return api;
}

/* ------------------------------------------------------------------ summary */

export interface AdminSummaryApi {
  summary: AdminSummary | null;
  error: string;
  loading: boolean;
  /** Re-fetch now, e.g. after an approval changes a count. */
  refresh: () => Promise<void>;
}

const SummaryContext = createContext<AdminSummaryApi>({
  summary: null,
  error: '',
  loading: false,
  refresh: async () => undefined,
});

const SUMMARY_INTERVAL_MS = 60 * 1000;
const FOCUS_MIN_GAP_MS = 15 * 1000;

/** Loads /api/admin/summary for full admin sessions: on mount, every 60 s and on window focus. */
export function AdminSummaryProvider({ children }: { children: ReactNode }) {
  const { status, scope } = useAdminSession();
  const enabled = status === 'authed' && scope === 'admin';
  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const lastFetchRef = useRef(0);
  const inFlightRef = useRef<Promise<void> | null>(null);

  const refresh = useCallback(async () => {
    if (!enabled) return;
    if (inFlightRef.current) return inFlightRef.current;
    const task = (async () => {
      setLoading(true);
      try {
        const payload = await adminFetch<AdminSummary>('/api/admin/summary');
        setSummary(payload);
        setError('');
      } catch (loadError) {
        setError(adminErrorMessage(loadError, 'Özet yüklenemedi.'));
      } finally {
        lastFetchRef.current = Date.now();
        setLoading(false);
        inFlightRef.current = null;
      }
    })();
    inFlightRef.current = task;
    return task;
  }, [enabled]);

  useEffect(() => {
    if (!enabled) {
      setSummary(null);
      return;
    }
    void refresh();
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') void refresh();
    }, SUMMARY_INTERVAL_MS);
    const onFocus = () => {
      if (Date.now() - lastFetchRef.current > FOCUS_MIN_GAP_MS) void refresh();
    };
    window.addEventListener('focus', onFocus);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, [enabled, refresh]);

  const api = useMemo(() => ({ summary, error, loading, refresh }), [summary, error, loading, refresh]);
  return <SummaryContext.Provider value={api}>{children}</SummaryContext.Provider>;
}

export function useAdminSummary(): AdminSummaryApi {
  return useContext(SummaryContext);
}

/* ---------------------------------------------------------- unsaved changes */

export interface UnsavedChangesApi {
  /** Marks a form (by key) as dirty or clean. */
  setDirty: (key: string, dirty: boolean) => void;
  hasUnsavedChanges: () => boolean;
  /** Asks before leaving when something is unsaved; resolves true when it is fine to go. */
  confirmLeave: () => Promise<boolean>;
}

const UnsavedContext = createContext<UnsavedChangesApi>({
  setDirty: () => undefined,
  hasUnsavedChanges: () => false,
  confirmLeave: async () => true,
});

export const UNSAVED_CHANGES_MESSAGE = 'Kaydedilmemiş değişiklikler var. Sayfadan ayrılırsan kaybolacak.';

/** Tracks dirty forms; warns on tab close/reload and on in-app navigation through the guard. */
export function UnsavedChangesProvider({ children }: { children: ReactNode }) {
  const dirtyRef = useRef(new Set<string>());
  const [dirtyCount, setDirtyCount] = useState(0);
  const { confirm } = useConfirm();

  const setDirty = useCallback((key: string, dirty: boolean) => {
    const set = dirtyRef.current;
    const had = set.has(key);
    if (dirty && !had) set.add(key);
    else if (!dirty && had) set.delete(key);
    else return;
    setDirtyCount(set.size);
  }, []);

  useEffect(() => {
    if (dirtyCount === 0) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = UNSAVED_CHANGES_MESSAGE;
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirtyCount]);

  const hasUnsavedChanges = useCallback(() => dirtyRef.current.size > 0, []);

  const confirmLeave = useCallback(async () => {
    if (dirtyRef.current.size === 0) return true;
    const ok = await confirm({
      title: 'Değişiklikler kaydedilmedi',
      message: UNSAVED_CHANGES_MESSAGE,
      confirmLabel: 'Kaydetmeden çık',
      cancelLabel: 'Sayfada kal',
      tone: 'danger',
    });
    if (ok) {
      dirtyRef.current.clear();
      setDirtyCount(0);
    }
    return ok;
  }, [confirm]);

  const api = useMemo(() => ({ setDirty, hasUnsavedChanges, confirmLeave }), [setDirty, hasUnsavedChanges, confirmLeave]);
  return <UnsavedContext.Provider value={api}>{children}</UnsavedContext.Provider>;
}

export function useUnsavedChanges(): UnsavedChangesApi {
  return useContext(UnsavedContext);
}

/** Registers `dirty` for this component under `key` and clears it on unmount. */
export function useUnsavedFlag(key: string, dirty: boolean): void {
  const { setDirty } = useUnsavedChanges();
  useEffect(() => {
    setDirty(key, dirty);
  }, [dirty, key, setDirty]);
  useEffect(() => () => setDirty(key, false), [key, setDirty]);
}
