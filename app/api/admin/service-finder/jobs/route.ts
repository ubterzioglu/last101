import { NextResponse } from 'next/server';
import { withAdmin } from '@/lib/admin/withAuth';
import { adminErrorResponse } from '@/lib/admin/errors';
import {
  buildJobPayload,
  getServiceFinderClient,
  SERVICE_FINDER_JOB_SELECT,
} from '@/lib/serviceFinder/admin';

export const GET = withAdmin(async (request) => {
  try {
    const client = getServiceFinderClient();
    const { data, error } = await client
      .from('service_finder_jobs')
      .select(SERVICE_FINDER_JOB_SELECT)
      .order('created_at', { ascending: false })
      .limit(100);
    if (error) throw error;
    return NextResponse.json({ items: data || [] });
  } catch (error) {
    return adminErrorResponse(error, 'admin/service-finder/jobs');
  }
});

export const POST = withAdmin(async (request) => {
  try {
    const body = await request.json().catch(() => ({}));
    const client = getServiceFinderClient();

    // Şablon seçildiyse varsayılanları yükle.
    let template: Record<string, unknown> | null = null;
    if (body?.template_id) {
      const { data } = await client
        .from('service_finder_profession_templates')
        .select('*')
        .eq('id', String(body.template_id))
        .maybeSingle();
      template = data ?? null;
    }

    const payload = buildJobPayload(body, template);
    if (!payload.provider_type || !payload.location_label) {
      return NextResponse.json({ error: 'Meslek türü ve şehir zorunludur.' }, { status: 400 });
    }

    const { data, error } = await client
      .from('service_finder_jobs')
      .insert(payload)
      .select(SERVICE_FINDER_JOB_SELECT)
      .single();
    if (error) throw error;
    return NextResponse.json({ ok: true, job: data });
  } catch (error) {
    return adminErrorResponse(error, 'admin/service-finder/jobs');
  }
});
