import { NextResponse } from 'next/server';
import { withAdmin } from '@/lib/admin/withAuth';
import { adminErrorResponse } from '@/lib/admin/errors';
import { listRecentAdminAudit } from '@/lib/admin/audit';

export const dynamic = 'force-dynamic';

/** Latest admin_audit_log rows for the dashboard ("Son işlemler"). `limit` 1-100, default 15. */
export const GET = withAdmin(async (request) => {
  const limit = Number.parseInt(request.nextUrl.searchParams.get('limit') || '15', 10);
  try {
    const items = await listRecentAdminAudit(Number.isFinite(limit) ? limit : 15);
    return NextResponse.json({ items }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return adminErrorResponse(error, 'admin-audit');
  }
});
