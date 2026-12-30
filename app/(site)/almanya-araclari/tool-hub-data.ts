import { Briefcase, ClipboardCheck, Compass, HeartHandshake, Wallet, type LucideIcon } from 'lucide-react';
import type { ServiceItem } from '@/components/site/ServiceTile';
import type { SiteTone } from '@/components/site/tones';
import { TOOL_ACCESS_LABELS, type ToolRegistryCategory, type ToolRegistryEntry } from '@/lib/tools/registry';

export type ToolCategory = ToolRegistryCategory;

export const TOOL_CATEGORY_ORDER: readonly ToolCategory[] = [
  'Rota ve Strateji',
  'Kariyer ve Gelir',
  'Para ve Günlük Hayat',
  'Hazırlık ve Yerleşim',
  'Yaşam ve Destek',
];

export const CATEGORY_META: Record<ToolCategory, { description: string; tone: SiteTone; icon: LucideIcon }> = {
  'Rota ve Strateji': {
    description: 'Hangi yoldan ve hangi vizeyle ilerleyeceğini, büyük kararların sırasını netleştirir.',
    tone: 'blue',
    icon: Compass,
  },
  'Kariyer ve Gelir': {
    description: 'Net maaş, maaş karşılaştırması, iş bulma gücü ve kariyer rotası üzerine.',
    tone: 'green',
    icon: Briefcase,
  },
  'Para ve Günlük Hayat': {
    description: 'Banka, sigorta ve para transferi gibi ilk aylarda vereceğin günlük kararlar.',
    tone: 'red',
    icon: Wallet,
  },
  'Hazırlık ve Yerleşim': {
    description: 'Başvuru öncesi hazırlık, ilk 90 gün, vatandaşlık testi ve blokajların sırası.',
    tone: 'orange',
    icon: ClipboardCheck,
  },
  'Yaşam ve Destek': {
    description: 'Şehir ve yaşam uyumu, tatil planı, Türkçe hizmet veren uzmanlar ve destek kanalları.',
    tone: 'yellow',
    icon: HeartHandshake,
  },
};

export interface ToolHubGroup {
  /** Anchor id, e.g. `rota-ve-strateji` (unchanged from the old page). */
  id: string;
  title: ToolCategory;
  description: string;
  tone: SiteTone;
  items: ServiceItem[];
}

/** Turkish-aware anchor slug: "Hazırlık ve Yerleşim" -> "hazirlik-ve-yerlesim". */
export function slugifyCategory(value: string): string {
  return value
    .toLocaleLowerCase('tr')
    .replaceAll(' ', '-')
    .replaceAll('ı', 'i')
    .replaceAll('ğ', 'g')
    .replaceAll('ü', 'u')
    .replaceAll('ş', 's')
    .replaceAll('ö', 'o')
    .replaceAll('ç', 'c');
}

/** "20 soru · İlk 3 soru açık", "Hesaplayıcı · Ücretsiz üyelikle". */
export function toolMeta(tool: ToolRegistryEntry): string {
  return `${tool.meta} · ${TOOL_ACCESS_LABELS[tool.access]}`;
}

function toServiceItem(tool: ToolRegistryEntry): ServiceItem {
  const meta = CATEGORY_META[tool.category];

  return {
    href: tool.href,
    icon: tool.icon ?? meta.icon,
    title: tool.title,
    description: tool.description,
    tone: meta.tone,
    meta: toolMeta(tool),
    detail: { label: 'Bu araç sana ne verir?', text: tool.spotlight },
    cta: tool.ctaLabel,
  };
}

/** Groups registry tools by category in display order; empty categories are dropped. */
export function groupToolsByCategory(tools: readonly ToolRegistryEntry[]): ToolHubGroup[] {
  return TOOL_CATEGORY_ORDER.map((category) => ({
    id: slugifyCategory(category),
    title: category,
    description: CATEGORY_META[category].description,
    tone: CATEGORY_META[category].tone,
    items: tools.filter((tool) => tool.category === category).map(toServiceItem),
  })).filter((group) => group.items.length > 0);
}
