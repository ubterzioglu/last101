/**
 * The one fetch helper for admin client code. Sends the HttpOnly session cookie (same-origin),
 * encodes JSON bodies, and turns failures into an `AdminFetchError` with a Turkish message:
 * - 401: the session is gone. The unauthorized handler runs (default: go to the login page with
 *   `next` and `expired=1`), then the call rejects.
 * - 429: the message says when to retry, from `Retry-After`.
 * - other errors: the API's `error` text, with known English messages translated.
 */

export const SESSION_EXPIRED_NOTICE = 'Oturumun sona erdi, lütfen tekrar giriş yap.';
export const FORBIDDEN_NOTICE = 'Bu işlem için yetkin yok.';
export const NETWORK_ERROR_NOTICE = 'Sunucuya ulaşılamadı. Bağlantını kontrol edip tekrar dene.';

export class AdminFetchError extends Error {
  readonly status: number;
  readonly retryAfterSeconds?: number;

  constructor(message: string, status: number, retryAfterSeconds?: number) {
    super(message);
    this.name = 'AdminFetchError';
    this.status = status;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

const EXACT_TRANSLATIONS: Record<string, string> = {
  unauthorized: SESSION_EXPIRED_NOTICE,
  forbidden: FORBIDDEN_NOTICE,
  'not found': 'Kayıt bulunamadı.',
  'invalid json body': 'Geçersiz istek gövdesi.',
  'invalid json': 'Geçersiz istek gövdesi.',
  'service not configured': 'Sunucu yapılandırması eksik. Yöneticiye haber ver.',
  'method not allowed': 'Bu işlem desteklenmiyor.',
  'unsupported action': 'Geçersiz işlem.',
  'no valid fields to update': 'Güncellenecek alan yok.',
  'list failed': 'Liste yüklenemedi.',
  'failed to fetch records': 'Kayıtlar yüklenemedi.',
  'failed to fetch': NETWORK_ERROR_NOTICE,
  'remove failed': 'Kaldırma başarısız oldu.',
  'clear failed': 'Temizleme başarısız oldu.',
  'slot not found': 'Slot bulunamadı.',
  'slot is already occupied': 'Bu slot zaten dolu.',
  'bracket is full': 'Eşleşme tablosu dolu.',
  'participant not found': 'Katılımcı bulunamadı.',
  'participant is not approved': 'Katılımcı henüz onaylanmamış.',
  'participant is already in bracket': 'Katılımcı zaten eşleşme tablosunda.',
  'internal server error': 'Sunucu hatası. Lütfen tekrar dene.',
};

const PATTERN_TRANSLATIONS: ReadonlyArray<[RegExp, string]> = [
  [/\bis required$/i, 'Zorunlu bir alan eksik.'],
  [/\bis invalid\b/i, 'Geçersiz değer gönderildi.'],
  [/^http \d{3}$/i, ''],
];

const STATUS_FALLBACKS: Record<number, string> = {
  400: 'İstek geçersiz.',
  403: FORBIDDEN_NOTICE,
  404: 'Kayıt bulunamadı.',
  409: 'Kayıt başka bir işlemle çakışıyor.',
  413: 'Dosya çok büyük.',
  415: 'Bu dosya türü desteklenmiyor.',
  500: 'Sunucu hatası. Lütfen tekrar dene.',
  502: 'Sunucu şu an yanıt vermiyor. Biraz sonra tekrar dene.',
  503: 'Servis şu an kullanılamıyor. Biraz sonra tekrar dene.',
};

/** Turkish text for an API error message (unknown messages pass through unchanged). */
export function translateAdminError(message: string | null | undefined, status = 0): string {
  const text = String(message ?? '').trim();
  const fallback = STATUS_FALLBACKS[status] ?? (status >= 500 ? STATUS_FALLBACKS[500] : 'İşlem başarısız oldu.');
  if (!text) return fallback;
  const exact = EXACT_TRANSLATIONS[text.toLowerCase()];
  if (exact) return exact;
  for (const [pattern, translation] of PATTERN_TRANSLATIONS) {
    if (pattern.test(text)) return translation || fallback;
  }
  return text;
}

/** "Çok fazla deneme yapıldı. 12 dakika sonra tekrar dene." */
export function formatRetryAfter(seconds: number | undefined): string {
  if (!seconds || !Number.isFinite(seconds) || seconds <= 0) {
    return 'Çok fazla deneme yapıldı. Biraz sonra tekrar dene.';
  }
  if (seconds < 60) return `Çok fazla deneme yapıldı. ${Math.ceil(seconds)} saniye sonra tekrar dene.`;
  return `Çok fazla deneme yapıldı. ${Math.ceil(seconds / 60)} dakika sonra tekrar dene.`;
}

function parseRetryAfter(value: string | null): number | undefined {
  if (!value) return undefined;
  const seconds = Number(value);
  if (Number.isFinite(seconds)) return seconds;
  const date = Date.parse(value);
  return Number.isFinite(date) ? Math.max(0, Math.round((date - Date.now()) / 1000)) : undefined;
}

export type UnauthorizedHandler = (context: { url: string }) => void;

/** Login URL that brings the admin back to `current` after signing in again. */
export function buildLoginRedirect(current: string, options: { expired?: boolean } = {}): string {
  const safe = current.startsWith('/admin') ? current : '/admin';
  const params = new URLSearchParams();
  if (options.expired ?? true) params.set('expired', '1');
  if (safe !== '/admin') params.set('next', safe);
  const search = params.toString();
  return search ? `/admin?${search}` : '/admin';
}

const defaultUnauthorizedHandler: UnauthorizedHandler = () => {
  if (typeof window === 'undefined') return;
  const { pathname, search } = window.location;
  // The /admin page shows the login form itself; the shell handles that case.
  if (pathname === '/admin') return;
  window.location.assign(buildLoginRedirect(`${pathname}${search}`));
};

let unauthorizedHandler: UnauthorizedHandler = defaultUnauthorizedHandler;

/** Lets the admin shell swap the redirect (e.g. to clear its session state first). */
export function setAdminUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  unauthorizedHandler = handler ?? defaultUnauthorizedHandler;
}

export interface AdminFetchInit extends Omit<RequestInit, 'body'> {
  /** Plain objects and arrays are sent as JSON; FormData, Blob and strings as they are. */
  body?: unknown;
  /** Do not run the unauthorized handler on 401 (login and status checks). */
  skipAuthRedirect?: boolean;
}

function encodeBody(body: unknown, headers: Headers): BodyInit | undefined {
  if (body === undefined || body === null) return undefined;
  if (typeof FormData !== 'undefined' && body instanceof FormData) return body;
  if (typeof Blob !== 'undefined' && body instanceof Blob) return body;
  if (typeof body === 'string') return body;
  if (!headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  return JSON.stringify(body);
}

/** Raw response for 2xx; throws `AdminFetchError` otherwise (see module comment). */
export async function adminFetchResponse(url: string, init: AdminFetchInit = {}): Promise<Response> {
  const { body, skipAuthRedirect, headers: initHeaders, ...rest } = init;
  const headers = new Headers(initHeaders);
  if (!headers.has('Accept')) headers.set('Accept', 'application/json');

  let response: Response;
  try {
    response = await fetch(url, {
      credentials: 'same-origin',
      cache: 'no-store',
      ...rest,
      headers,
      body: encodeBody(body, headers),
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new AdminFetchError(NETWORK_ERROR_NOTICE, 0);
  }

  if (response.ok) return response;

  if (response.status === 401) {
    if (!skipAuthRedirect) unauthorizedHandler({ url });
    throw new AdminFetchError(SESSION_EXPIRED_NOTICE, 401);
  }

  const payload = (await response.json().catch(() => null)) as { error?: unknown; message?: unknown } | null;

  if (response.status === 429) {
    const retryAfter = parseRetryAfter(response.headers.get('Retry-After'));
    throw new AdminFetchError(formatRetryAfter(retryAfter), 429, retryAfter);
  }

  const raw = typeof payload?.error === 'string' ? payload.error : typeof payload?.message === 'string' ? payload.message : '';
  throw new AdminFetchError(translateAdminError(raw, response.status), response.status);
}

/** JSON body of a 2xx response (`{}` when empty); throws `AdminFetchError` otherwise. */
export async function adminFetch<T = unknown>(url: string, init: AdminFetchInit = {}): Promise<T> {
  const response = await adminFetchResponse(url, init);
  if (response.status === 204) return {} as T;
  return (await response.json().catch(() => ({}))) as T;
}

/** True for the error thrown when a request was aborted (superseded search, unmount). */
export function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError';
}

/** Message to show for any caught value. */
export function adminErrorMessage(error: unknown, fallback = 'İşlem başarısız oldu.'): string {
  if (error instanceof AdminFetchError) return error.message;
  if (error instanceof Error && error.message) return translateAdminError(error.message);
  return fallback;
}

/** Saves a CSV or other file response as a download. */
export async function adminDownload(url: string, fallbackName: string): Promise<void> {
  const response = await adminFetchResponse(url, { headers: { Accept: 'text/csv,*/*' } });
  const blob = await response.blob();
  const disposition = response.headers.get('Content-Disposition') || '';
  const match = /filename="?([^";]+)"?/i.exec(disposition);
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = match?.[1] || fallbackName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
