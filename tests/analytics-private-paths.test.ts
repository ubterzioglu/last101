import { afterEach, describe, expect, it, vi } from 'vitest';
import { isPrivateAnalyticsPath } from '@/lib/analytics/private-paths';
import { goatCounterEventPath, track } from '@/lib/analytics/track';

describe('isPrivateAnalyticsPath', () => {
  it.each([
    '/admin',
    '/admin/',
    '/admin/haberler',
    '/devuser',
    '/devuser/summary',
    '/kose-panel',
    '/kose-panel/yazilar',
    '/kose-giris',
    '/authors/ayse/panel',
    '/authors/ayse/panel/yeni',
    '/ADMIN/x',
    '//admin',
    '/admin?tab=1',
  ])('treats %s as private', (path) => {
    expect(isPrivateAnalyticsPath(path)).toBe(true);
  });

  it.each([
    '/',
    '/giris',
    '/administrasyon',
    '/devuserlar',
    '/haberler/admin',
    '/authors/ayse',
    '/authors/ayse/paneller',
    '/blog/yazar/ayse',
    '/maas-hesaplama',
    null,
    undefined,
    '',
  ])('treats %s as public', (path) => {
    expect(isPrivateAnalyticsPath(path)).toBe(false);
  });
});

describe('track', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function stubWindow(pathname: string, consent: boolean | null) {
    const count = vi.fn();
    const gtag = vi.fn();
    const storage = new Map<string, string>();
    if (consent !== null) {
      storage.set('a101-analitik-izin', JSON.stringify({ analytics: consent, decidedAt: '2026-12-30T00:00:00Z' }));
    }
    vi.stubGlobal('window', {
      location: { pathname },
      goatcounter: { count },
      gtag,
      localStorage: { getItem: (key: string) => storage.get(key) ?? null },
    });
    return { count, gtag };
  }

  it('builds GoatCounter event paths per tool', () => {
    expect(goatCounterEventPath('tool_gate_view', { tool: 'vize-secim' })).toBe('tool_gate_view/vize-secim');
    expect(goatCounterEventPath('signup_click')).toBe('signup_click');
  });

  it('counts the event in GoatCounter and sends it to GA only with consent', () => {
    const withConsent = stubWindow('/vize-secim', true);
    track('tool_complete', { tool: 'vize-secim', step: 4 });
    expect(withConsent.count).toHaveBeenCalledWith({ path: 'tool_complete/vize-secim', title: 'tool_complete', event: true });
    expect(withConsent.gtag).toHaveBeenCalledWith('event', 'tool_complete', { tool: 'vize-secim', step: 4 });

    const withoutConsent = stubWindow('/vize-secim', null);
    track('tool_start', { tool: 'vize-secim' });
    expect(withoutConsent.count).toHaveBeenCalledTimes(1);
    expect(withoutConsent.gtag).not.toHaveBeenCalled();
  });

  it('does nothing on private paths', () => {
    const { count, gtag } = stubWindow('/admin/haberler', true);
    track('signup_click');
    expect(count).not.toHaveBeenCalled();
    expect(gtag).not.toHaveBeenCalled();
  });
});
