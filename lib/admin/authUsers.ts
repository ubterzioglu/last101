import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';

const AUTH_USER_CACHE_MS = 60 * 1000;
const MAX_AUTH_USERS = 10000;
const PER_PAGE = 1000;

let cache: { at: number; users: Record<string, unknown>[] } | null = null;

/**
 * Every Supabase auth user (up to 10k), cached in memory for a minute. GoTrue's admin API has
 * no search or count, so the members list and the dashboard summary share this one copy.
 */
export async function listAllAuthUsers(
  supabase: SupabaseClient,
  options: { fresh?: boolean } = {},
): Promise<Record<string, unknown>[]> {
  if (!options.fresh && cache && Date.now() - cache.at < AUTH_USER_CACHE_MS) return cache.users;

  const collected: Record<string, unknown>[] = [];
  for (let page = 1; collected.length < MAX_AUTH_USERS; page += 1) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: PER_PAGE });
    if (error) throw error;
    const users = (data?.users ?? []) as unknown as Record<string, unknown>[];
    collected.push(...users);
    if (users.length < PER_PAGE) break;
  }
  cache = { at: Date.now(), users: collected };
  return collected;
}

export function countCreatedSince(users: Record<string, unknown>[], sinceMs: number): number {
  return users.filter((user) => {
    const created = typeof user.created_at === 'string' ? Date.parse(user.created_at) : Number.NaN;
    return Number.isFinite(created) && created >= sinceMs;
  }).length;
}
