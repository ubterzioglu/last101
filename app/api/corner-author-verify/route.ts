import { NextResponse, type NextRequest } from 'next/server';
import { AUTHOR_AUTH_MESSAGES, isCornerAuthorAuthorized, verifyCornerAuthorLogin } from '@/lib/admin/cornerAuthorAuth';
import { isSameOriginRequest } from '@/lib/admin/sameOrigin';
import { AUTHOR_SESSION_COOKIE, sessionCookieOptions } from '@/lib/admin/session';
import { authFailureResponse } from '@/lib/admin/withAuth';

export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'no-store' };

/** Session status for `/authors/<slug>`: `{ authenticated, author? }`, never 401. */
export async function GET(request: NextRequest) {
  const slug = request.nextUrl.searchParams.get('slug');
  const auth = await isCornerAuthorAuthorized(request, slug);
  if (!auth.ok) return NextResponse.json({ authenticated: false }, { headers: NO_STORE });
  return NextResponse.json({ authenticated: true, author: auth.author }, { headers: NO_STORE });
}

/** Login: `{ slug, password }` -> sets the HttpOnly `a101_author` cookie bound to the author id. */
export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: AUTHOR_AUTH_MESSAGES.crossOrigin }, { status: 403 });
  }
  const body = (await request.json().catch(() => null)) as { slug?: unknown; password?: unknown } | null;
  const result = await verifyCornerAuthorLogin(request, body?.slug, body?.password);
  if (!result.ok || !result.token) return authFailureResponse(result);

  const response = NextResponse.json({ authenticated: true, author: result.author }, { headers: NO_STORE });
  response.cookies.set(AUTHOR_SESSION_COOKIE, result.token, sessionCookieOptions());
  return response;
}

/** Logout. */
export async function DELETE(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: AUTHOR_AUTH_MESSAGES.crossOrigin }, { status: 403 });
  }
  const response = NextResponse.json({ authenticated: false }, { headers: NO_STORE });
  response.cookies.set(AUTHOR_SESSION_COOKIE, '', sessionCookieOptions(0));
  return response;
}
