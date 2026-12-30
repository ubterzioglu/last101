// DevUser List API - Onaylı kullanıcıları listeler
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { publicErrorResponse } from '@/lib/api/public-error';

// Yalnızca kendi sitemizden çağrılır; başka origin'lere CORS izni verilmez.
const DEFAULT_LIMIT = 200;
const MAX_LIMIT = 1000;

function parseLimit(raw: string | null): number {
  const parsed = Number.parseInt(raw ?? '', 10);
  if (!Number.isFinite(parsed) || parsed <= 0) return DEFAULT_LIMIT;
  return Math.min(parsed, MAX_LIMIT);
}

const PUBLIC_SELECT = [
  'id', 'ad_soyad', 'sehir', 'rol', 'deneyim_seviye', 'aktif_kod',
  'guclu_alanlar', 'programlama_dilleri', 'framework_platformlar',
  'devops_cloud', 'ilgi_konular', 'ogrenmek_istenen', 'is_arama_durumu',
  'freelance_aciklik', 'katilma_amaci', 'isbirligi_turu',
  'profesyonel_destek_verebilir', 'profesyonel_destek_almak',
  'linkedin_url', 'whatsapp_tel', 'iletisim_izni', 'created_at',
].join(',');

/** Listede kullanılan alanlar; diğer seçili kolonlar olduğu gibi geçer. */
interface DevUserRow {
  [column: string]: unknown;
  ad_soyad?: string | null;
  sehir?: string | null;
  rol?: string | null;
  deneyim_seviye?: string | null;
  guclu_alanlar?: string[] | null;
  programlama_dilleri?: string[] | null;
  framework_platformlar?: string[] | null;
  iletisim_izni?: boolean | null;
  linkedin_url?: string | null;
  whatsapp_tel?: string | null;
}

function sanitizeUserRows(rows: DevUserRow[] = []) {
  return rows.map((user) => ({
    ...user,
    linkedin_url: user?.iletisim_izni ? user?.linkedin_url : null,
    whatsapp_tel: user?.iletisim_izni ? user?.whatsapp_tel : null,
  }));
}

function keywordMatch(user: DevUserRow, keyword: string): boolean {
  if (!keyword) return true;
  const haystack = [
    user.ad_soyad, user.sehir, user.rol, user.deneyim_seviye,
    ...(user.guclu_alanlar || []),
    ...(user.programlama_dilleri || []),
    ...(user.framework_platformlar || []),
  ].join(' ').toLowerCase();
  return keyword.split(/[\s,]+/).every((token) => haystack.includes(token.trim()));
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { searchParams } = new URL(request.url);
    const limit = parseLimit(searchParams.get('limit'));
    const keyword = searchParams.get('q')?.trim().toLowerCase() || '';
    
    // devuser_public view'ı aratilabilir + approved filtresini ve WhatsApp'ın iletişim iznine bağlı
    // maskelenmesini veritabanında uygular; anon'un devuser tablosunu doğrudan okuması gerekmez.
    const { data: rows, error } = await supabase
      .from('devuser_public')
      .select(PUBLIC_SELECT)
      .order('created_at', { ascending: false })
      .limit(limit)
      // PUBLIC_SELECT çalışma anında birleştirildiği için supabase-js satır tipini çıkaramıyor.
      .overrideTypes<DevUserRow[], { merge: false }>();

    if (error) {
      return publicErrorResponse('devuser/list', error, { message: 'Üye listesi yüklenemedi.' });
    }
    
    const sanitized = sanitizeUserRows(rows || []);
    const filtered = keyword ? sanitized.filter((row) => keywordMatch(row, keyword)) : sanitized;
    
    return NextResponse.json({ data: filtered });
  } catch (error) {
    return publicErrorResponse('devuser/list', error, { message: 'Üye listesi yüklenemedi.' });
  }
}
