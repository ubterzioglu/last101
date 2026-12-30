import type { MetadataRoute } from 'next';
import { hasMeaningfulUpdate } from '@/lib/articles/headings';
import { SITE_AUTHOR_SLUG } from '@/lib/authors';
import { getAllCornerPostsForSitemap } from '@/lib/corner';
import { getAllPublishedNewsEntriesForSitemap } from '@/lib/public-news';
import { getAllRehberArticlesForSitemap } from '@/lib/rehber-articles';
import { CANONICAL_SITE_URL } from '@/lib/utils/constants';
import { TOOLS_HUB_HREF, TOOL_REGISTRY } from '@/lib/tools/registry';
import { getHizmetRehberiCitySitemapPaths } from '@/app/(site)/hizmet-rehberi/providers-server';

// Regenerated hourly; content writes also call revalidatePath('/sitemap.xml').
export const revalidate = 3600;

type StaticRoute = {
  path: string;
  changeFrequency: 'daily' | 'weekly' | 'monthly' | 'yearly';
  priority: number;
};

// Statik rotalarda gerçek bir içerik güncelleme tarihi bilinmediği için
// lastModified bilinçli olarak kullanılmıyor; sahte "şimdi" damgası
// güncellik sinyalini bozuyor (bkz. docs/plans/seo-geo-2026-10-21.md P1).
// Sitemap yalnızca 200 dönen, indekslenebilir ve kanonik URL'leri listeler:
// yönlenen adresler (/yeniarachub, /software-hub üye alanı) ve içeriği boş
// olduğu için noindex olan merkezler (/blog, /rehber) burada yer almaz.
const STATIC_ROUTES: StaticRoute[] = [
  { path: '/', changeFrequency: 'daily', priority: 1 },
  { path: '/almanyada-yasam', changeFrequency: 'weekly', priority: 0.9 },
  { path: '/haberler', changeFrequency: 'daily', priority: 0.9 },
  { path: TOOLS_HUB_HREF, changeFrequency: 'weekly', priority: 0.8 },
  { path: '/topluluk', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/belgeler', changeFrequency: 'weekly', priority: 0.7 },
  { path: '/kariyer', changeFrequency: 'monthly', priority: 0.7 },
  { path: '/tatil', changeFrequency: 'weekly', priority: 0.7 },
  { path: '/hakkimizda', changeFrequency: 'monthly', priority: 0.6 },
  { path: '/yayin-ilkeleri', changeFrequency: 'yearly', priority: 0.5 },
  { path: '/iletisim', changeFrequency: 'monthly', priority: 0.6 },
  { path: '/ekibimize-katil', changeFrequency: 'monthly', priority: 0.5 },
  { path: '/gizlilik-politikasi', changeFrequency: 'yearly', priority: 0.4 },
  { path: '/kullanim-sartlari', changeFrequency: 'yearly', priority: 0.4 },
  { path: '/kvkk-gdpr-ccpa', changeFrequency: 'yearly', priority: 0.4 },
  { path: '/cerez-politikasi', changeFrequency: 'yearly', priority: 0.4 },
  { path: '/impressum', changeFrequency: 'yearly', priority: 0.4 },
];

/**
 * Every tool from the registry: calculators and questionnaires answer an
 * anonymous request with 200 and server-rendered intro content, planners and
 * directories are fully public.
 */
const TOOL_ROUTES: StaticRoute[] = TOOL_REGISTRY.map((tool) => ({
  path: tool.href,
  changeFrequency: tool.kind === 'directory' ? 'daily' : 'monthly',
  priority: tool.kind === 'directory' ? 0.8 : 0.7,
}));

type SitemapEntry = MetadataRoute.Sitemap[number];
type CornerSitemapPost = Awaited<ReturnType<typeof getAllCornerPostsForSitemap>>[number];

function toValidDate(value: string | null | undefined): Date | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

/** lastModified only when the update is meaningful; otherwise the publish date. */
function postLastModified(post: CornerSitemapPost): Date | undefined {
  const useUpdate = hasMeaningfulUpdate(post.publishedAt, post.updatedAt);
  return toValidDate(useUpdate ? post.updatedAt : post.publishedAt);
}

function newestDate(dates: readonly (Date | undefined)[]): Date | undefined {
  return dates.reduce<Date | undefined>(
    (newest, date) => (date && (!newest || date > newest) ? date : newest),
    undefined,
  );
}

function buildBlogEntries(
  baseUrl: string,
  posts: readonly CornerSitemapPost[],
  listHub: boolean,
): SitemapEntry[] {
  // Never invent a date: /blog gets lastModified only when a post date exists.
  const blogLastModified = newestDate(posts.map((post) => toValidDate(post.publishedAt)));
  const blogIndex: SitemapEntry[] =
    listHub
      ? [
          {
            url: `${baseUrl}/blog`,
            ...(blogLastModified ? { lastModified: blogLastModified } : {}),
            changeFrequency: 'weekly',
            priority: 0.8,
          },
        ]
      : [];

  const postEntries = posts.map((post): SitemapEntry => {
    const lastModified = postLastModified(post);
    return {
      url: `${baseUrl}${post.href}`,
      ...(lastModified ? { lastModified } : {}),
      changeFrequency: 'monthly',
      priority: 0.7,
    };
  });

  // Only authors that own at least one published post; the editorial author
  // always has guide and news content, so its profile is always listed.
  const authorSlugs = new Set<string>([SITE_AUTHOR_SLUG]);
  for (const post of posts) {
    if (post.authorSlug) authorSlugs.add(post.authorSlug);
  }
  const authorEntries = [...authorSlugs].map((slug): SitemapEntry => ({
    url: `${baseUrl}/blog/yazar/${slug}`,
    changeFrequency: 'weekly',
    priority: 0.5,
  }));

  return [...blogIndex, ...postEntries, ...authorEntries];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = CANONICAL_SITE_URL;
  const [newsResult, rehberResult, cornerResult, cityResult] = await Promise.allSettled([
    getAllPublishedNewsEntriesForSitemap(),
    getAllRehberArticlesForSitemap(),
    getAllCornerPostsForSitemap(),
    getHizmetRehberiCitySitemapPaths(),
  ]);

  const newsEntries = newsResult.status === 'fulfilled' ? newsResult.value : [];
  const rehberArticles = rehberResult.status === 'fulfilled' ? rehberResult.value : [];
  const cornerPosts = cornerResult.status === 'fulfilled' ? cornerResult.value : [];
  const cityPaths = cityResult.status === 'fulfilled' ? cityResult.value : [];

  for (const result of [newsResult, rehberResult, cornerResult, cityResult]) {
    if (result.status === 'rejected') console.error('sitemap: dynamic source failed:', result.reason);
  }

  // Empty hubs are noindex (lib/content/availability.ts) and stay out; when a
  // source fails, the hub is kept, as the navigation does.
  const listBlogHub = cornerResult.status === 'rejected' || cornerPosts.length > 0;
  const rehberHub: StaticRoute[] =
    rehberResult.status === 'rejected' || rehberArticles.length > 0
      ? [{ path: '/rehber', changeFrequency: 'weekly', priority: 0.8 }]
      : [];
  const cityRoutes: StaticRoute[] = cityPaths.map((path) => ({ path, changeFrequency: 'weekly', priority: 0.6 }));

  // One entry per URL (first occurrence wins).
  const seen = new Set<string>();
  const routes = [...STATIC_ROUTES, ...TOOL_ROUTES, ...rehberHub, ...cityRoutes]
    .filter((route) => (seen.has(route.path) ? false : (seen.add(route.path), true)))
    .map((route) => ({
      url: route.path === '/' ? baseUrl : `${baseUrl}${route.path}`,
      changeFrequency: route.changeFrequency,
      priority: route.priority,
    }));

  return [
    ...routes,
    ...buildBlogEntries(baseUrl, cornerPosts, listBlogHub),
    ...newsEntries.map((entry) => ({
      url: `${baseUrl}/haberler/${entry.slug}`,
      lastModified: new Date(entry.updatedAt),
      changeFrequency: 'daily' as const,
      priority: 0.8,
    })),
    ...rehberArticles.map((article) => ({
      url: `${baseUrl}/rehber/${article.slug}`,
      lastModified: new Date(article.updatedAt),
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    })),
  ];
}
