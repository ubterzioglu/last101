import { NextRequest, NextResponse } from 'next/server';
import {
  normalizeFounderStatus,
  sanitizeLinkedinUrl,
  sanitizePhone,
  sanitizeText,
} from '@/lib/founder';
import { tryCreateServiceClient } from '@/lib/supabase/admin';
import { publicErrorResponse } from '@/lib/api/public-error';
import { enforceRateLimit, PUBLIC_WRITE_LIMITS } from '@/lib/security/rate-limit';

// Herkese açık başvuru cevabı: kayıt id'si, durum veya "zaten var" bilgisi dönmez.
// Böylece bir numaranın başvurup başvurmadığı sorgulanamaz ve id'ler oy linkine
// erişim için kullanılamaz (oy linki ayrıca imzalı token ister).
const SUBMITTED_MESSAGE = 'Başvurun alındı. Ekibimiz inceleyip seninle iletişime geçecek.';

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}

export async function GET() {
  const supabase = tryCreateServiceClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Service not configured' }, { status: 503 });
  }

  try {
    const { data, error } = await supabase
      .from('founder_submissions')
      .select('full_name, project_name, short_description, status, created_at')
      .order('created_at', { ascending: false })
      .limit(100);

    if (error) throw error;

    const items = Array.isArray(data)
      ? data.map((item) => ({
          full_name: item.full_name || null,
          project_name: item.project_name || null,
          short_description: item.short_description || null,
          status: normalizeFounderStatus(item.status),
          created_at: item.created_at || null,
        }))
      : [];

    return NextResponse.json({ ok: true, items });
  } catch (error) {
    return publicErrorResponse('founder-submissions GET', error, { message: 'Founder kayıtları yüklenemedi.' });
  }
}

export async function POST(request: NextRequest) {
  const limited = await enforceRateLimit(request.headers, PUBLIC_WRITE_LIMITS.founderSubmit);
  if (limited) return limited;

  const supabase = tryCreateServiceClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Service not configured' }, { status: 503 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Geçersiz istek gövdesi.' }, { status: 400 });
  }

  const fullName = sanitizeText(body.full_name, 120);
  const linkedinUrl = sanitizeLinkedinUrl(body.linkedin_url);
  const whatsapp = sanitizePhone(body.whatsapp, 32);
  const phone = sanitizePhone(body.phone, 32);
  const projectName = sanitizeText(body.project_name, 160);
  const shortDescription = sanitizeText(body.short_description, 1200);

  if (!fullName || (!whatsapp && !linkedinUrl) || !projectName) {
    return NextResponse.json(
      { error: 'Ad soyad, proje adı ve WhatsApp ya da LinkedIn bilgisinden en az biri gerekli.' },
      { status: 400 }
    );
  }

  try {
    // Aynı WhatsApp veya LinkedIn ile yapılmış bir başvuru varsa yeni kayıt açılmaz ve mevcut kayıt
    // DEĞİŞTİRİLMEZ: eskiden eşleşme üzerinden başkasının başvurusu güncellenebiliyordu.
    const duplicateChecks: Array<['whatsapp' | 'linkedin_url', string]> = [];
    if (whatsapp) duplicateChecks.push(['whatsapp', whatsapp]);
    if (linkedinUrl) duplicateChecks.push(['linkedin_url', linkedinUrl]);

    for (const [column, value] of duplicateChecks) {
      const { data: existing, error: existingError } = await supabase
        .from('founder_submissions')
        .select('id')
        .eq(column, value)
        .limit(1);
      if (existingError) throw existingError;
      if (Array.isArray(existing) && existing.length > 0) {
        return NextResponse.json({ ok: true, message: SUBMITTED_MESSAGE }, { status: 200 });
      }
    }

    const { error } = await supabase.from('founder_submissions').insert([
      {
        status: 'pending',
        full_name: fullName,
        project_name: projectName,
        ...(linkedinUrl ? { linkedin_url: linkedinUrl } : {}),
        ...(whatsapp ? { whatsapp } : {}),
        ...(phone ? { phone } : {}),
        ...(shortDescription ? { short_description: shortDescription } : {}),
      },
    ]);

    if (error) throw error;

    return NextResponse.json({ ok: true, message: SUBMITTED_MESSAGE }, { status: 201 });
  } catch (error) {
    return publicErrorResponse('founder-submissions POST', error, { message: 'Başvuru gönderilemedi.' });
  }
}
