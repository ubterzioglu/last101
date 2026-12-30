import { getProviderDirectory } from '../providers-server';

// Same window as the directory page; provider writes revalidate the tag.
export const revalidate = 600;

/**
 * Full provider list for the client-side filters on /hizmet-rehberi. The page
 * HTML carries only the first results; this cached JSON loads after hydration.
 */
export async function GET(): Promise<Response> {
  try {
    const { providers } = await getProviderDirectory();
    return Response.json(
      { providers },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=3600',
          'X-Robots-Tag': 'noindex',
        },
      }
    );
  } catch (error: unknown) {
    console.error('[hizmet-rehberi/veri.json]', error);
    return Response.json({ providers: [] }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
}
