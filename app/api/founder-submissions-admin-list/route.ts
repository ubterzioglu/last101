import { NextResponse } from 'next/server';
import { withAdmin } from '@/lib/admin/withAuth';
import { adminErrorResponse, serviceNotConfiguredResponse } from '@/lib/admin/errors';
import { normalizeFounderStatus } from '@/lib/founder';
import { founderVoteToken } from '@/lib/security/founder-token';
import { tryCreateServiceClient } from '@/lib/supabase/admin';

function parseLimit(value: unknown, fallback = 300): number {
  const parsed = Number.parseInt(String(value || ''), 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(Math.max(parsed, 1), 1000);
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}

export const GET = withAdmin(async (request) => {
  const supabase = tryCreateServiceClient();
  if (!supabase) {
    return serviceNotConfiguredResponse();
  }

  const limit = parseLimit(request.nextUrl.searchParams.get('limit'));
  const statusFilter = String(request.nextUrl.searchParams.get('status') || 'all').trim().toLowerCase();
  const search = String(request.nextUrl.searchParams.get('q') || '').trim().toLowerCase();

  try {
    const { data, error } = await supabase
      .from('founder_submissions')
      .select('id, full_name, linkedin_url, whatsapp, phone, project_name, project_url, short_description, status, admin_comment, created_at, updated_at')
      .order('created_at', { ascending: false })
      .limit(2000);

    if (error) throw error;

    let items = Array.isArray(data) ? data : [];
    if (statusFilter !== 'all') {
      items = items.filter((item) => normalizeFounderStatus(item.status) === statusFilter);
    }
    if (search) {
      items = items.filter((item) =>
        [
          item.full_name,
          item.whatsapp,
          item.phone,
          item.project_name,
          item.project_url,
          item.short_description,
          item.linkedin_url,
        ]
          .map((value) => String(value || '').toLowerCase())
          .some((value) => value.includes(search))
      );
    }

    const allItems = Array.isArray(data) ? data : [];
    const stats = {
      total: allItems.length,
      pending: allItems.filter((item) => normalizeFounderStatus(item.status) === 'pending').length,
      approved: allItems.filter((item) => normalizeFounderStatus(item.status) === 'approved').length,
      rejected: allItems.filter((item) => normalizeFounderStatus(item.status) === 'rejected').length,
    };

    // Approved founders get their per-founder survey link token (lib/security/founder-token.ts).
    const withTokens = items.slice(0, limit).map((item) => ({
      ...item,
      vote_token: normalizeFounderStatus(item.status) === 'approved' ? founderVoteToken(String(item.id)) : null,
    }));

    return NextResponse.json({ ok: true, items: withTokens, total: items.length, stats });
  } catch (error) {
    return adminErrorResponse(error, 'founder-submissions-admin-list');
  }
});
