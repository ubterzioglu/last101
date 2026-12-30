import 'server-only';

import { NextResponse } from 'next/server';
import { tryCreateServiceClient } from '@/lib/supabase/admin';
import { hashedClientIp } from '@/lib/security/client-ip';

export interface RateLimitRule {
  /** Short scope name, e.g. 'founder-submit'. */
  scope: string;
  /** Allowed hits per window. */
  max: number;
  windowSeconds: number;
}

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
}

// Fallback when the database limiter is unavailable. Per process only, so it
// is a safety net, not the primary control.
const memoryBuckets = new Map<string, { startedAt: number; hits: number }>();
const MEMORY_BUCKET_LIMIT = 10_000;

function hitMemory(key: string, rule: RateLimitRule): boolean {
  const now = Date.now();
  const windowMs = rule.windowSeconds * 1000;
  const bucket = memoryBuckets.get(key);
  if (!bucket || bucket.startedAt + windowMs < now) {
    if (memoryBuckets.size >= MEMORY_BUCKET_LIMIT) memoryBuckets.clear();
    memoryBuckets.set(key, { startedAt: now, hits: 1 });
    return true;
  }
  bucket.hits += 1;
  return bucket.hits <= rule.max;
}

/**
 * Counts one hit for the caller's hashed IP in the given scope. Backed by the
 * `public.rate_limit_hit` database function so the limit holds across
 * replicas and restarts; falls back to an in-memory counter.
 */
export async function hitRateLimit(headers: Headers, rule: RateLimitRule): Promise<RateLimitResult> {
  const key = `${rule.scope}:${hashedClientIp(headers)}`;
  const blocked = { allowed: false, retryAfterSeconds: rule.windowSeconds };

  const supabase = tryCreateServiceClient();
  if (supabase) {
    try {
      const { data, error } = await supabase.rpc('rate_limit_hit', {
        p_key: key,
        p_window_seconds: rule.windowSeconds,
        p_max: rule.max,
      });
      if (!error && typeof data === 'boolean') {
        return data ? { allowed: true, retryAfterSeconds: 0 } : blocked;
      }
      if (error) console.error('[rate-limit] database limiter unavailable:', error.message);
    } catch (error) {
      console.error('[rate-limit] database limiter failed:', error);
    }
  }

  return hitMemory(key, rule) ? { allowed: true, retryAfterSeconds: 0 } : blocked;
}

export function rateLimitedResponse(result: RateLimitResult): NextResponse {
  return NextResponse.json(
    { error: 'Çok fazla istek gönderdin. Lütfen biraz sonra tekrar dene.' },
    { status: 429, headers: { 'Retry-After': String(result.retryAfterSeconds) } }
  );
}

/** Convenience: returns a 429 response when the caller is over the limit, else null. */
export async function enforceRateLimit(headers: Headers, rule: RateLimitRule): Promise<NextResponse | null> {
  const result = await hitRateLimit(headers, rule);
  return result.allowed ? null : rateLimitedResponse(result);
}

/** Shared limits for public write endpoints. */
export const PUBLIC_WRITE_LIMITS = {
  founderSubmit: { scope: 'founder-submit', max: 5, windowSeconds: 3600 },
  founderVote: { scope: 'founder-vote', max: 20, windowSeconds: 3600 },
  discussionSubmit: { scope: 'devuser-dis-submit', max: 10, windowSeconds: 3600 },
  providerSubmit: { scope: 'provider-submit', max: 10, windowSeconds: 3600 },
  brokenLinkReport: { scope: 'broken-link-report', max: 20, windowSeconds: 3600 },
  eventRegister: { scope: 'event-register', max: 10, windowSeconds: 3600 },
  meetingAttendance: { scope: 'meeting-attendance', max: 10, windowSeconds: 3600 },
  questionnaireSubmit: { scope: 'tool-questionnaire', max: 60, windowSeconds: 3600 },
  devuserRegister: { scope: 'devuser-register', max: 5, windowSeconds: 3600 },
  cspReport: { scope: 'csp-report', max: 100, windowSeconds: 600 },
} satisfies Record<string, RateLimitRule>;
