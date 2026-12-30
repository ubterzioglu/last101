import 'server-only';

import { unstable_cache } from 'next/cache';
import { PUBLIC_REHBER_TAG } from '@/lib/cache/revalidate-public';
import { getPublishedCornerPostSummaries } from '@/lib/corner';
import { getPublishedRehberArticles } from '@/lib/rehber-articles';

export interface ContentAvailability {
  /** At least one publicly visible blog post. */
  blog: boolean;
  /** At least one published rehber article. */
  rehber: boolean;
}

/** Section hub per content type; hidden from navigation while it is empty. */
export const CONTENT_SECTION_HREFS = {
  blog: '/blog',
  rehber: '/rehber',
} as const satisfies Record<keyof ContentAvailability, string>;

/**
 * Which content hubs have anything to show. Empty hubs are noindex, left out
 * of the sitemap and of the header, drawer, footer and home navigation; they
 * come back on their own once content is published (10-minute cache).
 */
export const getContentAvailability = unstable_cache(
  async (): Promise<ContentAvailability> => {
    const [posts, articles] = await Promise.allSettled([
      getPublishedCornerPostSummaries(20),
      getPublishedRehberArticles(1),
    ]);
    return {
      // On a failed lookup keep the section visible rather than hide real content.
      blog: posts.status === 'fulfilled' ? posts.value.length > 0 : true,
      rehber: articles.status === 'fulfilled' ? articles.value.length > 0 : true,
    };
  },
  ['content-availability'],
  { tags: [PUBLIC_REHBER_TAG], revalidate: 600 },
);

/** Hrefs of empty sections, for `hiddenHrefs` props. */
export function hiddenSectionHrefs(availability: ContentAvailability): string[] {
  return (Object.keys(CONTENT_SECTION_HREFS) as Array<keyof ContentAvailability>)
    .filter((key) => !availability[key])
    .map((key) => CONTENT_SECTION_HREFS[key]);
}

/** Hidden hub hrefs for files built outside a page render; on any failure nothing is hidden. */
export async function getHiddenSectionHrefsSafe(): Promise<string[]> {
  try {
    return hiddenSectionHrefs(await getContentAvailability());
  } catch {
    return [];
  }
}
