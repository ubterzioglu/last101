import { NextResponse } from 'next/server';
import { getAdminActor } from '@/lib/admin/adminAuth';
import { setAdminPostStatus } from '@/lib/news/admin';
import { newsErrorResponse } from '@/lib/news/errors';
import { withAdmin } from '@/lib/admin/withAuth';
import { revalidatePublicNews } from '@/lib/cache/revalidate-public';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export const POST = withAdmin<RouteContext>(async (request, context, auth) => {
  const { id } = await context.params;

  try {
    const body = await request.json().catch(() => ({}));
    const post = await setAdminPostStatus(getAdminActor(auth), id, 'published', String(body?.note || '').trim() || null);
    if (!post) return NextResponse.json({ error: 'Haber bulunamadı.' }, { status: 404 });
    revalidatePublicNews();
    return NextResponse.json({ item: post });
  } catch (error) {
    return newsErrorResponse(error, 'admin/news/posts/[id]/publish');
  }
});
