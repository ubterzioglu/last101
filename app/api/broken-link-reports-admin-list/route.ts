import { NextResponse } from 'next/server';
import { withAdmin } from '@/lib/admin/withAuth';
import { adminErrorResponse, serviceNotConfiguredResponse } from '@/lib/admin/errors';
import { tryCreateServiceClient } from '@/lib/supabase/admin';
import { buildIlikeOrFilter } from '@/lib/news/search';

function clampInt(value: string | null, fallback: number, min: number, max: number): number {
  const parsed = Number.parseInt(String(value || ''), 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(Math.max(parsed, min), max);
}

function isMissingStatusColumn(error: unknown): boolean {
  const message = String((error as { message?: unknown } | null)?.message || '').toLowerCase();
  return message.includes('status') && (message.includes('column') || message.includes('does not exist'));
}

/**
 * Broken link reports: `status` (open|resolved|all, default open), `search`, `page`, `limit`.
 * Before migration 20261230100200 the table has no status column; then every row counts as open.
 */
export const GET = withAdmin(async (request) => {
  const supabase = tryCreateServiceClient();
  if (!supabase) return serviceNotConfiguredResponse();

  const params = request.nextUrl.searchParams;
  const search = String(params.get('search') || '').trim().slice(0, 120);
  const statusParam = String(params.get('status') || 'open');
  const status = statusParam === 'resolved' || statusParam === 'all' ? statusParam : 'open';
  const limit = clampInt(params.get('limit'), 50, 1, 200);
  const page = clampInt(params.get('page'), 1, 1, 100000);
  const offset = (page - 1) * limit;

  const buildList = (withStatus: boolean) => {
    const columns: string = withStatus
      ? 'id, agency_id, agency_name, report_text, status, resolved_at, created_at'
      : 'id, agency_id, agency_name, report_text, created_at';
    let query = supabase
      .from('broken_link_reports')
      .select(columns, { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);
    if (withStatus && status !== 'all') query = query.eq('status', status);
    if (search) query = query.or(buildIlikeOrFilter(['agency_name', 'report_text'], search));
    return query;
  };
  const countBase = () => supabase.from('broken_link_reports').select('id', { count: 'exact', head: true });

  try {
    let statusSupported = true;
    let list = await buildList(true);
    if (list.error && isMissingStatusColumn(list.error)) {
      statusSupported = false;
      list = await buildList(false);
    }
    if (list.error) throw list.error;

    const [openCount, resolvedCount] = statusSupported
      ? await Promise.all([countBase().eq('status', 'open'), countBase().eq('status', 'resolved')])
      : await Promise.all([countBase(), Promise.resolve({ count: 0 })]);

    const reports = (list.data || []).map((row) => ({
      status: 'open',
      resolved_at: null,
      ...(row as unknown as Record<string, unknown>),
    }));

    return NextResponse.json({
      reports,
      total: Number(list.count || 0),
      page,
      limit,
      statusSupported,
      stats: { open: Number(openCount.count || 0), resolved: Number(resolvedCount.count || 0) },
    });
  } catch (error) {
    return adminErrorResponse(error, 'broken-link-reports-admin-list');
  }
});
