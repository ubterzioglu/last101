import type { Metadata } from 'next';
import { unstable_cache } from 'next/cache';
import { notFound, permanentRedirect } from 'next/navigation';
import { SITE_AUTHOR, SITE_AUTHOR_SLUG, authorProfileHref } from '@/lib/authors';
import { getPublishedCornerAuthorProfileBySlug } from '@/lib/corner';

interface AuthorRootShimProps {
  params: Promise<{ authorSlug: string }>;
}

// Author slugs are lowercase latin letters, digits and hyphens (normalizeAuthorSlug).
const AUTHOR_SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{0,79}$/;

// Legacy root author URLs (/<slug>) only redirect to /blog/yazar/<slug>; they are never indexed.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

/**
 * Every unknown top-level path (bots probing /wp-login.php and the like) lands
 * here, so the lookup is cached for 10 minutes and only runs for slug-shaped
 * segments.
 */
const findActiveAuthorSlug = unstable_cache(
  async (slug: string): Promise<string | null> => {
    const author = await getPublishedCornerAuthorProfileBySlug(slug);
    return author?.slug ?? null;
  },
  ['root-author-slug-v1'],
  { revalidate: 600 },
);

export default async function AuthorRootShim({ params }: AuthorRootShimProps) {
  const { authorSlug } = await params;
  const slug = authorSlug.trim().toLowerCase();

  if (slug === SITE_AUTHOR_SLUG) {
    permanentRedirect(SITE_AUTHOR.href);
  }
  if (!AUTHOR_SLUG_PATTERN.test(slug)) notFound();

  const activeSlug = await findActiveAuthorSlug(slug);
  if (!activeSlug) notFound();

  permanentRedirect(authorProfileHref(activeSlug));
}
