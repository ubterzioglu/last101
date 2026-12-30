import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { tryCreateServiceClient } from '@/lib/supabase/admin';
import { stripPrivateColumns } from '@/lib/devuser/private-columns';

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}

export async function GET() {
  const service = tryCreateServiceClient();
  if (!service) {
    return NextResponse.json({ error: 'Service not configured' }, { status: 503 });
  }

  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    let { data: row } = await service
      .from('devuser')
      .select('*')
      .eq('user_id', user.id)
      .limit(1)
      .maybeSingle();

    // Eski (hesapsız) kayıtlar e-posta eşleşmesiyle sahiplenilebilir; ama yalnızca e-postası
    // doğrulanmış bir oturum ve henüz kimseye bağlanmamış bir kayıt için. Aksi halde başkasının
    // e-postasıyla açılan bir hesap o kişinin profilini devralabilirdi.
    const email = (user.email ?? '').toLowerCase();
    if (!row && email && user.email_confirmed_at) {
      const { data: claimed } = await service
        .from('devuser')
        .update({ user_id: user.id, login_email: email })
        .eq('login_email', email)
        .is('user_id', null)
        .select('*')
        .maybeSingle();
      row = claimed ?? null;
    }

    if (!row) {
      return NextResponse.json({ error: 'Profile not found. Lütfen önce kayıt formunu doldurun.' }, { status: 404 });
    }

    return NextResponse.json({ data: stripPrivateColumns(row as Record<string, unknown>) });
  } catch (err) {
    console.error('devuser-me failed:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
