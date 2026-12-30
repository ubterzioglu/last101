import 'server-only';

import { cookies } from 'next/headers';
import type { User } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/server';

/**
 * Sunucu tarafı oturum kontrolü: giriş gerektiren hesaplayıcılar anonim
 * ziyaretçiye açık tanıtım içeriği, oturum açmış kullanıcıya etkileşimli
 * aracı gösterir. Yalnızca bu kapıya ihtiyaç duyan sayfalar çağırır; anket
 * araçları statik (ISR) kalır ve kapıyı tarayıcıda uygular.
 *
 * `cookies()` her koşulda çağrılır; böylece bu yardımcıyı kullanan rotalar
 * asla statik önbelleğe alınmaz ve giriş yapmış kullanıcıya bayat anonim
 * içerik sunulmaz. Supabase oturum çerezi yoksa auth isteği atılmaz.
 *
 * Not: Bu bir yetki denetimi değildir. Kişisel hesaplama ve sonuç API'leri
 * kendi yetki kontrollerini yapmaya devam eder.
 */
export async function getToolUser(): Promise<User | null> {
  const cookieStore = await cookies();
  const hasSession = cookieStore
    .getAll()
    .some(({ name }) => name.startsWith('sb-') && name.includes('-auth-token'));
  if (!hasSession) return null;

  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    return data.user ?? null;
  } catch {
    return null;
  }
}
