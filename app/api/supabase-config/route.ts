// Supabase Config API: tarayıcıdaki DevUser istemcisine herkese açık (anon/publishable) ayarları verir.
// Değerler yalnızca ortam değişkenlerinden okunur; koda gömülü anahtar yoktur.
import { NextResponse } from 'next/server';

const PUBLIC_KEY_ENV_NAMES = [
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  'SUPABASE_ANON_KEY',
  'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY',
  'SUPABASE_PUBLISHABLE_KEY',
] as const;

function firstEnv(names: readonly string[]): string | null {
  for (const name of names) {
    const value = String(process.env[name] ?? '').trim();
    if (value) return value;
  }
  return null;
}

export async function GET() {
  const headers = new Headers({
    'Cache-Control': 'no-store, no-cache, must-revalidate',
    Pragma: 'no-cache',
  });

  const supabaseUrl = firstEnv(['NEXT_PUBLIC_SUPABASE_URL', 'SUPABASE_URL']);
  const supabaseAnonKey = firstEnv(PUBLIC_KEY_ENV_NAMES);

  if (!supabaseUrl || !supabaseAnonKey) {
    return NextResponse.json({ error: 'Configuration missing' }, { status: 500, headers });
  }

  return NextResponse.json({ url: supabaseUrl, anonKey: supabaseAnonKey }, { headers });
}
