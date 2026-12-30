import { NextResponse } from 'next/server';
import { withAdmin } from '@/lib/admin/withAuth';
import { AdminInputError, adminErrorResponse, serviceNotConfiguredResponse } from '@/lib/admin/errors';
import { tryCreateServiceClient } from '@/lib/supabase/admin';

const AGENCY_COLUMNS = 'id, name, url, description, category, status, created_at, updated_at';

function normalizeOptionalString(value: unknown, maxLength: number): string | null {
  if (typeof value !== 'string' || !value.trim()) return null;
  return value.trim().slice(0, maxLength);
}

function normalizeRequiredString(value: unknown, label: string, maxLength: number): string {
  if (typeof value !== 'string' || !value.trim()) throw new AdminInputError(`${label} zorunludur.`);
  return value.trim().slice(0, maxLength);
}

function normalizeUrl(value: unknown): string {
  const raw = normalizeRequiredString(value, 'Web adresi', 500);
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new Error('protocol');
    return parsed.toString();
  } catch {
    throw new AdminInputError('Web adresi http:// veya https:// ile başlayan geçerli bir adres olmalı.');
  }
}

function normalizeStatus(value: unknown): 'active' | 'inactive' {
  return value === 'active' ? 'active' : 'inactive';
}

function readPayload(body: Record<string, unknown>) {
  return {
    name: normalizeRequiredString(body.name, 'Ajans adı', 200),
    url: normalizeUrl(body.url),
    description: normalizeRequiredString(body.description, 'Açıklama', 2000),
    category: normalizeOptionalString(body.category, 120),
    status: normalizeStatus(body.status),
  };
}

/**
 * Create / update / delete with the service role (the cookie client had no write policy, so
 * updates and deletes silently affected 0 rows). Each action reports the real affected row.
 */
export const POST = withAdmin(async (request) => {
  const supabase = tryCreateServiceClient();
  if (!supabase) return serviceNotConfiguredResponse();

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const action = body?.action;

    if (action === 'create') {
      const { data, error } = await supabase
        .from('recruitment_agencies')
        .insert([readPayload(body)])
        .select(AGENCY_COLUMNS)
        .single();
      if (error) throw error;
      return NextResponse.json({ agency: data }, { status: 201 });
    }

    const id = normalizeRequiredString(body?.id, 'Kayıt kimliği', 64);

    if (action === 'update') {
      const { data, error } = await supabase
        .from('recruitment_agencies')
        .update({ ...readPayload(body), updated_at: new Date().toISOString() })
        .eq('id', id)
        .select(AGENCY_COLUMNS)
        .maybeSingle();
      if (error) throw error;
      if (!data) return NextResponse.json({ error: 'Ajans bulunamadı.' }, { status: 404 });
      return NextResponse.json({ agency: data });
    }

    if (action === 'delete') {
      const { data, error } = await supabase.from('recruitment_agencies').delete().eq('id', id).select('id');
      if (error) throw error;
      if (!data || data.length === 0) return NextResponse.json({ error: 'Ajans bulunamadı.' }, { status: 404 });
      return NextResponse.json({ success: true, deleted: data.length });
    }

    return NextResponse.json({ error: 'Geçersiz işlem.' }, { status: 400 });
  } catch (error) {
    return adminErrorResponse(error, 'recruitment-agencies-admin-action');
  }
});
