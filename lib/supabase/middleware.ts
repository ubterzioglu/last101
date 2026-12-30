import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

/**
 * True when the request carries a Supabase auth cookie (`sb-<ref>-auth-token`,
 * possibly chunked as `.0`, `.1`). Without one there is no session to refresh.
 */
export function hasSupabaseAuthCookie(request: Pick<NextRequest, 'cookies'>): boolean {
  return request.cookies.getAll().some(({ name }) => name.startsWith('sb-') && name.includes('-auth-token'));
}

/** Router prefetches (Next.js link prefetch, browser speculative loads). */
export function isPrefetchRequest(request: Pick<NextRequest, 'headers'>): boolean {
  const { headers } = request;
  return (
    headers.get('next-router-prefetch') === '1' ||
    headers.get('purpose') === 'prefetch' ||
    // Not `prefetch;prerender`: a prerendered page is shown to the user as is.
    headers.get('sec-purpose') === 'prefetch' ||
    headers.has('x-middleware-prefetch')
  );
}

/**
 * Refreshes the Supabase auth session on every matched request and returns
 * both the (possibly mutated) response and the current user.
 *
 * Follows the official @supabase/ssr Next.js middleware pattern: a single
 * `supabaseResponse` object is threaded through `setAll` so refreshed auth
 * cookies are written back to the browser. Do not create a new response after
 * calling this without copying those cookies, or sessions will silently drop.
 */
export async function updateSession(request: NextRequest): Promise<{
  response: NextResponse;
  user: Awaited<ReturnType<ReturnType<typeof createServerClient>['auth']['getUser']>>['data']['user'];
}> {
  let supabaseResponse = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // If Supabase is not configured, skip auth handling gracefully.
  if (!url || !key) {
    return { response: supabaseResponse, user: null };
  }

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  // IMPORTANT: getUser() must run to refresh the session token.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return { response: supabaseResponse, user };
}
