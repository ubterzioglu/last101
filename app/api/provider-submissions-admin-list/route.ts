import { NextResponse } from 'next/server';
import { withAdmin } from '@/lib/admin/withAuth';
import { adminErrorResponse, serviceNotConfiguredResponse } from '@/lib/admin/errors';
import { tryCreateServiceClient } from '@/lib/supabase/admin';
import { buildIlikeOrFilter } from '@/lib/news/search';
import type { SupabaseClient } from '@supabase/supabase-js';

const ALLOWED_STATUSES = new Set(['all', 'pending', 'approved', 'rejected']);
const ALLOWED_TYPES = new Set([
  'all',
  'doctor',
  'lawyer',
  'terapist',
  'ebe',
  'nakliyat',
  'sigorta',
  'vergi_danismani',
  'berber',
  'kuafor',
  'surucu_kursu',
  'tamirci_otomobil',
  'tamirci_tesisat',
  'tamirci_boyaci',
]);

function normalizeStatus(value: unknown) {
  const safe = String(value || 'all').trim().toLowerCase();
  return ALLOWED_STATUSES.has(safe) ? safe : 'all';
}

function normalizeType(value: unknown) {
  const safe = String(value || 'all').trim();
  return ALLOWED_TYPES.has(safe) ? safe : 'all';
}

function normalizeLimit(value: unknown) {
  const parsed = Number.parseInt(String(value || ''), 10);
  if (!Number.isFinite(parsed)) return 25;
  return Math.min(Math.max(parsed, 1), 200);
}

function normalizePage(value: unknown) {
  const parsed = Number.parseInt(String(value || ''), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

function normalizeSearch(value: unknown) {
  return String(value || '').trim().slice(0, 120);
}

async function countRows(supabase: SupabaseClient, status: string, type: string) {
  let query = supabase.from('provider_submissions').select('id', { count: 'exact', head: true });
  if (status !== 'all') query = query.eq('status', status);
  if (type !== 'all') query = query.eq('type', type);
  const { count, error } = await query;
  if (error) throw error;
  return Number(count || 0);
}

export const GET = withAdmin(async (request) => {
  const supabase = tryCreateServiceClient();
  if (!supabase) {
    return serviceNotConfiguredResponse();
  }

  const searchParams = request.nextUrl.searchParams;
  const status = normalizeStatus(searchParams.get('status'));
  const type = normalizeType(searchParams.get('type'));
  const limit = normalizeLimit(searchParams.get('limit'));
  const search = normalizeSearch(searchParams.get('q'));
  const page = normalizePage(searchParams.get('page'));
  const offset = (page - 1) * limit;

  try {
    let query = supabase
      .from('provider_submissions')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (status !== 'all') query = query.eq('status', status);
    if (type !== 'all') query = query.eq('type', type);
    if (search) {
      query = query.or(buildIlikeOrFilter(['display_name', 'city', 'note'], search));
    }

    const [{ data, error, count }, total, pending, approved, rejected] = await Promise.all([
      query,
      countRows(supabase, 'all', type),
      countRows(supabase, 'pending', type),
      countRows(supabase, 'approved', type),
      countRows(supabase, 'rejected', type),
    ]);

    if (error) throw error;

    return NextResponse.json({
      ok: true,
      items: Array.isArray(data) ? data : [],
      total: Number(count || 0),
      page,
      limit,
      stats: { total, pending, approved, rejected },
    });
  } catch (error) {
    return adminErrorResponse(error, 'provider-submissions-admin-list');
  }
});

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}
