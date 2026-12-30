import { NextResponse } from 'next/server';
import { withAdmin } from '@/lib/admin/withAuth';
import { adminErrorResponse, serviceNotConfiguredResponse } from '@/lib/admin/errors';
import { tryCreateServiceClient } from '@/lib/supabase/admin';
import { buildIlikeOrFilter } from '@/lib/news/search';

const AGENCY_COLUMNS = 'id, name, url, description, category, status, created_at, updated_at';

function clampInt(value: string | null, fallback: number, min: number, max: number): number {
  const parsed = Number.parseInt(String(value || ''), 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(Math.max(parsed, min), max);
}

/** Agencies with `status`, `search`, `page`, `limit`; totals come from count queries. Service role. */
export const GET = withAdmin(async (request) => {
  const supabase = tryCreateServiceClient();
  if (!supabase) return serviceNotConfiguredResponse();

  const params = request.nextUrl.searchParams;
  const status = params.get('status');
  const search = String(params.get('search') || '').trim().slice(0, 120);
  const limit = clampInt(params.get('limit'), 50, 1, 200);
  const page = clampInt(params.get('page'), 1, 1, 100000);
  const offset = (page - 1) * limit;

  try {
    let query = supabase
      .from('recruitment_agencies')
      .select(AGENCY_COLUMNS, { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);
    if (status === 'active' || status === 'inactive') query = query.eq('status', status);
    if (search) query = query.or(buildIlikeOrFilter(['name', 'description', 'url'], search));

    const countBase = () => supabase.from('recruitment_agencies').select('id', { count: 'exact', head: true });
    const [{ data, error, count }, total, active, inactive] = await Promise.all([
      query,
      countBase(),
      countBase().eq('status', 'active'),
      countBase().eq('status', 'inactive'),
    ]);
    if (error) throw error;
    if (total.error) throw total.error;

    return NextResponse.json({
      agencies: data || [],
      total: Number(count || 0),
      page,
      limit,
      stats: {
        total: Number(total.count || 0),
        active: Number(active.count || 0),
        inactive: Number(inactive.count || 0),
      },
    });
  } catch (error) {
    return adminErrorResponse(error, 'recruitment-agencies-admin-list');
  }
});
