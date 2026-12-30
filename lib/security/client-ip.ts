import 'server-only';

import { createHmac } from 'node:crypto';

/** Anything with a `get(name)` header lookup: `Headers`, `NextRequest['headers']`, test doubles. */
export interface HeaderSource {
  get(name: string): string | null;
}

/**
 * Client IP as seen by the reverse proxy.
 *
 * Production runs behind a single Traefik hop (Coolify). Traefik appends the
 * address it accepted the connection from to `X-Forwarded-For`, so the
 * right-most entry is the only one a client cannot forge. Earlier entries are
 * whatever the client sent and must not be trusted.
 */
export function getClientIp(headers: HeaderSource): string {
  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) {
    const parts = forwarded
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean);
    const last = parts[parts.length - 1];
    if (last) return last.slice(0, 64);
  }
  const realIp = headers.get('x-real-ip')?.trim();
  return realIp ? realIp.slice(0, 64) : 'unknown';
}

function ipHashKey(): string {
  const salt = process.env.IP_HASH_SALT || process.env.SUPABASE_SERVICE_ROLE_KEY || 'almanya101-local-dev';
  return `almanya101:ip-hash:v1:${salt}`;
}

/** Keyed, one-way IP fingerprint for abuse checks. Never store raw IPs. */
export function hashIp(ip: string): string {
  return createHmac('sha256', ipHashKey()).update(ip).digest('hex').slice(0, 32);
}

export function hashedClientIp(headers: HeaderSource): string {
  return hashIp(getClientIp(headers));
}
