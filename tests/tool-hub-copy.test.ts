import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Route } from 'lucide-react';
import { describe, expect, it } from 'vitest';
import { groupToolsByCategory, toolMeta } from '@/app/(site)/almanya-araclari/tool-hub-data';
import { ServiceTile } from '@/components/site/ServiceTile';
import { TOOL_REGISTRY } from '@/lib/tools/registry';

describe('tool hub keeps each tool card copy', () => {
  it('maps meta with the access level, spotlight and CTA label from the registry', () => {
    const items = groupToolsByCategory(TOOL_REGISTRY).flatMap((group) => group.items);

    for (const tool of TOOL_REGISTRY) {
      const item = items.find((entry) => entry.href === tool.href);
      expect(item, tool.slug).toBeDefined();
      expect(item?.meta).toBe(toolMeta(tool));
      expect(item?.detail).toEqual({ label: 'Bu araç sana ne verir?', text: tool.spotlight });
      expect(item?.cta).toBe(tool.ctaLabel);
    }
  });

  it('tells visitors how each tool opens', () => {
    const byHref = Object.fromEntries(TOOL_REGISTRY.map((tool) => [tool.href, toolMeta(tool)]));

    expect(byHref['/almanya-yolunu-sec']).toBe('20 soru · İlk 3 soru açık');
    expect(byHref['/maas-hesaplama']).toBe('Hesaplayıcı · Ücretsiz üyelikle');
    expect(byHref['/hizmet-rehberi']).toContain('Herkese açık');
  });

  it('renders meta, the spotlight block and the CTA label on the tile', () => {
    const html = renderToStaticMarkup(
      createElement(ServiceTile, {
        href: '/almanya-yolunu-sec',
        icon: Route,
        title: 'Almanya Yolunu Seç',
        meta: '20 soru',
        detail: { label: 'Bu araç sana ne verir?', text: 'Hangi ana yoldan başlaman gerektiğini netleştirir.' },
        cta: 'Yolunu belirle',
      }),
    );

    expect(html).toContain('20 soru');
    expect(html).toContain('Bu araç sana ne verir?');
    expect(html).toContain('Hangi ana yoldan başlaman gerektiğini netleştirir.');
    expect(html).toContain('Yolunu belirle');
  });
});
