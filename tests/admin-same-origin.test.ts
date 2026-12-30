import { describe, expect, it } from 'vitest';
import { isSameOriginRequest } from '@/lib/admin/sameOrigin';

function request(headers: Record<string, string>) {
  return { headers: new Headers(headers) };
}

const SITE = 'https://almanya101.de';

describe('isSameOriginRequest', () => {
  it('accepts same-origin browser requests', () => {
    expect(isSameOriginRequest(request({ origin: 'https://almanya101.de', host: 'almanya101.de', 'sec-fetch-site': 'same-origin' }), SITE)).toBe(true);
    expect(isSameOriginRequest(request({ origin: 'http://localhost:3201', host: 'localhost:3201' }), SITE)).toBe(true);
  });

  it('accepts the configured site origin behind a proxy', () => {
    expect(isSameOriginRequest(request({ origin: 'https://almanya101.de', host: 'app:3000' }), SITE)).toBe(true);
  });

  it('rejects cross-site requests', () => {
    expect(isSameOriginRequest(request({ origin: 'https://evil.example', host: 'almanya101.de' }), SITE)).toBe(false);
    expect(isSameOriginRequest(request({ 'sec-fetch-site': 'cross-site', host: 'almanya101.de' }), SITE)).toBe(false);
    expect(isSameOriginRequest(request({ 'sec-fetch-site': 'same-site', origin: 'https://almanya101.de' }), SITE)).toBe(false);
    expect(isSameOriginRequest(request({ origin: 'null', host: 'almanya101.de' }), SITE)).toBe(false);
  });

  it('allows non-browser requests without Origin', () => {
    expect(isSameOriginRequest(request({ host: 'almanya101.de' }), SITE)).toBe(true);
  });
});
