import { NextResponse } from 'next/server';
import { withAdmin } from '@/lib/admin/withAuth';
import { revalidatePublicNews } from '@/lib/cache/revalidate-public';
import { checkUploadContentLength, sanitizeObjectSegment, validateImageFile } from '@/lib/admin/imageUpload';
import { slugifyNewsTitle } from '@/lib/news/shared';
import { uploadNewsCoverFile } from '@/lib/news/admin';
import { newsErrorResponse } from '@/lib/news/errors';

export const POST = withAdmin(async (request, _context, auth) => {
  const tooLarge = checkUploadContentLength(request.headers);
  if (tooLarge) return NextResponse.json({ error: tooLarge }, { status: 413 });

  try {
    const formData = await request.formData();
    const validation = await validateImageFile(formData.get('file'));
    if (!validation.ok) return NextResponse.json({ error: validation.error }, { status: validation.status });

    const slugSource = String(formData.get('slug') || 'haber').trim();
    const safeSlug = sanitizeObjectSegment(slugifyNewsTitle(slugSource), 'haber', 80);
    const uploaded = await uploadNewsCoverFile({
      file: validation.bytes,
      contentType: validation.image.mime,
      extension: validation.image.extension,
      slug: safeSlug,
    });

    await auth.audit({ action: 'upload', entityType: 'news_upload', entityId: uploaded.path });
    revalidatePublicNews();
    return NextResponse.json(uploaded, { status: 201 });
  } catch (error) {
    return newsErrorResponse(error, 'admin/news/upload');
  }
});
