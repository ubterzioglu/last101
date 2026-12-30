import { load } from 'cheerio';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import KariyerPage, { metadata } from '@/app/(marketing)/kariyer/page';

const CAREER_TOOL_HREFS = [
  '/maas-hesaplama',
  '/stepstone-karsilastirma',
  '/almanya-maas-beklentisi',
  '/almanyada-is-bulma-olasiligi',
  '/kariyer-ve-egitim-rotasi',
  '/is-ilanlari',
];

describe('/kariyer career hub', () => {
  const $ = load(renderToStaticMarkup(createElement(KariyerPage)));

  it('has a descriptive title and one h1', () => {
    expect(String(metadata.title)).toMatch(/^Almanya'da Kariyer:/);
    expect($('h1')).toHaveLength(1);
    expect($('h1').text()).toContain('maaş, iş arama ve meslek rotası');
  });

  it('links every career tool from the registry', () => {
    for (const href of CAREER_TOOL_HREFS) {
      expect($(`a[href="${href}"]`).length, href).toBeGreaterThan(0);
    }
  });

  it('keeps the volunteer call to action', () => {
    expect($('a[href="/ekibimize-katil"]').text()).toContain('Ekibimize Katıl');
  });
});
