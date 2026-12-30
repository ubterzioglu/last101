import { NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase/admin';
import { withAdmin } from '@/lib/admin/withAuth';
import { buildIlikeOrFilter } from '@/lib/news/search';

const SEVERITIES = ['low', 'medium', 'high', 'critical'] as const;
const CATEGORIES = ['secret', 'auth', 'rls', 'validation', 'dependency', 'config', 'general'] as const;
const STATUSES = ['open', 'in_progress', 'resolved', 'wontfix'] as const;
const SOURCES = ['manual', 'agent', 'system'] as const;

type Severity = (typeof SEVERITIES)[number];
type Category = (typeof CATEGORIES)[number];
type Status = (typeof STATUSES)[number];
type Source = (typeof SOURCES)[number];

function pick<T extends readonly string[]>(value: unknown, allowed: T, fallback: T[number]): T[number] {
  const v = String(value || '').trim().toLowerCase();
  return (allowed as readonly string[]).includes(v) ? (v as T[number]) : fallback;
}

// GET: notları listele. Opsiyonel filtreler: status, severity, category, search.
export const GET = withAdmin(async (request) => {
  try {
    const supabase = createServiceClient();
    const params = request.nextUrl.searchParams;
    const status = params.get('status');
    const severity = params.get('severity');
    const category = params.get('category');
    const search = (params.get('search') || '').trim().slice(0, 120);
    const limit = Math.min(Math.max(Number.parseInt(params.get('limit') || '', 10) || 50, 1), 200);
    const page = Math.max(Number.parseInt(params.get('page') || '', 10) || 1, 1);
    const offset = (page - 1) * limit;

    let query = supabase
      .from('security_notes')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (status && (STATUSES as readonly string[]).includes(status)) query = query.eq('status', status);
    if (severity && (SEVERITIES as readonly string[]).includes(severity)) query = query.eq('severity', severity);
    if (category && (CATEGORIES as readonly string[]).includes(category)) query = query.eq('category', category);
    if (search) query = query.or(buildIlikeOrFilter(['title', 'description'], search));

    const countBase = () => supabase.from('security_notes').select('id', { count: 'exact', head: true });
    type CountQuery = ReturnType<typeof countBase>;
    const countWhere = (apply: (q: CountQuery) => CountQuery) => apply(countBase());
    const [{ data, error, count }, totalResult, openResult, criticalResult] = await Promise.all([
      query,
      countWhere((q) => q),
      countWhere((q) => q.eq('status', 'open')),
      countWhere((q) => q.eq('severity', 'critical').in('status', ['open', 'in_progress'])),
    ]);
    if (error) {
      console.error('[security-notes] list error:', error.message);
      return NextResponse.json({ error: 'Notlar getirilemedi' }, { status: 500 });
    }

    const stats = {
      total: Number(totalResult.count || 0),
      open: Number(openResult.count || 0),
      critical: Number(criticalResult.count || 0),
    };

    return NextResponse.json({ notes: data || [], total: Number(count || 0), page, limit, stats });
  } catch (error) {
    console.error('[security-notes] GET error:', error);
    return NextResponse.json({ error: 'Sunucu hatası' }, { status: 500 });
  }
});

// POST: yeni not oluştur. Hem admin paneli hem de sistem/agent bu uca yazabilir.
export const POST = withAdmin(async (request) => {
  try {
    const supabase = createServiceClient();
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const title = String(body.title || '').trim();
    const description = String(body.description || '').trim();
    if (!title || !description) {
      return NextResponse.json({ error: 'Başlık ve açıklama zorunludur' }, { status: 400 });
    }

    const severity: Severity = pick(body.severity, SEVERITIES, 'medium');
    const category: Category = pick(body.category, CATEGORIES, 'general');
    const source: Source = pick(body.source, SOURCES, 'manual');
    const relatedPath = body.related_path ? String(body.related_path).trim().slice(0, 500) : null;

    const { data, error } = await supabase
      .from('security_notes')
      .insert([{ title: title.slice(0, 300), description, severity, category, source, related_path: relatedPath }])
      .select('*')
      .maybeSingle();

    if (error) {
      console.error('[security-notes] create error:', error.message);
      return NextResponse.json({ error: 'Not oluşturulamadı' }, { status: 500 });
    }

    return NextResponse.json({ success: true, note: data });
  } catch (error) {
    console.error('[security-notes] POST error:', error);
    return NextResponse.json({ error: 'Sunucu hatası' }, { status: 500 });
  }
});

// PATCH: not güncelle (durum değiştir / çözüm notu ekle).
export const PATCH = withAdmin(async (request) => {
  try {
    const supabase = createServiceClient();
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const id = String(body.id || '').trim();
    if (!id) return NextResponse.json({ error: 'id zorunludur' }, { status: 400 });

    const update: Record<string, unknown> = {};
    if (body.status !== undefined) {
      const status: Status = pick(body.status, STATUSES, 'open');
      update.status = status;
      update.resolved_at = status === 'resolved' ? new Date().toISOString() : null;
    }
    if (body.resolution_note !== undefined) {
      update.resolution_note = String(body.resolution_note || '').trim() || null;
    }
    if (body.severity !== undefined) update.severity = pick(body.severity, SEVERITIES, 'medium');
    if (body.category !== undefined) update.category = pick(body.category, CATEGORIES, 'general');

    if (Object.keys(update).length === 0) {
      return NextResponse.json({ error: 'Güncellenecek alan yok' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('security_notes')
      .update(update)
      .eq('id', id)
      .select('*')
      .maybeSingle();

    if (error) {
      console.error('[security-notes] update error:', error.message);
      return NextResponse.json({ error: 'Not güncellenemedi' }, { status: 500 });
    }

    return NextResponse.json({ success: true, note: data });
  } catch (error) {
    console.error('[security-notes] PATCH error:', error);
    return NextResponse.json({ error: 'Sunucu hatası' }, { status: 500 });
  }
});

// DELETE: not sil (?id=...).
export const DELETE = withAdmin(async (request) => {
  try {
    const supabase = createServiceClient();
    const id = String(request.nextUrl.searchParams.get('id') || '').trim();
    if (!id) return NextResponse.json({ error: 'id zorunludur' }, { status: 400 });

    const { error } = await supabase.from('security_notes').delete().eq('id', id);
    if (error) {
      console.error('[security-notes] delete error:', error.message);
      return NextResponse.json({ error: 'Not silinemedi' }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[security-notes] DELETE error:', error);
    return NextResponse.json({ error: 'Sunucu hatası' }, { status: 500 });
  }
});
