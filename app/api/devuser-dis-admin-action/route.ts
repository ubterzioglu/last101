import { NextResponse } from 'next/server';
import { tryCreateServiceClient } from '@/lib/supabase/admin';
import { withAdmin } from '@/lib/admin/withAuth';
import { adminErrorResponse, serviceNotConfiguredResponse } from '@/lib/admin/errors';
import type { SupabaseClient } from '@supabase/supabase-js';

const MARKER = '[DEVUSER_DIS_V1]';

function normalizeAction(value: unknown): string | null {
  const safe = String(value || '').trim().toLowerCase();
  if (safe === 'approve' || safe === 'pending' || safe === 'delete') return safe;
  return null;
}

async function updateStatusWithFallback(supabase: SupabaseClient, id: string, statuses: string[]) {
  let lastError: unknown = null;

  for (const status of statuses) {
    const { data, error } = await supabase
      .from('feedback_submissions')
      .update({ status })
      .eq('id', id)
      .select('id, status')
      .single();

    if (!error) {
      return { data, error: null };
    }
    lastError = error;
  }

  return { data: null, error: lastError || new Error('Status update failed') };
}

export const POST = withAdmin(async (request) => {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Geçersiz istek gövdesi.' }, { status: 400 });
  }
  if (body === null) return NextResponse.json({ error: 'Geçersiz istek gövdesi.' }, { status: 400 });

  const id = String(body.id || '').trim();
  const action = normalizeAction(body.action);

  if (!id) return NextResponse.json({ error: 'Kayıt kimliği eksik.' }, { status: 400 });
  if (!action) return NextResponse.json({ error: 'Geçersiz işlem.' }, { status: 400 });

  const supabase = tryCreateServiceClient();
  if (!supabase) {
    return serviceNotConfiguredResponse();
  }

  try {
    const { data: targetRow, error: targetError } = await supabase
      .from('feedback_submissions')
      .select('id, message, status')
      .eq('id', id)
      .maybeSingle();

    if (targetError) throw targetError;
    if (!targetRow) {
      return NextResponse.json({ error: 'Kayıt bulunamadı.' }, { status: 404 });
    }
    if (!String(targetRow.message || '').startsWith(`${MARKER}\n`)) {
      return NextResponse.json({ error: 'Bu kayıt tartışma akışına ait değil.' }, { status: 400 });
    }

    if (action === 'delete') {
      const { error } = await supabase
        .from('feedback_submissions')
        .delete()
        .eq('id', id);

      if (error) throw error;

      return NextResponse.json({ ok: true, action: 'delete', id });
    }

    if (action === 'pending') {
      const { data, error } = await updateStatusWithFallback(supabase, id, ['pending']);
      if (error) throw error;
      return NextResponse.json({ ok: true, action: 'pending', id, status: (data as Record<string, unknown>)?.status || 'pending' });
    }

    const { data, error } = await updateStatusWithFallback(supabase, id, ['read', 'reviewed', 'resolved', 'approved']);
    if (error) throw error;
    return NextResponse.json({ ok: true, action: 'approve', id, status: (data as Record<string, unknown>)?.status || 'read' });
  } catch (error) {
    return adminErrorResponse(error, 'devuser-dis-admin-action');
  }
});

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}
