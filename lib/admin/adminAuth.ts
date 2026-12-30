import crypto from 'crypto';
import type { NextRequest } from 'next/server';
import { tryCreateServiceClient } from '@/lib/supabase/admin';
import { getClientIp } from '@/lib/admin/clientIp';
import { adminLoginLimiter } from '@/lib/admin/loginLimiters';
import {
  ADMIN_SESSION_COOKIE,
  credentialFingerprint,
  getSessionSecret,
  signSessionToken,
  verifySessionToken,
  type AdminScope,
  type SessionPayload,
} from '@/lib/admin/session';
import { isSameOriginRequest } from '@/lib/admin/sameOrigin';

const ADMIN_KEYS_TABLE = 'admin_api_keys';
const DEFAULT_KEY_HASH_ITERATIONS = 210000;
const DEFAULT_DB_KEY_LABEL = 'admin';
const SHARED_PASSWORD_ACTOR = 'admin';
const CORNER_PASSWORD_ACTOR = 'corner-admin';

export interface AdminAuthResult {
  ok: boolean;
  reason: string;
  status: number;
  retryAfterSeconds?: number;
  /**
   * Server-verified identity for the audit log: 'admin' for the shared password, `admin:<label>`
   * for an admin_api_keys row, 'corner-admin' for the legacy corner password.
   */
  actor?: string;
  scope?: AdminScope;
}

export type AdminAuthMode = 'simple' | 'database';

/** Turkish, user-facing failure reasons (the client shows them as is). */
export const ADMIN_AUTH_MESSAGES = {
  unauthorized: 'Oturum bulunamadı veya süresi doldu. Lütfen tekrar giriş yap.',
  forbidden: 'Bu işlem için yetkin yok.',
  crossOrigin: 'İstek reddedildi: farklı bir siteden gönderildi.',
  invalidCredentials: 'Kullanıcı adı veya şifre hatalı.',
  rateLimited: 'Çok fazla hatalı giriş denemesi yapıldı. Lütfen daha sonra tekrar dene.',
  notConfigured: 'Yönetici girişi sunucuda yapılandırılmamış.',
  checkFailed: 'Giriş şu anda doğrulanamıyor. Lütfen biraz sonra tekrar dene.',
} as const;

function normalizeEnvValue(value: string | undefined): string {
  const raw = String(value || '').trim();
  if (!raw) return '';
  if ((raw.startsWith('"') && raw.endsWith('"')) || (raw.startsWith("'") && raw.endsWith("'"))) {
    return raw.slice(1, -1).trim();
  }
  return raw;
}

function getSimpleModePassword(): string {
  return normalizeEnvValue(
    process.env.ADMIN_PANEL_PASSWORD || process.env.ADMIN_DASHBOARD_PASSWORD || process.env.ADMIN_KEY || '',
  );
}

function getCornerAdminPassword(): string {
  return normalizeEnvValue(process.env.CORNER_ADMIN_PASSWORD || '');
}

export function getAdminAuthMode(): AdminAuthMode {
  return getSimpleModePassword() ? 'simple' : 'database';
}

/** Constant-time comparison of two strings without leaking their lengths (compares SHA-256 digests). */
export function digestEquals(provided: string, expected: string): boolean {
  if (!provided || !expected) return false;
  const left = crypto.createHash('sha256').update(provided, 'utf8').digest();
  const right = crypto.createHash('sha256').update(expected, 'utf8').digest();
  return crypto.timingSafeEqual(left, right);
}

function pbkdf2Hex(value: string, salt: string, iterations: number): string {
  const safeIterations = Number.isFinite(iterations) && iterations > 1000 ? iterations : DEFAULT_KEY_HASH_ITERATIONS;
  return crypto.pbkdf2Sync(value, salt, safeIterations, 32, 'sha256').toString('hex');
}

function timingSafeEqualHex(leftHex: string, rightHex: string): boolean {
  if (!leftHex || !rightHex) return false;
  const left = Buffer.from(leftHex, 'hex');
  const right = Buffer.from(rightHex, 'hex');
  if (left.length !== right.length || left.length === 0) return false;
  return crypto.timingSafeEqual(left, right);
}

/** Admin session payload of the request cookie, or null. Does not check scope or origin. */
export function readAdminSession(req: NextRequest): SessionPayload | null {
  const payload = verifySessionToken(req.cookies.get(ADMIN_SESSION_COOKIE)?.value, 'admin');
  if (!payload) return null;

  // Shared-password sessions carry a fingerprint of that password and end when it changes.
  // (admin_api_keys sessions have none; they simply expire.)
  if (payload.pv) {
    const current = payload.scope === 'corner' ? getCornerAdminPassword() : getSimpleModePassword();
    if (!current || payload.pv !== credentialFingerprint(current)) return null;
  }
  return payload;
}

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Checks the `a101_admin` session cookie. Mutating requests (anything but GET/HEAD/OPTIONS) must
 * also come from this origin (Origin / Sec-Fetch-Site) as CSRF defence on top of SameSite=Strict.
 * `scopes` defaults to the full admin scope; corner routes also accept the 'corner' scope.
 */
export async function isAdminAuthorized(
  req: NextRequest,
  options: { scopes?: readonly AdminScope[] } = {},
): Promise<AdminAuthResult> {
  const payload = readAdminSession(req);
  if (!payload) return { ok: false, reason: ADMIN_AUTH_MESSAGES.unauthorized, status: 401 };

  const scope: AdminScope = payload.scope === 'corner' ? 'corner' : 'admin';
  const allowed = options.scopes ?? ['admin'];
  if (!allowed.includes(scope)) return { ok: false, reason: ADMIN_AUTH_MESSAGES.forbidden, status: 403 };

  if (!SAFE_METHODS.has(req.method.toUpperCase()) && !isSameOriginRequest(req)) {
    return { ok: false, reason: ADMIN_AUTH_MESSAGES.crossOrigin, status: 403 };
  }

  return { ok: true, reason: '', status: 200, actor: payload.sub, scope };
}

/** Corner (blog) admin routes: a full admin session or a corner-scoped session. */
export function isCornerAdminAuthorized(req: NextRequest): Promise<AdminAuthResult> {
  return isAdminAuthorized(req, { scopes: ['admin', 'corner'] });
}

/** Identity to write into audit records for a successful auth result. */
export function getAdminActor(auth: AdminAuthResult): string {
  return auth.actor || SHARED_PASSWORD_ACTOR;
}

export interface AdminLoginResult extends AdminAuthResult {
  token?: string;
}

interface VerifiedCredential {
  actor: string;
  scope: AdminScope;
  pv?: string;
}

type CredentialCheck =
  | { kind: 'ok'; credential: VerifiedCredential }
  | { kind: 'invalid' }
  | { kind: 'unavailable'; status: number; reason: string };

async function checkDatabaseKey(username: string, password: string): Promise<CredentialCheck> {
  const supabase = tryCreateServiceClient();
  if (!supabase) return { kind: 'unavailable', status: 503, reason: ADMIN_AUTH_MESSAGES.notConfigured };

  const label = (username || DEFAULT_DB_KEY_LABEL).trim().slice(0, 120);
  // One row by label: never loop over every key with a 210k-iteration PBKDF2 per row.
  const { data: row, error } = await supabase
    .from(ADMIN_KEYS_TABLE)
    .select('id, key_label, key_hash, key_salt, hash_iterations, is_active, expires_at')
    .eq('key_label', label)
    .maybeSingle();

  if (error) {
    console.error('[admin-auth] admin_api_keys lookup failed:', error.message, error.code);
    return { kind: 'unavailable', status: 503, reason: ADMIN_AUTH_MESSAGES.checkFailed };
  }

  const salt = String(row?.key_salt || '').trim();
  const expectedHash = String(row?.key_hash || '').trim().toLowerCase();
  const iterations = Number.parseInt(String(row?.hash_iterations || ''), 10);
  const expiresAt = row?.expires_at ? Date.parse(String(row.expires_at)) : NaN;
  const usable = Boolean(row) && row?.is_active !== false && !(Number.isFinite(expiresAt) && expiresAt <= Date.now());

  // Always run one PBKDF2 so a missing label and a wrong password take the same time.
  const computed = pbkdf2Hex(password, salt || 'almanya101-missing-key', iterations).toLowerCase();
  if (!usable || !salt || !expectedHash || !timingSafeEqualHex(computed, expectedHash)) return { kind: 'invalid' };

  if (row?.id) {
    await supabase.from(ADMIN_KEYS_TABLE).update({ last_used_at: new Date().toISOString() }).eq('id', row.id);
  }
  const keyLabel = String(row?.key_label || row?.id || label).trim();
  return { kind: 'ok', credential: { actor: `admin:${keyLabel}`.slice(0, 120), scope: 'admin' } };
}

async function checkCredentials(username: string, password: string): Promise<CredentialCheck> {
  const simplePassword = getSimpleModePassword();
  const cornerPassword = getCornerAdminPassword();

  if (simplePassword && digestEquals(password, simplePassword)) {
    return {
      kind: 'ok',
      credential: { actor: SHARED_PASSWORD_ACTOR, scope: 'admin', pv: credentialFingerprint(simplePassword) },
    };
  }

  // Legacy: CORNER_ADMIN_PASSWORD still opens the blog / corner admin, now through the same cookie.
  if (cornerPassword && digestEquals(password, cornerPassword)) {
    return {
      kind: 'ok',
      credential: { actor: CORNER_PASSWORD_ACTOR, scope: 'corner', pv: credentialFingerprint(cornerPassword) },
    };
  }

  if (simplePassword) return { kind: 'invalid' };
  return checkDatabaseKey(username, password);
}

/**
 * Login for `POST /api/admin/session`: rate limit (IP + global), credential check, signed token.
 * Only this path consumes login attempts.
 */
export async function verifyAdminLogin(
  req: NextRequest,
  input: { username?: string; password?: string },
): Promise<AdminLoginResult> {
  if (!getSessionSecret()) return { ok: false, reason: ADMIN_AUTH_MESSAGES.notConfigured, status: 503 };

  const ip = getClientIp(req.headers);
  const decision = await adminLoginLimiter.check(ip);
  if (!decision.allowed) {
    return { ok: false, reason: ADMIN_AUTH_MESSAGES.rateLimited, status: 429, retryAfterSeconds: decision.retryAfterSeconds };
  }

  const password = String(input.password || '').slice(0, 512);
  const username = String(input.username || '').trim().slice(0, 120);
  if (!password) {
    await adminLoginLimiter.registerFailure(ip);
    return { ok: false, reason: ADMIN_AUTH_MESSAGES.invalidCredentials, status: 401 };
  }

  const result = await checkCredentials(username, password);
  if (result.kind === 'unavailable') return { ok: false, reason: result.reason, status: result.status };
  if (result.kind === 'invalid') {
    await adminLoginLimiter.registerFailure(ip);
    return { ok: false, reason: ADMIN_AUTH_MESSAGES.invalidCredentials, status: 401 };
  }

  await adminLoginLimiter.reset(ip);
  const token = signSessionToken({
    kind: 'admin',
    sub: result.credential.actor,
    scope: result.credential.scope,
    ...(result.credential.pv ? { pv: result.credential.pv } : {}),
  });
  if (!token) return { ok: false, reason: ADMIN_AUTH_MESSAGES.notConfigured, status: 503 };

  return { ok: true, reason: '', status: 200, actor: result.credential.actor, scope: result.credential.scope, token };
}
