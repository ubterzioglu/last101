import { describe, expect, it } from 'vitest';
import {
  TOOL_CATEGORY_ORDER,
  groupToolsByCategory,
  slugifyCategory,
} from '@/app/(site)/almanya-araclari/tool-hub-data';
import { TOOL_REGISTRY, type ToolRegistryEntry } from '@/lib/tools/registry';

describe('tool hub grouping', () => {
  it('keeps the old Turkish anchor slugs and adds the money group', () => {
    expect(TOOL_CATEGORY_ORDER.map(slugifyCategory)).toEqual([
      'rota-ve-strateji',
      'kariyer-ve-gelir',
      'para-ve-gunluk-hayat',
      'hazirlik-ve-yerlesim',
      'yasam-ve-destek',
    ]);
  });

  it('lists every registry tool exactly once, in category order', () => {
    const groups = groupToolsByCategory(TOOL_REGISTRY);
    const hrefs = groups.flatMap((group) => group.items.map((item) => item.href));

    expect(groups.map((group) => group.title)).toEqual([...TOOL_CATEGORY_ORDER]);
    expect(hrefs).toHaveLength(TOOL_REGISTRY.length);
    expect(new Set(hrefs)).toEqual(new Set(TOOL_REGISTRY.map((tool) => tool.href)));
  });

  it('includes the calculators, planners and directories, not only questionnaires', () => {
    const hrefs = groupToolsByCategory(TOOL_REGISTRY).flatMap((group) => group.items.map((item) => item.href));

    for (const href of ['/maas-hesaplama', '/vize-secim', '/banka-secim', '/tatil/almanya', '/hizmet-rehberi']) {
      expect(hrefs).toContain(href);
    }
  });

  it('maps tools to service tiles with the category tone and an icon', () => {
    const [first] = groupToolsByCategory(TOOL_REGISTRY);
    const tool = TOOL_REGISTRY.find((item) => item.category === first.title);

    expect(first.items[0]).toMatchObject({
      title: tool?.title,
      description: tool?.description,
      tone: first.tone,
    });
    expect(first.items.every((item) => item.icon)).toBe(true);
  });

  it('drops empty categories', () => {
    const one = TOOL_REGISTRY.find((tool) => tool.category === 'Kariyer ve Gelir') as ToolRegistryEntry;
    const groups = groupToolsByCategory([one]);

    expect(groups).toHaveLength(1);
    expect(groups[0]).toMatchObject({ id: 'kariyer-ve-gelir', tone: 'green' });
  });
});
