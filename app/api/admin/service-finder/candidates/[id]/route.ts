import { NextResponse } from 'next/server';
import { withAdmin } from '@/lib/admin/withAuth';
import { revalidatePublicProviders } from '@/lib/cache/revalidate-public';
import { adminErrorResponse } from '@/lib/admin/errors';
import {
  buildProviderPayloadFromCandidate,
  getServiceFinderClient,
  SERVICE_FINDER_CANDIDATE_SELECT,
  type ServiceFinderCandidateRecord,
} from '@/lib/serviceFinder/admin';

interface RouteContext {
  params: Promise<{ id: string }>;
}

const ALLOWED_ACTIONS = new Set(['approve', 'reject', 'pending']);

// Aday onay/red. Onay -> providers'a (source=scraper, status=active) yaz, candidate'e provider_id bağla.
export const PATCH = withAdmin<RouteContext>(async (request, context) => {
  const { id } = await context.params;

  try {
    const body = await request.json().catch(() => ({}));
    const action = String(body?.action || '').trim().toLowerCase();
    const note = String(body?.note || '').trim().slice(0, 1000) || null;
    if (!ALLOWED_ACTIONS.has(action)) {
      return NextResponse.json({ error: 'Geçersiz işlem.' }, { status: 400 });
    }

    const client = getServiceFinderClient();
    const { data: candidate, error: fetchError } = await client
      .from('service_finder_candidates')
      .select(SERVICE_FINDER_CANDIDATE_SELECT)
      .eq('id', id)
      .maybeSingle();
    if (fetchError) throw fetchError;
    if (!candidate) return NextResponse.json({ error: 'Aday bulunamadı.' }, { status: 404 });

    if (action === 'reject') {
      const { error } = await client
        .from('service_finder_candidates')
        .update({ review_status: 'rejected', review_notes: note, reviewed_at: new Date().toISOString(), updated_at: new Date().toISOString() })
        .eq('id', id);
      if (error) throw error;
      return NextResponse.json({ ok: true, review_status: 'rejected' });
    }

    if (action === 'pending') {
      const { error } = await client
        .from('service_finder_candidates')
        .update({ review_status: 'pending', review_notes: note, updated_at: new Date().toISOString() })
        .eq('id', id);
      if (error) throw error;
      return NextResponse.json({ ok: true, review_status: 'pending' });
    }

    // approve
    const record = candidate as ServiceFinderCandidateRecord;
    let providerId = record.provider_id;
    const providerPayload = buildProviderPayloadFromCandidate(record);

    if (providerId) {
      const { error: updErr } = await client.from('providers').update(providerPayload).eq('id', providerId);
      if (updErr) throw updErr;
    } else {
      const { data: inserted, error: insErr } = await client
        .from('providers')
        .insert(providerPayload)
        .select('id')
        .single();
      if (insErr) {
        // unique_provider (type, display_name, city) çakışması: aynı uzman zaten var.
        // Mevcut kaydı bulup güncelle ve adayı ona bağla (yinelenen kayıt oluşturma).
        if (insErr.code === '23505') {
          const { data: existing, error: findErr } = await client
            .from('providers')
            .select('id')
            .eq('type', providerPayload.type)
            .eq('display_name', providerPayload.display_name)
            .eq('city', providerPayload.city)
            .maybeSingle();
          if (findErr) throw findErr;
          if (!existing) throw insErr;
          providerId = String(existing.id);
          const { error: updExistingErr } = await client.from('providers').update(providerPayload).eq('id', providerId);
          if (updExistingErr) throw updExistingErr;
        } else {
          throw insErr;
        }
      } else {
        providerId = String(inserted?.id || '');
      }
    }

    const { error: candErr } = await client
      .from('service_finder_candidates')
      .update({
        review_status: 'published',
        review_notes: note,
        provider_id: providerId,
        published_at: new Date().toISOString(),
        reviewed_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', id);
    if (candErr) throw candErr;

    revalidatePublicProviders();
    return NextResponse.json({ ok: true, review_status: 'published', provider_id: providerId });
  } catch (error) {
    return adminErrorResponse(error, 'admin/service-finder/candidates/[id]');
  }
});
