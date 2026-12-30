import { NextResponse } from 'next/server';
import { withAdmin } from '@/lib/admin/withAuth';
import { adminErrorResponse, serviceNotConfiguredResponse } from '@/lib/admin/errors';
import { tryCreateServiceClient } from '@/lib/supabase/admin';
import type { SupabaseClient } from '@supabase/supabase-js';

const CATEGORY_TABLE: Record<string, { participants: string; bracket: string }> = {
  tavla: { participants: 'tavla_participants', bracket: 'tavla_bracket' },
  typing: { participants: 'typing_participants', bracket: 'typing_bracket' },
  vct: { participants: 'vct_participants', bracket: '' },
  promote: { participants: 'promote_participants', bracket: '' },
  cvopt: { participants: 'cvopt_participants', bracket: '' },
};

function normalizeCategory(value: unknown): string {
  const rawValue = Array.isArray(value) ? value[0] : value;
  const category = String(rawValue || '').trim().toLowerCase();
  if (!category || category === 'all') return 'all';
  return Object.prototype.hasOwnProperty.call(CATEGORY_TABLE, category) ? category : '';
}

async function loadParticipants(supabase: SupabaseClient, tableName: string): Promise<unknown[]> {
  const result = await supabase
    .from(tableName)
    .select('*')
    .order('created_at', { ascending: false });
  if (result.error) throw result.error;
  return Array.isArray(result.data) ? result.data : [];
}

async function loadBracket(supabase: SupabaseClient, tableName: string): Promise<unknown[]> {
  const result = await supabase
    .from(tableName)
    .select('*')
    .order('slot_index', { ascending: true });
  if (result.error) throw result.error;
  return Array.isArray(result.data) ? result.data : [];
}

async function loadCategoryPayload(supabase: SupabaseClient, category: string): Promise<Record<string, unknown>> {
  const tableConfig = CATEGORY_TABLE[category];
  const participants = await loadParticipants(supabase, tableConfig.participants);
  if (!tableConfig.bracket) {
    return { participants };
  }
  const bracket = await loadBracket(supabase, tableConfig.bracket);
  return { participants, bracket };
}

export const GET = withAdmin(async (request) => {
  const category = normalizeCategory(request.nextUrl.searchParams.get('category'));
  if (!category) return NextResponse.json({ error: 'category is invalid' }, { status: 400 });

  const supabase = tryCreateServiceClient();
  if (!supabase) return serviceNotConfiguredResponse();

  try {
    if (category === 'all') {
      const categories = Object.keys(CATEGORY_TABLE);
      const entries = await Promise.all(
        categories.map(async (item) => {
          const payload = await loadCategoryPayload(supabase, item);
          return [item, payload];
        })
      );
      return NextResponse.json({ ok: true, data: Object.fromEntries(entries) });
    }

    const payload = await loadCategoryPayload(supabase, category);
    return NextResponse.json({ ok: true, data: payload });
  } catch (error) {
    return adminErrorResponse(error, 'participant-admin-list');
  }
});

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}
