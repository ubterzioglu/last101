import { NextResponse, type NextRequest } from 'next/server';
import { hasSupabaseAuthCookie, isPrefetchRequest, updateSession } from '@/lib/supabase/middleware';

export async function middleware(request: NextRequest) {
  // Refresh the Supabase session cookies when there is a session to refresh.
  //
  // Anonymous visitors (no `sb-*-auth-token` cookie) and router prefetches
  // skip the auth round trip: there is nothing to refresh, and prefetches
  // would otherwise multiply the getUser() calls per page view.
  //
  // Interactive tool URLs are indexable: anonymous visitors get a
  // server-rendered intro (200) from the tool page itself and logged-in users
  // get the interactive tool at the same address (see lib/tools/access.ts and
  // components/tools/ToolIntroPanel.tsx). The middleware therefore never
  // redirects; personal APIs keep their own authorization checks.
  if (isPrefetchRequest(request) || !hasSupabaseAuthCookie(request)) {
    return NextResponse.next();
  }

  const { response } = await updateSession(request);
  return response;
}

export const config = {
  /**
   * Run on page routes only: Next.js internals, API routes, static assets and
   * the machine-readable files (robots.txt, sitemap.xml, feeds, manifest,
   * llms.txt, JSON) never need a session refresh.
   */
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|api|robots.txt|sitemap.xml|manifest.webmanifest|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|css|js|woff|woff2|ttf|map|txt|xml|json|webmanifest)$).*)',
  ],
};
