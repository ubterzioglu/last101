import { NextResponse } from 'next/server';
import { withAdmin } from '@/lib/admin/withAuth';
import { adminErrorResponse, serviceNotConfiguredResponse } from '@/lib/admin/errors';
import { tryCreateServiceClient } from '@/lib/supabase/admin';

const ALLOWED_ACTIONS = new Set(['resolve', 'reopen', 'delete']);

/** `{ action: 'resolve' | 'reopen' | 'delete', id }`; reports the affected row, 404 when none. */
export const POST = withAdmin(async (request) => {
  const supabase = tryCreateServiceClient();
  if (!supabase) return serviceNotConfiguredResponse();

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const action = String(body?.action || '');
    const id = Number.parseInt(String(body?.id ?? ''), 10);
    if (!ALLOWED_ACTIONS.has(action) || !Number.isFinite(id)) {
      return NextResponse.json({ error: 'Geçersiz işlem.' }, { status: 400 });
    }

    const query =
      action === 'delete'
        ? supabase.from('broken_link_reports').delete().eq('id', id).select('id')
        : supabase
            .from('broken_link_reports')
            .update({
              status: action === 'resolve' ? 'resolved' : 'open',
              resolved_at: action === 'resolve' ? new Date().toISOString() : null,
              updated_at: new Date().toISOString(),
            })
            .eq('id', id)
            .select('id');

    const { data, error } = await query;
    if (error) throw error;
    if (!data || data.length === 0) return NextResponse.json({ error: 'Bildirim bulunamadı.' }, { status: 404 });
    return NextResponse.json({ success: true, id, status: action === 'resolve' ? 'resolved' : action === 'reopen' ? 'open' : 'deleted' });
  } catch (error) {
    return adminErrorResponse(error, 'broken-link-reports-admin-action');
  }
});
