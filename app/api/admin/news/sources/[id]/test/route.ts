import { NextResponse } from 'next/server';
import { withAdmin } from '@/lib/admin/withAuth';
import { getNewsServiceClient } from '@/lib/news/admin';
import { newsErrorResponse } from '@/lib/news/errors';
import { fetchFeedSafely } from '@/lib/news/source-security';

interface RouteContext {
  params: Promise<{ id: string }>;
}

function collectFeedPreview(xml: string) {
  const itemMatches = [...xml.matchAll(/<item\b[\s\S]*?<\/item>/gi)].slice(0, 3);
  return itemMatches.map((match) => {
    const block = match[0];
    const getText = (tag: string) => {
      const tagMatch = block.match(new RegExp(`<${tag}>([\\s\\S]*?)<\\/${tag}>`, 'i'));
      return tagMatch ? tagMatch[1].replace(/<!\[CDATA\[|\]\]>/g, '').trim() : '';
    };
    return {
      title: getText('title'),
      link: getText('link'),
      publishedAt: getText('pubDate'),
    };
  });
}

export const POST = withAdmin<RouteContext>(async (request, context) => {
  const { id } = await context.params;

  try {
    const client = getNewsServiceClient();
    const { data, error } = await client
      .from('news_sources')
      .select('id, name, feed_url, source_type')
      .eq('id', id)
      .maybeSingle();
    if (error) throw error;
    if (!data) return NextResponse.json({ error: 'Kaynak bulunamadı.' }, { status: 404 });
    if (!data.feed_url) return NextResponse.json({ error: 'Bu kaynağın feed adresi yok.' }, { status: 400 });

    const response = await fetchFeedSafely(data.feed_url);
    const preview = collectFeedPreview(response.text);

    return NextResponse.json({
      ok: response.ok,
      status: response.status,
      preview,
      contentLength: response.text.length,
    });
  } catch (error) {
    return newsErrorResponse(error, 'source test');
  }
});
