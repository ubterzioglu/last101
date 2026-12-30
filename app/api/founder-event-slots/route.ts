import { NextRequest, NextResponse } from 'next/server';
import { isUuid } from '@/lib/founder';
import { tryCreateServiceClient } from '@/lib/supabase/admin';
import { publicErrorResponse } from '@/lib/api/public-error';
import { verifyFounderVoteToken } from '@/lib/security/founder-token';

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}

export async function GET(request: NextRequest) {
  const supabase = tryCreateServiceClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Service not configured' }, { status: 503 });
  }

  const founderId = String(request.nextUrl.searchParams.get('founder') || '').trim();
  if (!isUuid(founderId)) {
    return NextResponse.json({ error: 'Geçersiz founder linki.' }, { status: 400 });
  }
  if (!verifyFounderVoteToken(founderId, request.nextUrl.searchParams.get('token'))) {
    return NextResponse.json(
      { error: 'Bu anket linki geçersiz. Lütfen sana gönderilen güncel linki kullan.' },
      { status: 403 }
    );
  }

  try {
    const { data: founder, error: founderError } = await supabase
      .from('founder_submissions')
      .select('id, full_name, project_name, status')
      .eq('id', founderId)
      .single();

    if (founderError || !founder) {
      return NextResponse.json({ error: 'Founder kaydı bulunamadı.' }, { status: 404 });
    }
    if (String(founder.status || '') !== 'approved') {
      return NextResponse.json({ error: 'Bu founder için anket henüz aktif değil.' }, { status: 403 });
    }

    const [{ data: slotRows, error: slotError }, { data: voteRow, error: voteError }] = await Promise.all([
      supabase
        .from('founder_event_slots')
        .select('id, title, starts_at, ends_at, is_active, sort_order')
        .eq('is_active', true)
        .order('sort_order', { ascending: true })
        .order('starts_at', { ascending: true }),
      supabase
        .from('founder_event_votes')
        .select('id, selected_slot_ids, updated_at')
        .eq('founder_submission_id', founderId)
        .maybeSingle(),
    ]);

    if (slotError) throw slotError;
    if (voteError) throw voteError;

    return NextResponse.json({
      ok: true,
      founder: {
        id: founder.id,
        full_name: founder.full_name,
        project_name: founder.project_name,
      },
      slots: Array.isArray(slotRows) ? slotRows : [],
      existing_vote: voteRow
        ? {
            id: voteRow.id,
            selected_slot_ids: Array.isArray(voteRow.selected_slot_ids) ? voteRow.selected_slot_ids : [],
            updated_at: voteRow.updated_at ?? null,
          }
        : null,
    });
  } catch (error) {
    return publicErrorResponse('founder-event-slots GET', error, { message: 'Slotlar yüklenemedi.' });
  }
}
