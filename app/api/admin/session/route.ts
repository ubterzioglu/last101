import { NextResponse, type NextRequest } from 'next/server';
import {
  ADMIN_AUTH_MESSAGES,
  getAdminAuthMode,
  readAdminSession,
  verifyAdminLogin,
} from '@/lib/admin/adminAuth';
import { recordAdminAudit } from '@/lib/admin/audit';
import { isSameOriginRequest } from '@/lib/admin/sameOrigin';
import { ADMIN_SESSION_COOKIE, sessionCookieOptions } from '@/lib/admin/session';
import { authFailureResponse } from '@/lib/admin/withAuth';

export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'no-store' };

/** Session status for the admin shell. Never 401: the client decides what to render. */
export async function GET(request: NextRequest) {
  const session = readAdminSession(request);
  if (!session) {
    return NextResponse.json({ authenticated: false, mode: getAdminAuthMode() }, { headers: NO_STORE });
  }
  return NextResponse.json(
    {
      authenticated: true,
      actor: session.sub,
      scope: session.scope === 'corner' ? 'corner' : 'admin',
      expiresAt: new Date(session.exp * 1000).toISOString(),
    },
    { headers: NO_STORE },
  );
}

/** Login: `{ password, username? }` -> sets the HttpOnly `a101_admin` cookie. */
export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: ADMIN_AUTH_MESSAGES.crossOrigin }, { status: 403 });
  }

  const body = (await request.json().catch(() => null)) as { password?: unknown; username?: unknown } | null;
  const result = await verifyAdminLogin(request, {
    password: typeof body?.password === 'string' ? body.password : '',
    username: typeof body?.username === 'string' ? body.username : '',
  });

  if (!result.ok || !result.token) return authFailureResponse(result);

  await recordAdminAudit(request, result.actor || 'admin', { action: 'login', entityType: 'admin_session' });

  const response = NextResponse.json(
    { authenticated: true, actor: result.actor, scope: result.scope },
    { headers: NO_STORE },
  );
  response.cookies.set(ADMIN_SESSION_COOKIE, result.token, sessionCookieOptions());
  return response;
}

/** Logout: clears the cookie. Works without a valid session. */
export async function DELETE(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: ADMIN_AUTH_MESSAGES.crossOrigin }, { status: 403 });
  }
  const session = readAdminSession(request);
  if (session) await recordAdminAudit(request, session.sub, { action: 'logout', entityType: 'admin_session' });

  const response = NextResponse.json({ authenticated: false }, { headers: NO_STORE });
  response.cookies.set(ADMIN_SESSION_COOKIE, '', sessionCookieOptions(0));
  return response;
}
