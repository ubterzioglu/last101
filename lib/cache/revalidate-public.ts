import { revalidatePath, revalidateTag } from 'next/cache';

/**
 * Cache tags and helpers for public pages rendered with ISR.
 * Admin write paths call these after a successful mutation; public readers
 * tag their cached queries with the same tags.
 */
export const PUBLIC_NEWS_TAG = 'public-news';
export const PUBLIC_REHBER_TAG = 'public-rehber';
export const PUBLIC_PROVIDERS_TAG = 'public-providers';

function safely(run: () => void): void {
  try {
    run();
  } catch (error) {
    console.error('[revalidate-public]', error);
  }
}

export function revalidatePublicNews(): void {
  safely(() => {
    revalidateTag(PUBLIC_NEWS_TAG);
    revalidatePath('/');
    revalidatePath('/(site)/haberler', 'page');
    revalidatePath('/(site)/haberler/[slug]', 'page');
    revalidatePath('/feed.xml');
    revalidatePath('/sitemap.xml');
  });
}

export function revalidatePublicRehber(): void {
  safely(() => {
    revalidateTag(PUBLIC_REHBER_TAG);
    revalidatePath('/(marketing)/rehber', 'page');
    revalidatePath('/(marketing)/rehber/[slug]', 'page');
    revalidatePath('/sitemap.xml');
  });
}

export function revalidatePublicProviders(): void {
  safely(() => {
    revalidateTag(PUBLIC_PROVIDERS_TAG);
    revalidatePath('/(site)/hizmet-rehberi', 'page');
  });
}
