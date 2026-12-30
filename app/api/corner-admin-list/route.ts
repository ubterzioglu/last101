import { NextResponse } from 'next/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import { withCornerAdmin } from '@/lib/admin/withAuth';
import { getSupabaseServiceClient } from '@/lib/admin/cornerAuthorAuth';
import { adminErrorResponse, serviceNotConfiguredResponse } from '@/lib/admin/errors';
import { buildIlikeOrFilter } from '@/lib/news/search';

const POST_STATUSES = new Set(['draft', 'published']);

async function countRows(supabase: SupabaseClient, table: string, filters: Record<string, unknown> = {}) {
  let query = supabase.from(table).select('id', { count: 'exact', head: true });
  for (const [key, value] of Object.entries(filters)) query = query.eq(key, value);
  const { count, error } = await query;
  if (error) throw error;
  return Number(count || 0);
}

function clampInt(value: string | null, fallback: number, min: number, max: number): number {
  const parsed = Number.parseInt(String(value || ''), 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(Math.max(parsed, min), max);
}

/**
 * Authors (all; a handful) and a filtered, paginated page of posts.
 * Post filters: `status` (draft|published), `author` (author id), `q` (title), `page`, `limit`.
 */
export const GET = withCornerAdmin(async (request) => {
  const supabase = await getSupabaseServiceClient();
  if (!supabase) return serviceNotConfiguredResponse();

  const params = request.nextUrl.searchParams;
  const status = String(params.get('status') || '').trim();
  const authorId = String(params.get('author') || '').trim().slice(0, 64);
  const search = String(params.get('q') || '').trim().slice(0, 120);
  const limit = clampInt(params.get('limit'), 25, 1, 100);
  const page = clampInt(params.get('page'), 1, 1, 100000);
  const offset = (page - 1) * limit;

  try {
    let postsQuery = supabase
      .from('corner_posts')
      .select('id, author_id, title, summary, cover_image_url, reading_minutes, status, published_at, created_at, updated_at, corner_authors(display_name, slug)', { count: 'exact' })
      .order('updated_at', { ascending: false })
      .range(offset, offset + limit - 1);
    if (POST_STATUSES.has(status)) postsQuery = postsQuery.eq('status', status);
    if (authorId) postsQuery = postsQuery.eq('author_id', authorId);
    if (search) postsQuery = postsQuery.or(buildIlikeOrFilter(['title', 'summary'], search));

    const [
      { data: authors, error: authorsError },
      { data: posts, error: postsError, count: postsTotal },
      totalAuthors,
      activeAuthors,
      totalPosts,
      publishedPosts,
      draftPosts,
    ] = await Promise.all([
      supabase
        .from('corner_authors')
        .select('id, display_name, slug, short_bio, bio_content, avatar_image_url, display_order, is_active, created_at, updated_at')
        .order('display_order', { ascending: true })
        .order('created_at', { ascending: true }),
      postsQuery,
      countRows(supabase, 'corner_authors'),
      countRows(supabase, 'corner_authors', { is_active: true }),
      countRows(supabase, 'corner_posts'),
      countRows(supabase, 'corner_posts', { status: 'published' }),
      countRows(supabase, 'corner_posts', { status: 'draft' }),
    ]);

    if (authorsError) throw authorsError;
    if (postsError) throw postsError;

    return NextResponse.json({
      ok: true,
      authors: Array.isArray(authors) ? authors : [],
      posts: Array.isArray(posts) ? posts : [],
      postsTotal: Number(postsTotal || 0),
      page,
      limit,
      stats: { totalAuthors, activeAuthors, totalPosts, publishedPosts, draftPosts },
    });
  } catch (error) {
    return adminErrorResponse(error, 'corner-admin-list');
  }
});
