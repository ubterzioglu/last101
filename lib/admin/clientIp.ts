import crypto from 'crypto';

interface HeaderSource {
  get(name: string): string | null;
}

/**
 * Client IP for rate limiting and the audit log.
 *
 * Deployment assumption: exactly one trusted reverse proxy (Coolify's Traefik) sits in front of
 * the app. Traefik appends the address of the peer it accepted the connection from as the LAST
 * `X-Forwarded-For` entry; everything to its left is whatever the client sent and can be forged.
 * So the right-most entry is used, never the first. `X-Real-IP` (also set by Traefik) is the
 * fallback. If another proxy hop is added in front of Traefik, this must take the n-th entry from
 * the right instead.
 */
export function getClientIp(headers: HeaderSource): string {
  const forwardedFor = headers.get('x-forwarded-for');
  if (forwardedFor) {
    const entries = forwardedFor
      .split(',')
      .map((entry) => entry.trim())
      .filter(Boolean);
    const last = entries[entries.length - 1];
    if (last) return last.slice(0, 64);
  }
  const realIp = headers.get('x-real-ip')?.trim();
  if (realIp) return realIp.slice(0, 64);
  return 'unknown';
}

/** Salted SHA-256 of an IP, so raw addresses are never stored. */
export function hashIp(ip: string): string {
  const salt = String(process.env.IP_HASH_SALT || process.env.SUPABASE_SERVICE_ROLE_KEY || 'almanya101').trim();
  return crypto.createHash('sha256').update(`almanya101:ip:${salt}:${ip}`).digest('hex').slice(0, 32);
}
