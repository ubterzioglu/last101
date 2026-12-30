/**
 * Redirect targets after login (`?next=`) and the login/register links that
 * carry them. Shared by /giris, /auth/callback, the header and the tool gates.
 */

const RESOLVE_BASE = 'https://almanya101.de';

/**
 * Backslashes ("/\evil.com" becomes "//evil.com" in browsers) and ASCII control
 * characters (tab/newline are stripped by URL parsers: "/%09/evil.com").
 */
function hasUnsafeCharacter(value: string): boolean {
  for (const char of value) {
    const code = char.charCodeAt(0);
    if (char === '\\' || code <= 0x1f || code === 0x7f) return true;
  }
  return false;
}

function safelyDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/**
 * Returns a same-origin path (pathname + search + hash) for a raw `next`
 * value, or '/' when the value could leave the site. The value is resolved
 * against the canonical origin with `new URL`, so protocol-relative and
 * absolute URLs are rejected by the origin check.
 */
export function safeNextPath(raw: string | null | undefined): string {
  if (typeof raw !== 'string') return '/';
  const value = raw.trim();
  if (!value.startsWith('/') || value.startsWith('//')) return '/';
  const decoded = safelyDecode(value);
  if (hasUnsafeCharacter(value) || hasUnsafeCharacter(decoded) || decoded.startsWith('//')) return '/';

  let url: URL;
  try {
    url = new URL(value, RESOLVE_BASE);
  } catch {
    return '/';
  }
  if (url.origin !== RESOLVE_BASE) return '/';

  const path = `${url.pathname}${url.search}${url.hash}`;
  return path.startsWith('//') ? '/' : path;
}

/** Query value for `next`; slashes stay readable ("/giris?next=/maas-hesaplama"). */
function encodeNext(path: string): string {
  return encodeURIComponent(path).replace(/%2F/gi, '/');
}

/** Login link that returns to `next` afterwards. */
export function buildLoginHref(next?: string): string {
  const target = next ? safeNextPath(next) : '/';
  return target === '/' ? '/giris' : `/giris?next=${encodeNext(target)}`;
}

/** Same page as login, opened on the "Kayıt Ol" tab. */
export function buildRegisterHref(next?: string): string {
  const target = next ? safeNextPath(next) : '/';
  return target === '/' ? '/giris?mod=kayit' : `/giris?mod=kayit&next=${encodeNext(target)}`;
}

export const REGISTER_HREF = buildRegisterHref();
