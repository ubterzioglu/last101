import { NextResponse } from 'next/server';
import { withAdmin } from '@/lib/admin/withAuth';
import { adminErrorResponse } from '@/lib/admin/errors';
import { listRecentAdminAudit } from '@/lib/admin/audit';

export const dynamic = 'force-dynamic';

/** PostgREST / Postgres codes for a table that does not exist (migration not applied yet). */
function isMissingTable(error: unknown): boolean {
  const code = (error as { code?: string } | null)?.code;
  const message = String((error as { message?: string } | null)?.message || '');
  return code === 'PGRST205' || code === '42P01' || /admin_audit_log/.test(message);
}

/**
 * Latest admin_audit_log rows for the dashboard ("Son işlemler"). `limit` 1-100, default 15.
 * Before the audit migration runs the list is empty with `unavailable: true` instead of a 500.
 */
export const GET = withAdmin(async (request) => {
  const limit = Number.parseInt(request.nextUrl.searchParams.get('limit') || '15', 10);
  try {
    const items = await listRecentAdminAudit(Number.isFinite(limit) ? limit : 15);
    return NextResponse.json({ items }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    if (isMissingTable(error)) {
      return NextResponse.json({ items: [], unavailable: true }, { headers: { 'Cache-Control': 'no-store' } });
    }
    return adminErrorResponse(error, 'admin-audit');
  }
});
