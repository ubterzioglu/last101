import { NextResponse } from 'next/server';
import { withAdmin } from '@/lib/admin/withAuth';
import { adminErrorResponse, serviceNotConfiguredResponse } from '@/lib/admin/errors';
import { tryCreateServiceClient } from '@/lib/supabase/admin';

/** Typed confirmation the client must send (`?confirm=SIFIRLA`) for this bulk wipe. */
const CONFIRMATION_WORD = 'SIFIRLA';

export const DELETE = withAdmin(async (request, _context, auth) => {
  if (request.nextUrl.searchParams.get('confirm') !== CONFIRMATION_WORD) {
    return NextResponse.json({ error: `Onay için "${CONFIRMATION_WORD}" yazılmalı.` }, { status: 400 });
  }

  const supabase = tryCreateServiceClient();
  if (!supabase) return serviceNotConfiguredResponse();

  try {
    const { error, count } = await supabase
      .from('meeting_attendance')
      .delete({ count: 'exact' })
      .not('id', 'is', null);
    if (error) throw error;

    await auth.audit({ action: 'reset', entityType: 'meeting_attendance', details: { deleted: count ?? 0 } });
    return NextResponse.json({ ok: true, deleted: count ?? 0 });
  } catch (error) {
    return adminErrorResponse(error, 'meeting-attendance-reset');
  }
});
