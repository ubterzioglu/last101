import { NextResponse, type NextRequest } from 'next/server';
import { isAdminAuthorized, isCornerAdminAuthorized, type AdminAuthResult } from '@/lib/admin/adminAuth';
import {
  auditActionFor,
  auditEntityForPath,
  recordAdminAudit,
  type AdminAuditEntry,
} from '@/lib/admin/audit';

/** Shared result shape of every auth check (admin, corner admin, corner author). */
export interface AuthCheckResult {
  ok: boolean;
  reason: string;
  status: number;
  retryAfterSeconds?: number;
}

/** Standard failure response: `{ error: reason }` + status, plus Retry-After when rate limited. */
export function authFailureResponse(result: AuthCheckResult): NextResponse {
  const headers: Record<string, string> = {};
  if (result.retryAfterSeconds && result.retryAfterSeconds > 0) {
    headers['Retry-After'] = String(result.retryAfterSeconds);
  }
  return NextResponse.json({ error: result.reason }, { status: result.status, headers });
}

type RouteHandler<Context, Auth> = (request: NextRequest, context: Context, auth: Auth) => Promise<Response> | Response;

/**
 * Wraps a route handler with an auth check: on failure the standard error response is returned
 * without running the handler; on success the verified auth result is the third argument.
 */
export function withAuth<Auth extends AuthCheckResult, Context = unknown>(
  check: (request: NextRequest) => Promise<Auth>,
  handler: RouteHandler<Context, Auth>,
): (request: NextRequest, context: Context) => Promise<Response> {
  return async (request, context) => {
    const auth = await check(request);
    if (!auth.ok) return authFailureResponse(auth);
    return handler(request, context, auth);
  };
}

export interface AdminRouteAuth extends AdminAuthResult {
  /**
   * Writes an explicit audit row. When a mutating handler does not call it, `withAdmin` writes a
   * generic row (action from `body.action` / path / method) after a 2xx response.
   */
  audit: (entry: AdminAuditEntry) => Promise<void>;
}

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

async function readJsonPreview(request: NextRequest): Promise<Record<string, unknown> | null> {
  const contentType = request.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) return null;
  try {
    const parsed = await request.clone().json();
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

async function readRouteId(context: unknown): Promise<string | null> {
  const params = (context as { params?: unknown } | null | undefined)?.params;
  if (!params) return null;
  try {
    const resolved = (await params) as Record<string, unknown> | undefined;
    const id = resolved?.id;
    return typeof id === 'string' ? id : null;
  } catch {
    return null;
  }
}

function withAudit<Context>(
  check: (request: NextRequest) => Promise<AdminAuthResult>,
  handler: RouteHandler<Context, AdminRouteAuth>,
): (request: NextRequest, context: Context) => Promise<Response> {
  return async (request, context) => {
    const result = await check(request);
    if (!result.ok) return authFailureResponse(result);

    const actor = result.actor || 'admin';
    const mutating = !SAFE_METHODS.has(request.method.toUpperCase());
    let audited = false;
    const auth: AdminRouteAuth = {
      ...result,
      audit: async (entry) => {
        audited = true;
        await recordAdminAudit(request, actor, entry);
      },
    };

    const bodyPreview = mutating ? await readJsonPreview(request) : null;
    const response = await handler(request, context, auth);

    if (mutating && !audited && response.ok) {
      const pathname = request.nextUrl.pathname;
      const bodyId = bodyPreview?.id;
      await recordAdminAudit(request, actor, {
        action: auditActionFor(request.method, pathname, bodyPreview),
        entityType: auditEntityForPath(pathname),
        entityId: typeof bodyId === 'string' || typeof bodyId === 'number' ? bodyId : await readRouteId(context),
        details: bodyPreview ? { ...bodyPreview, method: request.method } : { method: request.method },
      });
    }
    return response;
  };
}

/**
 * Admin panel APIs: `export const GET = withAdmin(async (request, context, auth) => ...)`.
 * Requires the `a101_admin` session (full admin scope); mutations must be same-origin and are
 * written to the audit log.
 */
export function withAdmin<Context = unknown>(handler: RouteHandler<Context, AdminRouteAuth>) {
  return withAudit<Context>((request) => isAdminAuthorized(request), handler);
}

/** Corner (blog) admin APIs: a full admin session or the legacy corner-scoped session. */
export function withCornerAdmin<Context = unknown>(handler: RouteHandler<Context, AdminRouteAuth>) {
  return withAudit<Context>(isCornerAdminAuthorized, handler);
}
