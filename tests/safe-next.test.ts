import { describe, expect, it } from 'vitest';
import { buildLoginHref, buildRegisterHref, REGISTER_HREF, safeNextPath } from '@/lib/utils/safe-next';

describe('safeNextPath', () => {
  it.each([
    ['/maas-hesaplama', '/maas-hesaplama'],
    ['/devuser/summary?tab=1#bolum', '/devuser/summary?tab=1#bolum'],
    ['/haberler/../impressum', '/impressum'],
    ['  /topluluk  ', '/topluluk'],
  ])('keeps the same-origin path %s', (raw, expected) => {
    expect(safeNextPath(raw)).toBe(expected);
  });

  it.each([
    null,
    undefined,
    '',
    'maas-hesaplama',
    'https://evil.example',
    '//evil.example',
    '///evil.example',
    '/\\evil.example',
    '/%5Cevil.example',
    '/%09/evil.example',
    '/\t/evil.example',
    '/%0a/evil.example',
    'javascript:alert(1)',
    '/%2F%2Fevil.example',
  ])('falls back to / for %s', (raw) => {
    expect(safeNextPath(raw)).toBe('/');
  });

  it('never returns a protocol-relative path', () => {
    for (const raw of ['/./evil.example', '/.//evil.example', '/a/..//evil.example']) {
      expect(safeNextPath(raw).startsWith('//')).toBe(false);
    }
  });
});

describe('login and register links', () => {
  it('carries a safe next path with readable slashes', () => {
    expect(buildLoginHref('/maas-hesaplama')).toBe('/giris?next=/maas-hesaplama');
    expect(buildRegisterHref('/vize-secim')).toBe('/giris?mod=kayit&next=/vize-secim');
    expect(buildLoginHref('/a?b=c&d=e')).toBe('/giris?next=/a%3Fb%3Dc%26d%3De');
  });

  it('drops unsafe or empty targets', () => {
    expect(buildLoginHref('https://evil.example')).toBe('/giris');
    expect(buildLoginHref()).toBe('/giris');
    expect(REGISTER_HREF).toBe('/giris?mod=kayit');
  });
});
