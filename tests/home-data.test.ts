import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  HOMEPAGE_FAQ_ITEMS,
  HOMEPAGE_ITEMS,
  HOME_GUIDE_STEPS,
  HOME_INTENT_ITEMS,
  HOME_TOOL_GROUPS,
} from '@/constants/home-data';
import { TOOL_ACCESS_LABELS, getHomeTools, getToolEntry } from '@/lib/tools/registry';

function routeExists(href: string): boolean {
  const segment = href.replace(/^\//, '');
  return ['(site)', '(marketing)'].some((group) =>
    existsSync(path.resolve(__dirname, '../app', group, segment, 'page.tsx'))
  );
}

describe('home tool grid', () => {
  it('shows exactly the registry home tools, six to eight of them, each once', () => {
    const hrefs = HOMEPAGE_ITEMS.map((item) => item.href);

    expect(new Set(hrefs).size).toBe(hrefs.length);
    expect(hrefs.length).toBeGreaterThanOrEqual(6);
    expect(hrefs.length).toBeLessThanOrEqual(8);
    expect([...hrefs].sort()).toEqual(getHomeTools().map((tool) => tool.href).sort());
  });

  it('copies title, description, icon and access label from the registry', () => {
    for (const item of HOMEPAGE_ITEMS) {
      const tool = getToolEntry(item.href);

      expect(tool, item.href).toBeDefined();
      expect(item.title).toBe(tool?.title);
      expect(item.description).toBe(tool?.description);
      expect(item.meta).toBe(tool ? TOOL_ACCESS_LABELS[tool.access] : undefined);
      const markup = renderToStaticMarkup(createElement(item.icon, { 'aria-hidden': true }));
      expect(markup, item.href).toMatch(/^<svg[^>]*class="lucide/);
    }
  });

  it('groups the tools by intent, none of the groups empty', () => {
    expect(HOME_TOOL_GROUPS.map(({ id, title, tone }) => ({ id, title, tone }))).toEqual([
      { id: 'tasinmadan-once', title: 'Taşınmadan önce', tone: 'blue' },
      { id: 'is-ve-maas', title: 'İş ve maaş', tone: 'green' },
      { id: 'yasarken', title: "Almanya'da yaşarken", tone: 'orange' },
    ]);
    for (const group of HOME_TOOL_GROUPS) {
      expect(HOMEPAGE_ITEMS.filter((item) => item.group === group.id).length, group.id).toBeGreaterThan(0);
    }

    const groupOf = (href: string) => HOMEPAGE_ITEMS.find((item) => item.href === href)?.group;
    expect(groupOf('/almanya-yolunu-sec')).toBe('tasinmadan-once');
    expect(groupOf('/maas-hesaplama')).toBe('is-ve-maas');
    expect(groupOf('/banka-secim')).toBe('yasarken');
  });

  it('leaves internal and year-stamped items out of the curated grid', () => {
    for (const item of HOMEPAGE_ITEMS) {
      expect(item.href).not.toBe('/software-hub');
      expect(item.title, item.href).not.toMatch(/20\d\d/);
    }
  });

  it('no longer carries remote Unsplash photos', () => {
    const source = readFileSync(path.resolve(__dirname, '../constants/home-data.ts'), 'utf8');

    expect(source).not.toMatch(/unsplash/i);
    for (const item of HOMEPAGE_ITEMS) {
      expect(Object.keys(item)).not.toContain('image');
    }
  });
});

describe('home intent strip', () => {
  it('links the four everyday intents to existing routes', () => {
    expect(HOME_INTENT_ITEMS).toEqual([
      { label: "Almanya'ya taşınıyorum", href: '/almanya-yolunu-sec' },
      { label: 'İş arıyorum', href: '/is-ilanlari' },
      { label: 'Maaşımı hesaplayacağım', href: '/maas-hesaplama' },
      { label: 'Belgelerimi hazırlıyorum', href: '/belgeler' },
    ]);

    for (const intent of HOME_INTENT_ITEMS) {
      expect(routeExists(intent.href), intent.href).toBe(true);
    }
  });
});

describe('home guide and FAQ copy', () => {
  it('keeps the six first steps in order', () => {
    expect(HOME_GUIDE_STEPS).toEqual([
      'Adres kaydı (Anmeldung)',
      'Vergi kimlik numarası (Steuer-ID)',
      'Sağlık sigortası (Krankenversicherung)',
      'Banka hesabı açma',
      'Telefon hattı ve internet',
      'Oturum izni (Aufenthaltstitel)',
    ]);
  });

  it('keeps the five FAQ questions that also feed the FAQ JSON-LD', () => {
    expect(HOMEPAGE_FAQ_ITEMS.map((item) => item.question)).toEqual([
      "Almanya'ya yeni taşınan biri önce hangi adımları tamamlamalı?",
      'Almanya iş bulma sürecinde hangi kaynaklara odaklanmalıyım?',
      'Almanya101 hangi konularda yardımcı olur?',
      'Topluluk neden önemli?',
      "Almanya'ya taşınırken en sık yapılan hatalar neler?",
    ]);
  });

  it('keeps the FAQ answers word for word', () => {
    const answers = HOMEPAGE_FAQ_ITEMS.map((item) => item.answer);

    expect(answers[0]).toMatch(/^İlk haftalarda adres kaydı, vergi numarası.*güvenilir kaynaklarla ilerlemek en sağlıklı yoldur\.$/);
    expect(answers[1]).toMatch(/^İş ilanı platformları, sektör bazlı topluluklar.*daha hızlı sonuç verir\.$/);
    expect(answers[2]).toMatch(/^Almanya101; yaşam rehberleri, iş ilanları.*yol haritası sunmaktır\.$/);
    expect(answers[3]).toMatch(/^Yeni bir ülkede doğru insanlara hızlı ulaşmak.*birçok konuda fark yaratır\.$/);
    expect(answers[4]).toMatch(/^En yaygın hatalar: adres kaydı süresini kaçırmak \(14 gün sınırı var\).*güncel deneyimler paylaşılmaktadır\.$/);
    expect(answers.map((answer) => answer.length)).toEqual([485, 342, 406, 242, 395]);
  });
});
