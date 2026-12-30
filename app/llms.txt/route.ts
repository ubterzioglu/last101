import { getHiddenSectionHrefsSafe } from '@/lib/content/availability';
import { buildLlmsTxt } from '@/lib/seo/machine-readable';

// Generated from the tool registry; refreshed hourly so empty hubs drop out.
export const revalidate = 3600;

export async function GET() {
  const hiddenHrefs = await getHiddenSectionHrefsSafe();
  return new Response(buildLlmsTxt({ hiddenHrefs }), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
