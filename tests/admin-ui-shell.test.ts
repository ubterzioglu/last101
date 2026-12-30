import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { load } from 'cheerio';
import { describe, expect, it } from 'vitest';
import { ADMIN_NAV_GROUPS, ADMIN_NAV_ITEMS, findAdminNavItem } from '@/constants/adminNav';
import { TONE_STYLES } from '@/components/site/tones';
import { AdminPageHeader } from '@/components/admin/ui/AdminPageHeader';
import { AdminStatCard } from '@/components/admin/ui/AdminStatCard';
import { ADMIN_CONTROL_CLASS, AdminField } from '@/components/admin/ui/AdminField';

/** Fragment mode: no html/head/body wrapper around the rendered markup. */
function parse(element: Parameters<typeof renderToStaticMarkup>[0]) {
  return load(renderToStaticMarkup(element), null, false);
}

describe('AdminPageHeader', () => {
  it('renders eyebrow, a single h1, description and actions', () => {
    const $ = parse(
      createElement(AdminPageHeader, {
        eyebrow: 'Yönetim',
        title: 'Üyeler',
        description: 'Kayıtlı üyeleri yönetin.',
        actions: createElement('button', { type: 'button' }, 'Yenile'),
      }),
    );

    expect($('h1')).toHaveLength(1);
    expect($('h1').text()).toBe('Üyeler');
    expect($('h1').hasClass('text-ink')).toBe(true);
    expect($('h1').hasClass('font-extrabold')).toBe(true);
    expect($.root().text()).toContain('Yönetim');
    expect($.root().text()).toContain('Kayıtlı üyeleri yönetin.');
    expect($('button').text()).toBe('Yenile');
  });

  it('omits eyebrow, description and actions when not given', () => {
    const $ = parse(createElement(AdminPageHeader, { title: 'Sadece başlık' }));

    expect($('h1').text()).toBe('Sadece başlık');
    expect($('p')).toHaveLength(0);
    expect($('button')).toHaveLength(0);
  });

  it('never renders a <main> and uses no dark classes', () => {
    const html = renderToStaticMarkup(createElement(AdminPageHeader, { eyebrow: 'E', title: 'T', description: 'D' }));

    expect(html).not.toContain('<main');
    expect(html).not.toMatch(/bg-black|text-white|border-white|google-|backdrop-blur|bg-gradient/);
  });
});

describe('AdminStatCard', () => {
  it('is a link to the given href with label, value and tone text colour', () => {
    const $ = parse(createElement(AdminStatCard, { label: 'Toplam Üye', value: 42, href: '/admin/uyeler', tone: 'blue' }));
    const link = $('a');

    expect(link).toHaveLength(1);
    expect(link.attr('href')).toBe('/admin/uyeler');
    expect(link.text()).toContain('Toplam Üye');
    expect(link.text()).toContain('42');
    expect(link.find(`.${TONE_STYLES.blue.text}`).text()).toBe('42');
    expect(link.hasClass('bg-white')).toBe(true);
    expect(link.hasClass('border-line')).toBe(true);
    expect(link.hasClass('rounded-card')).toBe(true);
  });

  it('uses the red tone text for a red card', () => {
    const $ = parse(createElement(AdminStatCard, { label: 'Kırık', value: 0, href: '/admin/x', tone: 'red' }));

    expect($(`.${TONE_STYLES.red.text}`).text()).toBe('0');
  });
});

describe('AdminField', () => {
  it('links the label to the control without wrapping it', () => {
    const $ = parse(
      createElement(
        AdminField,
        { label: 'Şifre' },
        createElement('input', { type: 'password', className: ADMIN_CONTROL_CLASS }),
      ),
    );

    const label = $('label');
    const input = $('input[type="password"]');
    expect(label).toHaveLength(1);
    expect(label.text()).toBe('Şifre');
    expect(label.find('input')).toHaveLength(0);
    expect(input.attr('id')).toBeTruthy();
    expect(label.attr('for')).toBe(input.attr('id'));
    expect(label.hasClass('text-ink')).toBe(true);
  });

  it('describes the control with the hint or error and marks errors invalid', () => {
    const withHint = parse(createElement(AdminField, { label: 'Ad', hint: 'En az 2 karakter' }, createElement('input')));
    const hintId = withHint('p').attr('id');
    expect(withHint('input').attr('aria-describedby')).toBe(hintId);
    expect(withHint('input').attr('aria-invalid')).toBeUndefined();

    const withError = parse(createElement(AdminField, { label: 'Ad', error: 'Ad zorunlu' }, createElement('input')));
    expect(withError('input').attr('aria-invalid')).toBe('true');
    expect(withError('input').attr('aria-describedby')).toBe(withError('[role="alert"]').attr('id'));
  });

  it('keeps an explicit control id and renders `after` outside the label', () => {
    const $ = parse(
      createElement(
        AdminField,
        { label: 'Kapak', after: createElement('img', { alt: 'Önizleme', src: '/x.png' }) },
        createElement('input', { id: 'cover' }),
      ),
    );
    expect($('label').attr('for')).toBe('cover');
    expect($('label img')).toHaveLength(0);
    expect($('img')).toHaveLength(1);
  });

  it('shows a hint, and an error as an alert instead of the hint', () => {
    const withHint = parse(createElement(AdminField, { label: 'Ad', hint: 'En az 2 karakter' }, createElement('input')));
    expect(withHint.root().text()).toContain('En az 2 karakter');
    expect(withHint('[role="alert"]')).toHaveLength(0);

    const withError = parse(
      createElement(AdminField, { label: 'Ad', hint: 'En az 2 karakter', error: 'Ad zorunlu' }, createElement('input')),
    );
    expect(withError('[role="alert"]').text()).toBe('Ad zorunlu');
    expect(withError.root().text()).not.toContain('En az 2 karakter');
  });

  it('exposes a control class on the light design system', () => {
    for (const cls of ['bg-white', 'border', 'border-line', 'rounded-btn', 'min-h-[44px]', 'text-ink']) {
      expect(ADMIN_CONTROL_CLASS.split(/\s+/), cls).toContain(cls);
    }
    expect(ADMIN_CONTROL_CLASS).toContain('focus:border-brand-700');
    expect(ADMIN_CONTROL_CLASS).not.toMatch(/white\/|google-|bg-black/);
  });
});

describe('ADMIN_NAV_ITEMS', () => {
  it('maps every tone to a TONE_STYLES entry', () => {
    expect(ADMIN_NAV_ITEMS.length).toBeGreaterThan(0);
    for (const item of ADMIN_NAV_ITEMS) {
      expect(TONE_STYLES[item.tone], `${item.href} tone ${item.tone}`).toBeDefined();
    }
  });

  it('keeps unique hrefs under /admin and the badge keys', () => {
    const hrefs = ADMIN_NAV_ITEMS.map((item) => item.href);

    expect(new Set(hrefs).size).toBe(hrefs.length);
    expect(hrefs.every((href) => href.startsWith('/admin/'))).toBe(true);
    expect(ADMIN_NAV_ITEMS.flatMap((item) => (item.badgeKey ? [item.badgeKey] : [])).sort()).toEqual([
      'ajanslar',
      'etkinlikler',
      'haberler',
      'hizmet',
      'security',
      'uyeler',
    ]);
  });

  it('groups the sections as İçerik, Topluluk, Dizinler and Sistem', () => {
    expect(ADMIN_NAV_GROUPS.map((group) => group.label)).toEqual(['İçerik', 'Topluluk', 'Dizinler', 'Sistem']);
    expect(ADMIN_NAV_GROUPS.flatMap((group) => group.items)).toEqual([...ADMIN_NAV_ITEMS]);
  });

  it('maps old and redirected routes to their section', () => {
    expect(findAdminNavItem('/admin')?.label).toBe('Genel Bakış');
    expect(findAdminNavItem('/admin/service-finder')?.href).toBe('/admin/hizmet-rehberi');
    expect(findAdminNavItem('/admin/broken-link-reports')?.href).toBe('/admin/recruitment-agencies');
    expect(findAdminNavItem('/admin/uygulama-rehberi')?.href).toBe('/admin/rehber');
    expect(findAdminNavItem('/admin/haberler/abc')?.href).toBe('/admin/haberler');
    expect(findAdminNavItem('/admin/bilinmeyen')).toBeNull();
  });

  it('uses Turkish labels only', () => {
    for (const item of ADMIN_NAV_ITEMS) {
      expect(item.label, item.href).not.toMatch(/Software Hub|Recruitment|Agencies|Broken/);
    }
  });
});
