import { NextResponse } from 'next/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import { withAdmin } from '@/lib/admin/withAuth';
import { adminErrorResponse, serviceNotConfiguredResponse } from '@/lib/admin/errors';
import { buildIlikeOrFilter } from '@/lib/news/search';
import { tryCreateServiceClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

interface AuthUserRow {
  id: string;
  email: string | null;
  created_at: string | null;
  last_sign_in_at: string | null;
  email_confirmed_at: string | null;
  provider: string | null;
  has_devuser_profile: boolean;
}

const DEVUSER_COLUMNS = 'id, user_id, login_email, ad_soyad, sehir, rol, approval_status, created_at';
const DEVUSER_STATUSES = new Set(['pending', 'approved', 'rejected']);
const AUTH_FILTERS = new Set(['confirmed', 'unconfirmed', 'without_profile']);
const AUTH_USER_CACHE_MS = 60 * 1000;
const MAX_AUTH_USERS = 10000;
const CSV_MAX_ROWS = 10000;

let authUserCache: { at: number; users: Record<string, unknown>[] } | null = null;

function clampInt(value: string | null, fallback: number, min: number, max: number): number {
  const parsed = Number.parseInt(String(value || ''), 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(Math.max(parsed, min), max);
}

function deriveProvider(user: Record<string, unknown>): string | null {
  const identities = user?.identities;
  if (Array.isArray(identities) && identities.length > 0) {
    const providers = identities
      .map((identity) => (identity as Record<string, unknown>)?.provider)
      .filter((p): p is string => typeof p === 'string');
    if (providers.length > 0) return [...new Set(providers)].join(', ');
  }
  const provider = (user?.app_metadata as Record<string, unknown> | undefined)?.provider;
  return typeof provider === 'string' ? provider : null;
}

/** Every auth user (up to 10k), cached for a minute; GoTrue's admin API has no search. */
async function fetchAllAuthUsers(supabase: SupabaseClient, fresh: boolean): Promise<Record<string, unknown>[]> {
  if (!fresh && authUserCache && Date.now() - authUserCache.at < AUTH_USER_CACHE_MS) return authUserCache.users;

  const collected: Record<string, unknown>[] = [];
  const perPage = 1000;
  for (let page = 1; collected.length < MAX_AUTH_USERS; page += 1) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage });
    if (error) throw error;
    const users = (data?.users ?? []) as unknown as Record<string, unknown>[];
    collected.push(...users);
    if (users.length < perPage) break;
  }
  authUserCache = { at: Date.now(), users: collected };
  return collected;
}

async function fetchDevuserUserIds(supabase: SupabaseClient): Promise<Set<string>> {
  const ids = new Set<string>();
  const pageSize = 1000;
  for (let from = 0; from < 20000; from += pageSize) {
    const { data, error } = await supabase
      .from('devuser')
      .select('user_id')
      .not('user_id', 'is', null)
      .range(from, from + pageSize - 1);
    if (error) throw error;
    for (const row of data || []) if (row.user_id) ids.add(String(row.user_id));
    if (!data || data.length < pageSize) break;
  }
  return ids;
}

function toAuthRow(user: Record<string, unknown>, profileIds: Set<string>): AuthUserRow {
  const id = String(user.id ?? '');
  return {
    id,
    email: typeof user.email === 'string' ? user.email : null,
    created_at: typeof user.created_at === 'string' ? user.created_at : null,
    last_sign_in_at: typeof user.last_sign_in_at === 'string' ? user.last_sign_in_at : null,
    email_confirmed_at: typeof user.email_confirmed_at === 'string' ? user.email_confirmed_at : null,
    provider: deriveProvider(user),
    has_devuser_profile: profileIds.has(id),
  };
}

function csvCell(value: unknown): string {
  const text = value === null || value === undefined ? '' : String(value);
  // Neutralise spreadsheet formulas and quote every cell.
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}

function csvResponse(filename: string, header: string[], rows: unknown[][]): NextResponse {
  const lines = [header, ...rows].map((row) => row.map(csvCell).join(';'));
  return new NextResponse(`\uFEFF${lines.join('\r\n')}\r\n`, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
    },
  });
}

/**
 * Members list with server-side search, filter, paging and CSV export.
 * `tab=auth|devuser`, `q`, `status` (auth: confirmed|unconfirmed|without_profile; devuser:
 * pending|approved|rejected), `page`, `limit`, `format=csv`, `fresh=1` (skip the auth user cache).
 */
export const GET = withAdmin(async (request) => {
  const supabase = tryCreateServiceClient();
  if (!supabase) return serviceNotConfiguredResponse();

  const params = request.nextUrl.searchParams;
  const tab = params.get('tab') === 'devuser' ? 'devuser' : 'auth';
  const search = String(params.get('q') || '').trim().slice(0, 120);
  const status = String(params.get('status') || '').trim();
  const csv = params.get('format') === 'csv';
  const limit = csv ? CSV_MAX_ROWS : clampInt(params.get('limit'), 25, 1, 200);
  const page = csv ? 1 : clampInt(params.get('page'), 1, 1, 100000);
  const offset = (page - 1) * limit;
  const stamp = new Date().toISOString().slice(0, 10);

  try {
    const [authUsersRaw, profileIds, devuserTotal, devuserPending] = await Promise.all([
      fetchAllAuthUsers(supabase, params.get('fresh') === '1'),
      fetchDevuserUserIds(supabase),
      supabase.from('devuser').select('id', { count: 'exact', head: true }),
      supabase.from('devuser').select('id', { count: 'exact', head: true }).eq('approval_status', 'pending'),
    ]);
    if (devuserTotal.error) throw devuserTotal.error;

    const allAuthRows = authUsersRaw.map((user) => toAuthRow(user, profileIds));
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const stats = {
      totalAuthUsers: allAuthRows.length,
      totalDevusers: Number(devuserTotal.count || 0),
      pendingDevusers: Number(devuserPending.count || 0),
      withoutProfile: allAuthRows.filter((row) => !row.has_devuser_profile).length,
      newThisWeek: allAuthRows.filter((row) => row.created_at && Date.parse(row.created_at) >= weekAgo).length,
    };

    if (tab === 'auth') {
      const needle = search.toLocaleLowerCase('tr-TR');
      const filtered = allAuthRows
        .filter((row) => !needle || (row.email || '').toLocaleLowerCase('tr-TR').includes(needle) || row.id.includes(needle))
        .filter((row) => {
          if (!AUTH_FILTERS.has(status)) return true;
          if (status === 'confirmed') return Boolean(row.email_confirmed_at);
          if (status === 'unconfirmed') return !row.email_confirmed_at;
          return !row.has_devuser_profile;
        })
        .sort((a, b) => (Date.parse(b.created_at || '') || 0) - (Date.parse(a.created_at || '') || 0));

      if (csv) {
        return csvResponse(
          `uyeler-${stamp}.csv`,
          ['E-posta', 'Kayıt', 'Son giriş', 'Sağlayıcı', 'E-posta doğrulandı', 'DevUser profili'],
          filtered.map((row) => [
            row.email,
            row.created_at,
            row.last_sign_in_at,
            row.provider || 'email',
            row.email_confirmed_at ? 'Evet' : 'Hayır',
            row.has_devuser_profile ? 'Var' : 'Yok',
          ]),
        );
      }

      return NextResponse.json({
        tab,
        items: filtered.slice(offset, offset + limit),
        total: filtered.length,
        page,
        limit,
        stats,
      });
    }

    let query = supabase
      .from('devuser')
      .select(DEVUSER_COLUMNS, { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);
    if (DEVUSER_STATUSES.has(status)) query = query.eq('approval_status', status);
    if (search) query = query.or(buildIlikeOrFilter(['ad_soyad', 'login_email', 'sehir', 'rol'], search));
    const { data, error, count } = await query;
    if (error) throw error;

    if (csv) {
      return csvResponse(
        `devuser-${stamp}.csv`,
        ['Ad soyad', 'E-posta', 'Şehir', 'Rol', 'Kayıt', 'Onay durumu'],
        (data || []).map((row) => [row.ad_soyad, row.login_email, row.sehir, row.rol, row.created_at, row.approval_status]),
      );
    }

    return NextResponse.json({ tab, items: data || [], total: Number(count || 0), page, limit, stats });
  } catch (error) {
    return adminErrorResponse(error, 'members-admin-list');
  }
});
