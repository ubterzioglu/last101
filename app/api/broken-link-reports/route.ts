import { NextRequest, NextResponse } from 'next/server';
import { tryCreateServiceClient } from '@/lib/supabase/admin';
import { enforceRateLimit, PUBLIC_WRITE_LIMITS } from '@/lib/security/rate-limit';

// Herkese açık rapor formu sunucuda service role ile yazar; hız sınırı burada uygulanır.
// Anon rolün tabloya doğrudan insert izni deploy sonrası kapatılır
// (supabase/migrations/20261230113000_post_deploy_close_broken_link_anon_insert.sql).

const MAX_AGENCY_ID_LENGTH = 100;
const MAX_AGENCY_NAME_LENGTH = 200;
const MAX_REPORT_TEXT_LENGTH = 2000;

function readText(value: unknown, maxLength: number): string | null {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  return text && text.length <= maxLength ? text : null;
}

export async function POST(request: NextRequest) {
  const limited = await enforceRateLimit(request.headers, PUBLIC_WRITE_LIMITS.brokenLinkReport);
  if (limited) return limited;

  const supabase = tryCreateServiceClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Servis şu anda kullanılamıyor' }, { status: 503 });
  }

  try {
    const body = await request.json();
    const agencyName = readText(body?.agencyName, MAX_AGENCY_NAME_LENGTH);
    const reportText = readText(body?.reportText, MAX_REPORT_TEXT_LENGTH);
    const agencyId = body?.agencyId == null ? null : readText(String(body.agencyId), MAX_AGENCY_ID_LENGTH);

    if (!agencyName || !reportText) {
      return NextResponse.json(
        { error: `Ajans adı (en fazla ${MAX_AGENCY_NAME_LENGTH} karakter) ve rapor metni (en fazla ${MAX_REPORT_TEXT_LENGTH} karakter) zorunludur` },
        { status: 400 }
      );
    }

    const { error } = await supabase
      .from('broken_link_reports')
      .insert({
        agency_id: agencyId,
        agency_name: agencyName,
        report_text: reportText,
      });

    if (error) {
      console.error('Error creating report:', error);
      return NextResponse.json(
        { error: 'Rapor oluşturulamadı' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error:', error);
    return NextResponse.json(
      { error: 'Sunucu hatası' },
      { status: 500 }
    );
  }
}
