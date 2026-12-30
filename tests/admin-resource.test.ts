import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildAdminListUrl, fetchAdminList, getErrorMessage, postAdminAction } from '@/lib/admin/adminResource';
import { AdminFetchError, setAdminUnauthorizedHandler } from '@/lib/admin/adminFetch';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

function mockFetch(response: Response) {
  const fetchMock = vi.fn<typeof fetch>(async () => response);
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
  setAdminUnauthorizedHandler(null);
});

describe('buildAdminListUrl', () => {
  it('returns the URL unchanged without a query', () => {
    expect(buildAdminListUrl('/api/reports')).toBe('/api/reports');
  });

  it('trims values and drops the ? when nothing is left', () => {
    expect(buildAdminListUrl('/api/reports', { search: '  kırık link ' })).toBe('/api/reports?search=k%C4%B1r%C4%B1k+link');
    expect(buildAdminListUrl('/api/reports', { search: '   ' })).toBe('/api/reports');
  });

  it('keeps the given order, drops missing values and accepts numbers', () => {
    expect(buildAdminListUrl('/api/agencies', { status: 'active', type: undefined, search: 'a&b', q: null, page: 2 })).toBe(
      '/api/agencies?status=active&search=a%26b&page=2',
    );
  });

  it('appends to an URL that already has a query', () => {
    expect(buildAdminListUrl('/api/list?tab=auth', { page: 3 })).toBe('/api/list?tab=auth&page=3');
  });
});

describe('fetchAdminList', () => {
  it('sends the session cookie (same-origin) and returns the JSON payload', async () => {
    const fetchMock = mockFetch(jsonResponse({ reports: [{ id: 1 }] }));

    await expect(fetchAdminList('/api/reports?search=x')).resolves.toEqual({ reports: [{ id: 1 }] });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/reports?search=x');
    expect(init?.credentials).toBe('same-origin');
    expect(new Headers(init?.headers).get('x-admin-key')).toBeNull();
  });

  it('rejects with the translated API error', async () => {
    mockFetch(jsonResponse({ error: 'Kayıt bulunamadı.' }, 404));
    await expect(fetchAdminList('/api/reports')).rejects.toMatchObject({ status: 404, message: 'Kayıt bulunamadı.' });
  });
});

describe('postAdminAction', () => {
  it('posts the body as JSON and returns the payload', async () => {
    const fetchMock = mockFetch(jsonResponse({ success: true }));

    await expect(postAdminAction('/api/reports-action', { action: 'delete', id: 7 })).resolves.toEqual({ success: true });
    const [, init] = fetchMock.mock.calls[0];
    expect(init?.method).toBe('POST');
    expect(init?.body).toBe(JSON.stringify({ action: 'delete', id: 7 }));
    expect(new Headers(init?.headers).get('Content-Type')).toBe('application/json');
  });

  it('rejects with an AdminFetchError on non-2xx', async () => {
    mockFetch(jsonResponse({ error: 'id is required' }, 400));
    const error = await postAdminAction('/api/x', {}).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(AdminFetchError);
    expect((error as AdminFetchError).message).toBe('Zorunlu bir alan eksik.');
  });
});

describe('getErrorMessage', () => {
  it('uses the Error message and a Turkish fallback for other values', () => {
    expect(getErrorMessage(new Error('Sunucu hatası'))).toBe('Sunucu hatası');
    expect(getErrorMessage('x')).toBe('Bilinmeyen hata');
    expect(getErrorMessage(null, 'Liste yüklenemedi')).toBe('Liste yüklenemedi');
  });
});
