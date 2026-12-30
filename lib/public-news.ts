import 'server-only';

import { unstable_cache } from 'next/cache';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_NEWS_TAG } from '@/lib/cache/revalidate-public';
import {
  PUBLISHABLE_NEWS_LANGUAGES,
  buildStableNewsSlug,
  buildWhatsAppShareText,
  clampNewsLimit,
  createNewsCursor,
  formatNewsDate,
  getNewsCategoryLabel,
  maybeExtractIdFromLegacySlug,
  normalizeNewsCategory,
  parseNewsCursor,
} from '@/lib/news/shared';
import type {
  NewsCategory,
  NewsListItem,
  PublicNewsArticle,
  PublicNewsListResponse,
} from '@/types/news';
import { CANONICAL_SITE_URL, DEFAULT_OG_IMAGE } from '@/lib/utils/constants';

// Yayındaki haberlerde yalnızca yayınlanabilir diller veya dili bilinmeyen (elle girilmiş) kayıtlar gösterilir.
const PUBLIC_NEWS_LANGUAGE_FILTER = `language_code.is.null,language_code.in.(${PUBLISHABLE_NEWS_LANGUAGES.join(',')})`;

/**
 * Public news reads are cached (ISR): admin writes call revalidatePublicNews()
 * (tag PUBLIC_NEWS_TAG), and the time-based fallback covers rows the news
 * ingestion edge function writes directly.
 */
export const NEWS_REVALIDATE_SECONDS = 300;

function cachedNewsRead<Args extends unknown[], Result>(
  key: string,
  read: (...args: Args) => Promise<Result>,
): (...args: Args) => Promise<Result> {
  return unstable_cache(read, ['public-news', key], {
    tags: [PUBLIC_NEWS_TAG],
    revalidate: NEWS_REVALIDATE_SECONDS,
  });
}

/** List and card queries never need the article body. */
const NEWS_LIST_SELECT =
  'id, slug, title, category, summary, cover_image_url, cover_image_alt, cover_image_credit, source_name, source_url, source_published_at, reading_minutes, whatsapp_share_text, relevance_score, relevance_reason, published_at, created_at, updated_at, is_featured, featured_rank, show_in_carousel';
const NEWS_ARTICLE_SELECT = `${NEWS_LIST_SELECT}, content`;

interface SitemapNewsRow {
  id: string;
  slug: string | null;
  title: string | null;
  updated_at: string | null;
  published_at: string | null;
  created_at: string | null;
}

interface NewsRow {
  id: string;
  slug: string | null;
  title: string | null;
  category: string | null;
  summary: string | null;
  content?: string | null;
  cover_image_url: string | null;
  cover_image_alt: string | null;
  cover_image_credit: string | null;
  source_name: string | null;
  source_url: string | null;
  source_published_at: string | null;
  reading_minutes: number | null;
  whatsapp_share_text: string | null;
  relevance_score: number | null;
  relevance_reason: string | null;
  published_at: string | null;
  created_at: string | null;
  updated_at: string | null;
  is_featured: boolean | null;
  featured_rank: number | null;
  show_in_carousel: boolean | null;
}

function normalizeEnvValue(value: unknown): string {
  const raw = String(value || '').trim();
  if (!raw) return '';
  if ((raw.startsWith('"') && raw.endsWith('"')) || (raw.startsWith("'") && raw.endsWith("'"))) {
    return raw.slice(1, -1).trim();
  }
  return raw;
}

function createNewsReadClient() {
  const supabaseUrl = normalizeEnvValue(process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL);
  const keyCandidates = [
    process.env.SUPABASE_ANON_KEY,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY,
    process.env.SUPABASE_PUBLISHABLE_KEY,
  ].map(normalizeEnvValue);
  const accessKey = keyCandidates.find(Boolean) || '';

  if (!supabaseUrl || !accessKey) return null;

  return createClient(supabaseUrl, accessKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function mapRowToListItem(row: NewsRow): NewsListItem {
  const title = String(row.title || 'Başlıksız haber').trim();
  const slug = String(row.slug || '').trim() || buildStableNewsSlug(title, row.id);
  const category = normalizeNewsCategory(row.category);
  const summary = String(row.summary || '').trim();
  const publishedAt = row.published_at || row.created_at || new Date().toISOString();
  const updatedAt = row.updated_at || publishedAt;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || CANONICAL_SITE_URL;

  return {
    id: row.id,
    slug,
    title,
    summary,
    coverImageUrl: String(row.cover_image_url || DEFAULT_OG_IMAGE).trim(),
    coverImageAlt: String(row.cover_image_alt || title).trim(),
    category,
    categoryLabel: getNewsCategoryLabel(category),
    publishedAt,
    publishedLabel: formatNewsDate(publishedAt),
    updatedAt,
    sourceName: String(row.source_name || 'Almanya101').trim(),
    sourceUrl: String(row.source_url || '').trim() || undefined,
    sourcePublishedAt: row.source_published_at,
    sourcePublishedLabel: row.source_published_at ? formatNewsDate(row.source_published_at, true) : undefined,
    readingMinutes: Math.max(1, Number(row.reading_minutes || 3)),
    whatsappShareText: String(row.whatsapp_share_text || '').trim() || buildWhatsAppShareText({
      title,
      summary,
      slug,
      siteUrl,
    }),
  };
}

function mapRowToArticle(row: NewsRow): PublicNewsArticle {
  const item = mapRowToListItem(row);
  return {
    ...item,
    content: row.content || null,
    coverImageCredit: String(row.cover_image_credit || '').trim() || undefined,
    relevanceScore: row.relevance_score,
    relevanceReason: row.relevance_reason,
  };
}

async function readPublishedNewsRows(options?: {
  limit?: number;
  cursor?: string | null;
  category?: NewsCategory | 'all';
  excludeId?: string | null;
  onlyCarousel?: boolean;
}): Promise<PublicNewsListResponse> {
  const supabase = createNewsReadClient();
  if (!supabase) return { items: [], nextCursor: null };

  const limit = clampNewsLimit(options?.limit, options?.onlyCarousel ? 12 : 12, 48);
  const offset = parseNewsCursor(options?.cursor);

  let query = supabase
    .from('news_posts')
    .select(NEWS_LIST_SELECT)
    .eq('status', 'published')
    .or(PUBLIC_NEWS_LANGUAGE_FILTER)
    .lte('published_at', new Date().toISOString())
    .order('published_at', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false })
    .range(offset, offset + limit);

  if (options?.category && options.category !== 'all') query = query.eq('category', options.category);
  if (options?.excludeId) query = query.neq('id', options.excludeId);
  if (options?.onlyCarousel) query = query.eq('show_in_carousel', true);

  const { data, error } = await query;
  if (error) {
    console.error('fetchPublishedNewsRows failed:', error);
    return { items: [], nextCursor: null };
  }

  const rows = Array.isArray(data) ? (data as NewsRow[]) : [];
  const nextCursor = rows.length > limit ? createNewsCursor(offset + limit) : null;
  const usableRows = rows.slice(0, limit);

  return {
    items: usableRows.map(mapRowToListItem),
    nextCursor,
  };
}

const fetchPublishedNewsRows = cachedNewsRead('rows', readPublishedNewsRows);

/** Hero card of /haberler: list columns only, `content` is null. */
export const getFeaturedNewsArticle = cachedNewsRead('featured', async (): Promise<PublicNewsArticle | undefined> => {
  const supabase = createNewsReadClient();
  if (!supabase) return undefined;

  const baseSelect = NEWS_LIST_SELECT;

  const featuredResult = await supabase
    .from('news_posts')
    .select(baseSelect)
    .eq('status', 'published')
    .or(PUBLIC_NEWS_LANGUAGE_FILTER)
    .eq('is_featured', true)
    .lte('published_at', new Date().toISOString())
    .order('featured_rank', { ascending: true, nullsFirst: false })
    .order('published_at', { ascending: false, nullsFirst: false })
    .limit(1)
    .maybeSingle();

  if (featuredResult.data) return mapRowToArticle(featuredResult.data as NewsRow);

  const fallbackResult = await supabase
    .from('news_posts')
    .select(baseSelect)
    .eq('status', 'published')
    .or(PUBLIC_NEWS_LANGUAGE_FILTER)
    .lte('published_at', new Date().toISOString())
    .order('published_at', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (fallbackResult.error || !fallbackResult.data) {
    if (fallbackResult.error) console.error('getFeaturedNewsArticle fallback failed:', fallbackResult.error);
    return undefined;
  }

  return mapRowToArticle(fallbackResult.data as NewsRow);
});

export async function getPublishedNewsFeed(options?: {
  category?: NewsCategory | 'all';
  limit?: number;
  cursor?: string | null;
  excludeId?: string | null;
}): Promise<PublicNewsListResponse> {
  return fetchPublishedNewsRows(options);
}

export async function getPublishedNewsArticles(limit = 24): Promise<PublicNewsArticle[]> {
  const response = await fetchPublishedNewsRows({ limit });
  return response.items.map((item) => ({
    ...item,
    content: null,
  }));
}

export async function getPublishedNewsItems(limit = 12): Promise<Array<{
  id: string;
  slug: string;
  href: string;
  title: string;
  excerpt: string;
  image: string;
  date: string;
  publishedAt: string;
  category?: string;
}>> {
  const response = await fetchPublishedNewsRows({ limit, onlyCarousel: true });
  return response.items.map((item) => ({
    id: item.id,
    slug: item.slug,
    href: `/haberler/${item.slug}`,
    title: item.title,
    excerpt: item.summary,
    image: item.coverImageUrl,
    date: item.publishedLabel,
    publishedAt: item.publishedAt,
    category: item.categoryLabel,
  }));
}

export const getPublishedNewsArticleBySlug = cachedNewsRead('article', async (slug: string): Promise<PublicNewsArticle | undefined> => {
  const supabase = createNewsReadClient();
  if (!supabase) return undefined;

  const select = NEWS_ARTICLE_SELECT;

  const { data, error } = await supabase
    .from('news_posts')
    .select(select)
    .eq('slug', slug)
    .eq('status', 'published')
    .or(PUBLIC_NEWS_LANGUAGE_FILTER)
    .lte('published_at', new Date().toISOString())
    .maybeSingle();

  if (data) return mapRowToArticle(data as NewsRow);
  if (error) console.error('getPublishedNewsArticleBySlug failed:', error);

  const legacyId = maybeExtractIdFromLegacySlug(slug);
  if (!legacyId) return undefined;

  const fallback = await supabase
    .from('news_posts')
    .select(select)
    .eq('id', legacyId)
    .eq('status', 'published')
    .or(PUBLIC_NEWS_LANGUAGE_FILTER)
    .lte('published_at', new Date().toISOString())
    .maybeSingle();

  if (!fallback.data) {
    if (fallback.error) console.error('getPublishedNewsArticleBySlug legacy fallback failed:', fallback.error);
    return undefined;
  }

  return mapRowToArticle(fallback.data as NewsRow);
});

/** Related cards: list columns only, `content` is null. */
export const getRelatedPublishedNewsArticles = cachedNewsRead('related', async (currentId: string, limit: number = 3): Promise<PublicNewsArticle[]> => {
  const supabase = createNewsReadClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from('news_posts')
    .select(NEWS_LIST_SELECT)
    .eq('status', 'published')
    .or(PUBLIC_NEWS_LANGUAGE_FILTER)
    .neq('id', currentId)
    .lte('published_at', new Date().toISOString())
    .order('published_at', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    console.error('getRelatedPublishedNewsArticles failed:', error);
    return [];
  }

  return (Array.isArray(data) ? data : []).map((row) => mapRowToArticle(row as NewsRow));
});

export const getAllPublishedNewsEntriesForSitemap = cachedNewsRead('sitemap', async (): Promise<Array<{ slug: string; updatedAt: string }>> => {
  const supabase = createNewsReadClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from('news_posts')
    .select('id, slug, title, updated_at, published_at, created_at')
    .eq('status', 'published')
    .or(PUBLIC_NEWS_LANGUAGE_FILTER)
    .lte('published_at', new Date().toISOString())
    .order('published_at', { ascending: false, nullsFirst: false });

  if (error) {
    console.error('getAllPublishedNewsEntriesForSitemap failed:', error);
    return [];
  }

  return (Array.isArray(data) ? (data as SitemapNewsRow[]) : []).map((row) => ({
    slug: String(row.slug || '').trim() || buildStableNewsSlug(String(row.title || 'haber'), row.id),
    updatedAt: row.updated_at || row.published_at || row.created_at || new Date().toISOString(),
  }));
});
