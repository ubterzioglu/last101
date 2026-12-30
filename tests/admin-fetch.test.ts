import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AdminFetchError,
  SESSION_EXPIRED_NOTICE,
  adminFetch,
  buildLoginRedirect,
  formatRetryAfter,
  setAdminUnauthorizedHandler,
  translateAdminError,
} from '@/lib/admin/adminFetch';

function jsonResponse(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...headers } });
}

afterEach(() => {
  vi.unstubAllGlobals();
  setAdminUnauthorizedHandler(null);
});

describe('adminFetch', () => {
  it('runs the unauthorized handler and rejects with the Turkish expiry notice on 401', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse({ error: 'Unauthorized' }, 401)));
    const handler = vi.fn();
    setAdminUnauthorizedHandler(handler);

    const error = await adminFetch('/api/admin/summary').catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(AdminFetchError);
    expect(error).toMatchObject({ status: 401, message: SESSION_EXPIRED_NOTICE });
    expect(handler).toHaveBeenCalledWith({ url: '/api/admin/summary' });
  });

  it('skips the handler when asked (login and status checks)', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse({ error: 'Unauthorized' }, 401)));
    const handler = vi.fn();
    setAdminUnauthorizedHandler(handler);
    await expect(adminFetch('/api/admin/session', { skipAuthRedirect: true })).rejects.toMatchObject({ status: 401 });
    expect(handler).not.toHaveBeenCalled();
  });

  it('turns 429 Retry-After into Turkish text', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse({ error: 'Too many' }, 429, { 'Retry-After': '600' })));
    await expect(adminFetch('/api/x')).rejects.toMatchObject({
      status: 429,
      retryAfterSeconds: 600,
      message: 'Çok fazla deneme yapıldı. 10 dakika sonra tekrar dene.',
    });
  });

  it('reports network failures in Turkish', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => {
      throw new TypeError('Failed to fetch');
    }));
    await expect(adminFetch('/api/x')).rejects.toMatchObject({ status: 0 });
  });

  it('returns {} for 204 responses', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(null, { status: 204 })));
    await expect(adminFetch('/api/x', { method: 'DELETE' })).resolves.toEqual({});
  });
});

describe('translateAdminError', () => {
  it('maps known English API errors to Turkish and keeps Turkish ones', () => {
    expect(translateAdminError('Invalid JSON body', 400)).toBe('Geçersiz istek gövdesi.');
    expect(translateAdminError('category is required', 400)).toBe('Zorunlu bir alan eksik.');
    expect(translateAdminError('Haber bulunamadı.', 404)).toBe('Haber bulunamadı.');
    expect(translateAdminError('', 500)).toBe('Sunucu hatası. Lütfen tekrar dene.');
    expect(translateAdminError('HTTP 503', 503)).toBe('Servis şu an kullanılamıyor. Biraz sonra tekrar dene.');
  });
});

describe('formatRetryAfter', () => {
  it('uses seconds below a minute and rounds minutes up', () => {
    expect(formatRetryAfter(45)).toBe('Çok fazla deneme yapıldı. 45 saniye sonra tekrar dene.');
    expect(formatRetryAfter(61)).toBe('Çok fazla deneme yapıldı. 2 dakika sonra tekrar dene.');
    expect(formatRetryAfter(undefined)).toBe('Çok fazla deneme yapıldı. Biraz sonra tekrar dene.');
  });
});

describe('buildLoginRedirect', () => {
  it('keeps admin paths as next and refuses others', () => {
    expect(buildLoginRedirect('/admin/haberler?tab=kuyruk')).toBe('/admin?expired=1&next=%2Fadmin%2Fhaberler%3Ftab%3Dkuyruk');
    expect(buildLoginRedirect('https://evil.example/admin')).toBe('/admin?expired=1');
    expect(buildLoginRedirect('/admin/uyeler', { expired: false })).toBe('/admin?next=%2Fadmin%2Fuyeler');
    expect(buildLoginRedirect('/admin', { expired: false })).toBe('/admin');
  });
});
