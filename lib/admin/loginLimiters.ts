import 'server-only';

import type { SupabaseClient } from '@supabase/supabase-js';
import { tryCreateServiceClient } from '@/lib/supabase/admin';
import { hashIp } from '@/lib/admin/clientIp';
import {
  LoginRateLimiter,
  MemoryAttemptStore,
  ResilientAttemptStore,
  type AttemptBucket,
  type AttemptStore,
} from '@/lib/admin/rateLimit';

const ATTEMPTS_TABLE = 'admin_auth_attempts';

/** Persists login attempt counters in `admin_auth_attempts` (migration 20261230100100). */
class DbAttemptStore implements AttemptStore {
  private client(): SupabaseClient {
    const client = tryCreateServiceClient();
    if (!client) throw new Error('Service not configured');
    return client;
  }

  async get(key: string): Promise<AttemptBucket | null> {
    const { data, error } = await this.client()
      .from(ATTEMPTS_TABLE)
      .select('attempts, window_started_at, blocked_until')
      .eq('key', key)
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
    return {
      attempts: Number(data.attempts || 0),
      windowStartedAt: Date.parse(String(data.window_started_at)) || 0,
      blockedUntil: data.blocked_until ? Date.parse(String(data.blocked_until)) || 0 : 0,
    };
  }

  async set(key: string, bucket: AttemptBucket): Promise<void> {
    const { error } = await this.client()
      .from(ATTEMPTS_TABLE)
      .upsert(
        {
          key,
          attempts: bucket.attempts,
          window_started_at: new Date(bucket.windowStartedAt).toISOString(),
          blocked_until: bucket.blockedUntil ? new Date(bucket.blockedUntil).toISOString() : null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'key' },
      );
    if (error) throw error;
  }

  async delete(key: string): Promise<void> {
    const { error } = await this.client().from(ATTEMPTS_TABLE).delete().eq('key', key);
    if (error) throw error;
  }
}

const sharedStore = new ResilientAttemptStore(new DbAttemptStore(), new MemoryAttemptStore());

/** Admin panel login (`POST /api/admin/session`). */
export const adminLoginLimiter = new LoginRateLimiter('admin', sharedStore, undefined, hashIp);

/** Corner author login (`POST /api/corner-author-verify`). */
export const authorLoginLimiter = new LoginRateLimiter('author', sharedStore, undefined, hashIp);
