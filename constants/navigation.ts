/**
 * Header and drawer navigation. The drawer "Araçlar" group is derived from
 * the tool registry (lib/tools/registry.ts); sections without content (an
 * empty blog or rehber) are filtered out at render time via `hiddenHrefs`.
 */
import { TOOLS_HUB_HREF, getNavTools } from '@/lib/tools/registry';

export interface DrawerItem {
  href: string;
  label: string;
  description?: string;
  category?: 'tools' | 'community' | 'content' | 'contact';
}

const TOOL_DRAWER_ITEMS: DrawerItem[] = getNavTools().map((tool) => ({
  href: tool.href,
  label: tool.navLabel,
  description: tool.description,
  category: 'tools',
}));

export const DRAWER_ITEMS: DrawerItem[] = [
  ...TOOL_DRAWER_ITEMS,

  // Community
  {
    href: '/topluluk',
    label: 'Topluluğa Katıl',
    description: 'WhatsApp topluluğuna ve etkinliklere katıl.',
    category: 'community',
  },

  // Content
  {
    href: '/haberler',
    label: 'Haberler',
    description: 'Almanya’daki Türkleri ilgilendiren güncel gelişmeler.',
    category: 'content',
  },
  {
    href: '/blog',
    label: 'Blog',
    description: 'Topluluk köşe yazıları ve Almanya notları.',
    category: 'content',
  },
  {
    href: '/belgeler',
    label: 'Yararlı Belgeler',
    description: 'İhtiyacın olan belgeler ve formlar.',
    category: 'content',
  },
  {
    href: '/kariyer',
    label: 'Kariyer Rehberi',
    description: 'Maaş, iş arama ve kariyer araçları tek sayfada.',
    category: 'content',
  },
  {
    href: '/hizmet-rehberi/oneri',
    label: 'Uzman Öner',
    description: 'Türkçe hizmet veren bir uzmanı rehbere öner.',
    category: 'content',
  },

  // Contact & About
  {
    href: '/hakkimizda',
    label: 'Biz kimiz?',
    description: 'almanya101 ekibini tanı.',
    category: 'contact',
  },
  {
    href: '/ekibimize-katil',
    label: 'Bize Katıl!',
    description: 'almanya101 ekibine gönüllü olarak katıl.',
    category: 'contact',
  },
  {
    href: '/iletisim',
    label: 'İletişim',
    description: 'Bize hızlıca ulaş.',
    category: 'contact',
  },
];

export const DRAWER_CATEGORIES = {
  tools: { label: 'Araçlar', order: 1 },
  community: { label: 'Topluluk', order: 2 },
  content: { label: 'İçerik', order: 3 },
  contact: { label: 'İletişim', order: 4 },
} as const;

export interface HeaderLink {
  href: string;
  label: string;
}

/**
 * Desktop header row (≥ lg). Reuses existing routes and the drawer's item and
 * category labels; the mobile drawer keeps the full DRAWER_ITEMS list.
 */
export const HEADER_PRIMARY_LINKS: readonly HeaderLink[] = [
  { href: TOOLS_HUB_HREF, label: 'Araçlar' },
  { href: '/haberler', label: 'Haberler' },
  { href: '/blog', label: 'Blog' },
  { href: '/belgeler', label: 'Yararlı Belgeler' },
  { href: '/topluluk', label: 'Topluluk' },
  { href: '/iletisim', label: 'İletişim' },
];

/** Drops links to sections that currently have no content (see lib/content/availability.ts). */
export function withoutHidden<T extends { href: string }>(items: readonly T[], hiddenHrefs: readonly string[] = []): T[] {
  return items.filter((item) => !hiddenHrefs.includes(item.href));
}
