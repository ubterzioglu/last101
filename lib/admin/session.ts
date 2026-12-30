import crypto from 'crypto';

/**
 * Signed, HttpOnly session cookies for the admin panel (`a101_admin`) and the corner author
 * panel (`a101_author`). The token is `base64url(payload).base64url(HMAC-SHA256)`; it carries no
 * secret, only who is signed in and until when. Pure helpers: no Next.js or Supabase imports, so
 * they are unit-testable and usable from any route.
 */

export const ADMIN_SESSION_COOKIE = 'a101_admin';
export const AUTHOR_SESSION_COOKIE = 'a101_author';

/** Both sessions last 8 hours; there is no sliding renewal. */
export const SESSION_TTL_SECONDS = 8 * 60 * 60;

/** Allowed clock skew for `iat` in the future. */
const MAX_FUTURE_SKEW_SECONDS = 60;

export type SessionKind = 'admin' | 'author';

/** `admin`: the whole panel. `corner`: only the blog / corner admin (legacy CORNER_ADMIN_PASSWORD). */
export type AdminScope = 'admin' | 'corner';

export interface SessionPayload {
  v: 1;
  kind: SessionKind;
  /** Admin: actor label for the audit log. Author: corner_authors.id. */
  sub: string;
  scope?: AdminScope;
  /** Author slug, only for author sessions. */
  slug?: string;
  /** Credential fingerprint; a changed password invalidates older sessions. */
  pv?: string;
  /** Issued at, seconds since epoch. */
  iat: number;
  /** Expires at, seconds since epoch. */
  exp: number;
}

export type SessionClaims = Omit<SessionPayload, 'v' | 'iat' | 'exp'>;

function normalizeEnvValue(value: string | undefined): string {
  const raw = String(value ?? '').trim();
  const quoted = (raw.startsWith('"') && raw.endsWith('"')) || (raw.startsWith("'") && raw.endsWith("'"));
  return quoted ? raw.slice(1, -1).trim() : raw;
}

function sha256(value: string): Buffer {
  return crypto.createHash('sha256').update(value, 'utf8').digest();
}

/**
 * Signing secret: `ADMIN_SESSION_SECRET` when set, otherwise derived from the Supabase service
 * role key with a fixed context string, so a deploy works without a new env var. Rotating either
 * value signs every session out. Returns null when neither is configured (sessions fail closed).
 */
export function getSessionSecret(env: NodeJS.ProcessEnv = process.env): Buffer | null {
  const explicit = normalizeEnvValue(env.ADMIN_SESSION_SECRET);
  if (explicit) return sha256(`almanya101:admin-session:explicit:v1:${explicit}`);

  const serviceKey =
    normalizeEnvValue(env.SUPABASE_SERVICE_ROLE_KEY) ||
    normalizeEnvValue(env.SUPABASE_SERVICE_KEY) ||
    normalizeEnvValue(env.SUPABASE_SECRET_KEY);
  if (!serviceKey) return null;
  return sha256(`almanya101:admin-session:derived:v1:${serviceKey}`);
}

/** Separate HMAC key per session kind, so an author token can never pass as an admin token. */
function kindKey(secret: Buffer, kind: SessionKind): Buffer {
  return crypto.createHmac('sha256', secret).update(`kind:${kind}`).digest();
}

function sign(part: string, key: Buffer): string {
  return crypto.createHmac('sha256', key).update(part).digest('base64url');
}

/**
 * Short fingerprint of a credential (env password or stored hash). Stored in the token and
 * compared on every request, so changing the password ends existing sessions.
 */
export function credentialFingerprint(value: string, secret: Buffer | null = getSessionSecret()): string {
  if (!value || !secret) return '';
  return crypto.createHmac('sha256', secret).update(`pv:${value}`).digest('base64url').slice(0, 22);
}

export function signSessionToken(
  claims: SessionClaims,
  options: { ttlSeconds?: number; now?: number; secret?: Buffer | null } = {},
): string | null {
  const secret = options.secret === undefined ? getSessionSecret() : options.secret;
  if (!secret || !claims.sub) return null;

  const issuedAt = Math.floor((options.now ?? Date.now()) / 1000);
  const payload: SessionPayload = {
    v: 1,
    ...claims,
    iat: issuedAt,
    exp: issuedAt + (options.ttlSeconds ?? SESSION_TTL_SECONDS),
  };
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  return `${body}.${sign(body, kindKey(secret, claims.kind))}`;
}

function safeEqual(left: string, right: string): boolean {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/** Returns the payload of a valid, unexpired token of the expected kind; otherwise null. */
export function verifySessionToken(
  token: string | null | undefined,
  expectedKind: SessionKind,
  options: { now?: number; secret?: Buffer | null } = {},
): SessionPayload | null {
  if (!token || token.length > 4096) return null;
  const secret = options.secret === undefined ? getSessionSecret() : options.secret;
  if (!secret) return null;

  const dot = token.indexOf('.');
  if (dot <= 0 || dot !== token.lastIndexOf('.')) return null;
  const body = token.slice(0, dot);
  const signature = token.slice(dot + 1);
  if (!safeEqual(signature, sign(body, kindKey(secret, expectedKind)))) return null;

  let payload: SessionPayload;
  try {
    payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as SessionPayload;
  } catch {
    return null;
  }

  const nowSeconds = Math.floor((options.now ?? Date.now()) / 1000);
  if (payload?.v !== 1 || payload.kind !== expectedKind || typeof payload.sub !== 'string' || !payload.sub) return null;
  if (!Number.isFinite(payload.exp) || payload.exp <= nowSeconds) return null;
  if (!Number.isFinite(payload.iat) || payload.iat > nowSeconds + MAX_FUTURE_SKEW_SECONDS) return null;
  return payload;
}

export interface SessionCookieOptions {
  httpOnly: true;
  secure: boolean;
  sameSite: 'strict';
  path: '/';
  maxAge: number;
}

/** HttpOnly, SameSite=Strict, Path=/, Secure in production. `maxAge: 0` clears the cookie. */
export function sessionCookieOptions(maxAge: number = SESSION_TTL_SECONDS): SessionCookieOptions {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge,
  };
}
