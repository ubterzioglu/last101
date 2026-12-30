import crypto from 'crypto';
import type { NextRequest } from 'next/server';
import { verifyPasswordHash } from '@/lib/admin/cornerPasswords';
import { getClientIp } from '@/lib/admin/clientIp';
import { authorLoginLimiter } from '@/lib/admin/loginLimiters';
import { isSameOriginRequest } from '@/lib/admin/sameOrigin';
import {
  AUTHOR_SESSION_COOKIE,
  credentialFingerprint,
  getSessionSecret,
  signSessionToken,
  verifySessionToken,
} from '@/lib/admin/session';
import { tryCreateServiceClient } from '@/lib/supabase/admin';

export interface CornerAuthorIdentity {
  id: string;
  slug: string;
  display_name: string | null;
  is_active: boolean | null;
}

export interface CornerAuthorAuthResult {
  ok: boolean;
  reason: string;
  status: number;
  retryAfterSeconds?: number;
  author?: CornerAuthorIdentity;
}

export interface CornerAuthorLoginResult extends CornerAuthorAuthResult {
  token?: string;
}

/** Same message for an unknown slug, an inactive author and a wrong password (no enumeration). */
export const AUTHOR_AUTH_MESSAGES = {
  invalidCredentials: 'Yazar bağlantısı veya şifre hatalı.',
  unauthorized: 'Oturum bulunamadı veya süresi doldu. Lütfen tekrar giriş yap.',
  crossOrigin: 'İstek reddedildi: farklı bir siteden gönderildi.',
  rateLimited: 'Çok fazla hatalı giriş denemesi yapıldı. Lütfen daha sonra tekrar dene.',
  unavailable: 'Giriş şu anda doğrulanamıyor. Lütfen biraz sonra tekrar dene.',
} as const;

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
/** Used for PBKDF2 when the slug does not exist, so both failures take the same time. */
const DUMMY_SALT = 'almanya101-missing-author';
const DUMMY_HASH = '0'.repeat(64);

export function normalizeAuthorSlug(value: unknown): string {
  return String(value || '')
    .trim()
    .toLocaleLowerCase('tr-TR')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-')
    .slice(0, 80);
}

/**
 * Slugs that must never be handed to an author: every top-level URL segment
 * served by the app or public/ (tests/reserved-author-slugs.test.ts keeps the
 * app/ part in sync) plus planned/system names.
 */
export const RESERVED_AUTHOR_SLUGS = new Set([
  // Panels, API and auth
  'admin',
  'api',
  'auth',
  'giris',
  'authors',
  'devuser',
  'kose-giris',
  'kose-panel',
  // Blog and authorship (yazi-dizisi stays reserved for the legacy redirect)
  'blog',
  'yazar',
  'yazi-dizisi',
  'almanya101',
  'haberler',
  'rehber',
  // Public pages
  'yayin-ilkeleri',
  'hakkimizda',
  'iletisim',
  'topluluk',
  'belgeler',
  'software-hub',
  'tatil',
  'hizmet-rehberi',
  'is-ilanlari',
  'kariyer',
  'ekibimize-katil',
  'almanyada-yasam',
  'almanya-araclari',
  'yeniarachub',
  // Legal pages
  'impressum',
  'gizlilik-politikasi',
  'kullanim-sartlari',
  'kvkk-gdpr-ccpa',
  'cerez-politikasi',
  // Tools
  'maas-hesaplama',
  'vatandaslik-testi',
  'banka-secim',
  'sigorta-secim',
  'para-transferi',
  'vize-secim',
  'stepstone-karsilastirma',
  'almanya-maas-beklentisi',
  'almanya-yasam-tarzi-uyumu',
  'almanya-yolunu-sec',
  'almanyada-is-bulma-olasiligi',
  'almanyaya-hazir-misin',
  'hangi-sehir-sana-uygun',
  'ilk-90-gun-planlayici',
  'kariyer-ve-egitim-rotasi',
  'once-hangi-sorunu-cozmelisin',
  'topluluk-ve-danismanlik',
  // Static and metadata files / public directories
  'ai',
  'images',
  'article-old',
  'rehber-old',
  'feed.xml',
  'llms.txt',
  'robots.txt',
  'sitemap.xml',
  'icon.svg',
]);
export function isReservedAuthorSlug(slug: string) {
  return RESERVED_AUTHOR_SLUGS.has(slug);
}

export async function getSupabaseServiceClient() {
  return tryCreateServiceClient();
}

/**
 * Author login: IP + global rate limit, one author row by slug, PBKDF2 check. An unknown slug, an
 * inactive author and a wrong password all return the same 401 and all count as a failed attempt.
 * On success returns a signed `a101_author` token bound to the author id and password hash.
 */
export async function verifyCornerAuthorLogin(
  req: NextRequest,
  slugValue: unknown,
  passwordValue: unknown,
): Promise<CornerAuthorLoginResult> {
  if (!getSessionSecret()) return { ok: false, reason: AUTHOR_AUTH_MESSAGES.unavailable, status: 503 };

  const ip = getClientIp(req.headers);
  const decision = await authorLoginLimiter.check(ip);
  if (!decision.allowed) {
    return { ok: false, reason: AUTHOR_AUTH_MESSAGES.rateLimited, status: 429, retryAfterSeconds: decision.retryAfterSeconds };
  }

  const slug = normalizeAuthorSlug(slugValue);
  const password = String(passwordValue || '').slice(0, 512);
  const supabase = await getSupabaseServiceClient();
  if (!supabase) return { ok: false, reason: AUTHOR_AUTH_MESSAGES.unavailable, status: 503 };

  let row: Record<string, unknown> | null = null;
  if (slug) {
    const { data, error } = await supabase
      .from('corner_authors')
      .select('id, slug, display_name, is_active, password_hash, password_salt, hash_iterations')
      .eq('slug', slug)
      .maybeSingle();
    if (error) {
      console.error('[corner-author-auth] lookup failed:', error.message, error.code);
      return { ok: false, reason: AUTHOR_AUTH_MESSAGES.unavailable, status: 503 };
    }
    row = data as Record<string, unknown> | null;
  }

  const usable = Boolean(row) && row?.is_active !== false;
  const valid = verifyPasswordHash(
    password || 'x',
    String(row?.password_salt || DUMMY_SALT),
    String(row?.password_hash || DUMMY_HASH),
    Number(row?.hash_iterations || 0),
  );

  if (!usable || !valid || !password || !row) {
    await authorLoginLimiter.registerFailure(ip);
    return { ok: false, reason: AUTHOR_AUTH_MESSAGES.invalidCredentials, status: 401 };
  }

  await authorLoginLimiter.reset(ip);
  const author: CornerAuthorIdentity = {
    id: String(row.id),
    slug: String(row.slug),
    display_name: (row.display_name as string | null) ?? null,
    is_active: (row.is_active as boolean | null) ?? null,
  };
  const token = signSessionToken({
    kind: 'author',
    sub: author.id,
    slug: author.slug,
    pv: credentialFingerprint(String(row.password_hash || '')),
  });
  if (!token) return { ok: false, reason: AUTHOR_AUTH_MESSAGES.unavailable, status: 503 };
  return { ok: true, reason: '', status: 200, author, token };
}

/**
 * Checks the `a101_author` cookie: valid signature, unexpired, author still active, password not
 * changed since login, and (when given) the expected slug. Mutations must be same-origin.
 */
export async function isCornerAuthorAuthorized(req: NextRequest, expectedSlug?: unknown): Promise<CornerAuthorAuthResult> {
  const payload = verifySessionToken(req.cookies.get(AUTHOR_SESSION_COOKIE)?.value, 'author');
  if (!payload) return { ok: false, reason: AUTHOR_AUTH_MESSAGES.unauthorized, status: 401 };

  const slug = expectedSlug === undefined || expectedSlug === null || expectedSlug === '' ? '' : normalizeAuthorSlug(expectedSlug);
  if (slug && payload.slug !== slug) return { ok: false, reason: AUTHOR_AUTH_MESSAGES.unauthorized, status: 401 };

  if (!SAFE_METHODS.has(req.method.toUpperCase()) && !isSameOriginRequest(req)) {
    return { ok: false, reason: AUTHOR_AUTH_MESSAGES.crossOrigin, status: 403 };
  }

  const supabase = await getSupabaseServiceClient();
  if (!supabase) return { ok: false, reason: AUTHOR_AUTH_MESSAGES.unavailable, status: 503 };

  const { data, error } = await supabase
    .from('corner_authors')
    .select('id, slug, display_name, is_active, password_hash')
    .eq('id', payload.sub)
    .maybeSingle();
  if (error) {
    console.error('[corner-author-auth] session lookup failed:', error.message, error.code);
    return { ok: false, reason: AUTHOR_AUTH_MESSAGES.unavailable, status: 503 };
  }
  if (!data || data.is_active === false) return { ok: false, reason: AUTHOR_AUTH_MESSAGES.unauthorized, status: 401 };

  const currentPv = credentialFingerprint(String(data.password_hash || ''));
  const a = Buffer.from(currentPv);
  const b = Buffer.from(String(payload.pv || ''));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { ok: false, reason: AUTHOR_AUTH_MESSAGES.unauthorized, status: 401 };
  }

  return {
    ok: true,
    reason: '',
    status: 200,
    author: { id: data.id, slug: data.slug, display_name: data.display_name, is_active: data.is_active },
  };
}
