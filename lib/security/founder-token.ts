import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Per-founder vote link token. The admin panel puts it in the survey link it
 * sends to an approved founder; the vote and slot APIs require it, so knowing
 * a founder id alone is no longer enough to read or overwrite their vote.
 *
 * Deterministic HMAC, so no database column is needed. Fails closed when no
 * server secret is configured.
 */
function founderVoteSecret(): string | null {
  const base = process.env.FOUNDER_VOTE_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  return base ? `almanya101:founder-vote:v1:${base}` : null;
}

export function founderVoteToken(founderId: string): string | null {
  const secret = founderVoteSecret();
  if (!secret || !founderId) return null;
  return createHmac('sha256', secret).update(founderId).digest('base64url').slice(0, 32);
}

export function verifyFounderVoteToken(founderId: string, token: unknown): boolean {
  if (typeof token !== 'string' || token.length !== 32) return false;
  const expected = founderVoteToken(founderId);
  if (!expected) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(token);
  return a.length === b.length && timingSafeEqual(a, b);
}
