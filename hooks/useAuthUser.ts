'use client';

import { useEffect, useState } from 'react';
import type { SupabaseClient, User } from '@supabase/supabase-js';

export type AuthStatus = 'loading' | 'authed' | 'anon';

/**
 * True when the browser holds a Supabase auth cookie (`sb-<ref>-auth-token`,
 * possibly chunked as `.0`, `.1`). @supabase/ssr keeps the session in
 * readable cookies, so no cookie means no session.
 */
export function hasSupabaseAuthCookie(cookieString?: string): boolean {
  const source = cookieString ?? (typeof document === 'undefined' ? '' : document.cookie);
  return source.split(';').some((part) => {
    const name = part.trim().split('=')[0] ?? '';
    return name.startsWith('sb-') && name.includes('-auth-token');
  });
}

async function loadBrowserClient(): Promise<SupabaseClient> {
  const { createClient } = await import('@/lib/supabase/client');
  return createClient();
}

/**
 * Tracks the current Supabase auth user in client components.
 *
 * Anonymous visitors (no auth cookie) never download supabase-js: the status
 * turns `anon` right after hydration. With a cookie the client is imported on
 * demand, the session is read locally and auth changes are followed.
 * `recheckKey` (e.g. the pathname) re-runs the cookie check, so a login that
 * ends in a client navigation is picked up without a reload.
 */
export function useAuthUser(recheckKey?: string | null): {
  user: User | null;
  status: AuthStatus;
  signOut: () => Promise<void>;
} {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<AuthStatus>('loading');

  useEffect(() => {
    if (!hasSupabaseAuthCookie()) {
      setUser(null);
      setStatus('anon');
      return;
    }

    let active = true;
    let unsubscribe: (() => void) | undefined;

    loadBrowserClient()
      .then(async (supabase) => {
        if (!active) return;
        const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
          if (!active) return;
          setUser(session?.user ?? null);
          setStatus(session?.user ? 'authed' : 'anon');
        });
        unsubscribe = () => sub.subscription.unsubscribe();

        const { data } = await supabase.auth.getSession();
        if (!active) return;
        setUser(data.session?.user ?? null);
        setStatus(data.session?.user ? 'authed' : 'anon');
      })
      .catch(() => {
        if (active) setStatus('anon');
      });

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [recheckKey]);

  const signOut = async () => {
    const supabase = await loadBrowserClient();
    await supabase.auth.signOut();
    setUser(null);
    setStatus('anon');
  };

  return { user, status, signOut };
}
