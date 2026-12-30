import { NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { withCornerAdmin } from '@/lib/admin/withAuth';
import { adminErrorResponse, serviceNotConfiguredResponse } from '@/lib/admin/errors';
import { checkUploadContentLength, sanitizeObjectSegment, validateImageFile } from '@/lib/admin/imageUpload';
import { tryCreateServiceClient } from '@/lib/supabase/admin';

export const POST = withCornerAdmin(async (request, _context, auth) => {
  const tooLarge = checkUploadContentLength(request.headers);
  if (tooLarge) return NextResponse.json({ error: tooLarge }, { status: 413 });

  const supabase = tryCreateServiceClient();
  if (!supabase) return serviceNotConfiguredResponse();

  try {
    const formData = await request.formData();
    const folder = String(formData.get('folder') || 'posts').trim() === 'profile' ? 'profile' : 'posts';
    const authorSegment = sanitizeObjectSegment(formData.get('authorSlug'), 'admin');
    const validation = await validateImageFile(formData.get('file'));
    if (!validation.ok) return NextResponse.json({ error: validation.error }, { status: validation.status });

    const objectPath = `authors/${authorSegment}/${folder}/${new Date().toISOString().slice(0, 10)}/${randomUUID()}.${validation.image.extension}`;
    const { error } = await supabase.storage.from('corner').upload(objectPath, validation.bytes, {
      contentType: validation.image.mime,
      cacheControl: '31536000',
      upsert: false,
    });
    if (error) throw error;

    await auth.audit({ action: 'upload', entityType: 'corner_upload', entityId: objectPath, details: { folder } });
    const { data } = supabase.storage.from('corner').getPublicUrl(objectPath);
    return NextResponse.json({ ok: true, url: data.publicUrl, path: objectPath });
  } catch (error) {
    return adminErrorResponse(error, 'corner-admin-upload');
  }
});
