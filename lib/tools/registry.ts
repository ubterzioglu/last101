import {
  ArrowLeftRight,
  BookOpenCheck,
  BookUser,
  Briefcase,
  Building2,
  Calculator,
  CalendarDays,
  ChartColumn,
  ClipboardCheck,
  GraduationCap,
  HeartHandshake,
  Landmark,
  ListOrdered,
  MapPin,
  Route,
  ShieldCheck,
  Sofa,
  Stamp,
  Sun,
  TreePalm,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { TOOL_CATALOG } from '@/lib/tools/catalog';
import type { ToolCatalogItem } from '@/lib/tools/types';

/**
 * The single tool registry. The tool hub, the header drawer, the home grid,
 * the sitemap, TOOL_PREFIXES, llms.txt and /ai/service.json are all derived
 * from this list, so a new tool is added here once.
 *
 * The ten config-driven questionnaires keep their marketing copy in
 * TOOL_CATALOG (also read by the admin overview); this file adds what the
 * catalog does not know (kind, access, icon, nav and home placement) and the
 * hand-written tools.
 */

export type ToolKind = 'calculator' | 'questionnaire' | 'planner' | 'directory';

/**
 * - `login`: the whole tool needs a free account (calculators; server gate).
 * - `after-3`: the first three questions are open, the fourth step and the
 *   result need a free account (questionnaires; client gate).
 * - `none`: fully public.
 */
export type ToolAccess = 'login' | 'after-3' | 'none';

export type ToolRegistryCategory = ToolCatalogItem['category'] | 'Para ve Günlük Hayat';

/** Category order on the tool hub, in llms.txt and in /ai/service.json. */
export const TOOL_CATEGORY_ORDER: readonly ToolRegistryCategory[] = [
  'Rota ve Strateji',
  'Kariyer ve Gelir',
  'Para ve Günlük Hayat',
  'Hazırlık ve Yerleşim',
  'Yaşam ve Destek',
];

export interface ToolRegistryEntry {
  /** URL path without the leading slash, e.g. `maas-hesaplama`, `tatil/almanya`. */
  slug: string;
  href: string;
  title: string;
  /** Short label for menus; no years. */
  navLabel: string;
  description: string;
  category: ToolRegistryCategory;
  kind: ToolKind;
  access: ToolAccess;
  /** True when any part of the tool needs a free account. */
  gated: boolean;
  icon: LucideIcon;
  ctaLabel: string;
  /** Short fact under the title, e.g. "20 soru". */
  meta: string;
  /** "Bu araç sana ne verir?" line on the hub. */
  spotlight: string;
  /** Position in the header drawer "Araçlar" group; omitted = hub only. */
  navOrder?: number;
  /** Position in the curated home grid; omitted = hub only. */
  homeOrder?: number;
}

type EntryInput = Omit<ToolRegistryEntry, 'href' | 'gated'>;

const QUESTIONNAIRE_ICONS: Record<string, LucideIcon> = {
  'almanya-yolunu-sec': Route,
  'kariyer-ve-egitim-rotasi': GraduationCap,
  'almanya-maas-beklentisi': Wallet,
  'almanyada-is-bulma-olasiligi': Briefcase,
  'almanyaya-hazir-misin': ClipboardCheck,
  'ilk-90-gun-planlayici': CalendarDays,
  'once-hangi-sorunu-cozmelisin': ListOrdered,
  'hangi-sehir-sana-uygun': MapPin,
  'topluluk-ve-danismanlik': HeartHandshake,
  'almanya-yasam-tarzi-uyumu': Sofa,
};

/** Placement of catalog tools in the drawer and on the home page. */
const QUESTIONNAIRE_PLACEMENT: Record<string, Pick<EntryInput, 'navOrder' | 'homeOrder'>> = {
  'almanya-yolunu-sec': { navOrder: 1, homeOrder: 1 },
  'almanyaya-hazir-misin': { navOrder: 9, homeOrder: 4 },
  'ilk-90-gun-planlayici': { navOrder: 10 },
};

function catalogEntry(item: ToolCatalogItem): EntryInput {
  const placement = QUESTIONNAIRE_PLACEMENT[item.slug] ?? {};
  return {
    slug: item.slug,
    title: item.title,
    navLabel: item.title,
    description: item.description,
    category: item.category,
    kind: 'questionnaire',
    access: 'after-3',
    icon: QUESTIONNAIRE_ICONS[item.slug] ?? ClipboardCheck,
    ctaLabel: item.ctaLabel,
    meta: `${item.questionCount} soru`,
    spotlight: item.spotlight,
    ...placement,
  };
}

const HAND_WRITTEN_TOOLS: EntryInput[] = [
  {
    slug: 'maas-hesaplama',
    title: 'Brütten Nete Maaş Hesaplama',
    navLabel: 'Maaş Hesaplama',
    description: 'Brüt maaşının netini veya hedef netin için gereken brütü vergi sınıfı ve eyalete göre hesapla.',
    category: 'Kariyer ve Gelir',
    kind: 'calculator',
    access: 'login',
    icon: Calculator,
    ctaLabel: 'Maaşını hesapla',
    meta: 'Hesaplayıcı',
    spotlight: 'Lohnsteuer ve sosyal sigorta kesintilerini kalem kalem gösterir.',
    navOrder: 2,
    homeOrder: 2,
  },
  {
    slug: 'stepstone-karsilastirma',
    title: 'StepStone Maaş Karşılaştırma',
    navLabel: 'StepStone Maaş Karşılaştırma',
    description: 'Maaşını StepStone maaş raporundaki meslek, eyalet ve deneyim ortalamalarıyla karşılaştır.',
    category: 'Kariyer ve Gelir',
    kind: 'calculator',
    access: 'login',
    icon: ChartColumn,
    ctaLabel: 'Maaşını karşılaştır',
    meta: 'Hesaplayıcı',
    spotlight: 'Teklifinin piyasa ortalamasının neresinde durduğunu gösterir.',
    navOrder: 6,
  },
  {
    slug: 'vize-secim',
    title: 'Almanya Vize Seçim Aracı',
    navLabel: 'Vize Seçim Aracı',
    description: 'Mavi Kart, Fachkräftevisa, Chancenkarte gibi seçenekler arasında sana uygun vize türünü bul.',
    category: 'Rota ve Strateji',
    kind: 'questionnaire',
    access: 'after-3',
    icon: Stamp,
    ctaLabel: 'Vizeni bul',
    meta: 'Dallanan sorular',
    spotlight: 'Profiline uyan vize türünü şartları ve adımlarıyla gösterir.',
    navOrder: 3,
    homeOrder: 3,
  },
  {
    slug: 'banka-secim',
    title: 'Banka Seçim Aracı',
    navLabel: 'Banka Seçim Aracı',
    description: 'Masraf, şube, dil ve yatırım beklentine göre Almanya’da sana uyan bankaları sırala.',
    category: 'Para ve Günlük Hayat',
    kind: 'questionnaire',
    access: 'after-3',
    icon: Landmark,
    ctaLabel: 'Bankanı seç',
    meta: '20 soru',
    spotlight: 'İlk üç banka önerisini gerekçeleriyle verir.',
    navOrder: 4,
    homeOrder: 6,
  },
  {
    slug: 'sigorta-secim',
    title: 'Sigorta Seçim Aracı',
    navLabel: 'Sigorta Seçim Aracı',
    description: 'Durumuna göre hangi sigortaların öncelikli, hangilerinin isteğe bağlı olduğunu sırala.',
    category: 'Para ve Günlük Hayat',
    kind: 'questionnaire',
    access: 'after-3',
    icon: ShieldCheck,
    ctaLabel: 'Sigortalarını sırala',
    meta: '20 soru',
    spotlight: 'Sigortaları yüksek öncelik, duruma bağlı ve isteğe bağlı olarak ayırır.',
    navOrder: 5,
  },
  {
    slug: 'para-transferi',
    title: 'Para Transferi Seçim Aracı',
    navLabel: 'Para Transferi Seçim Aracı',
    description: 'Almanya ile Türkiye arasında para gönderirken ücret, hız ve kur açısından uygun yöntemi bul.',
    category: 'Para ve Günlük Hayat',
    kind: 'calculator',
    access: 'login',
    icon: ArrowLeftRight,
    ctaLabel: 'Yöntemini bul',
    meta: 'Karşılaştırma',
    spotlight: 'Transfer yöntemlerini senin önceliklerine göre puanlar.',
    navOrder: 7,
  },
  {
    slug: 'vatandaslik-testi',
    title: 'Vatandaşlık Testi Denemesi',
    navLabel: 'Vatandaşlık Testi Denemesi',
    description: 'Einbürgerungstest için resmi soru havuzundan deneme sınavı çöz, eksik konularını gör.',
    category: 'Hazırlık ve Yerleşim',
    kind: 'calculator',
    access: 'login',
    icon: BookOpenCheck,
    ctaLabel: 'Deneme sınavına başla',
    meta: 'Deneme sınavı',
    spotlight: 'Doğru ve yanlışlarını soru soru gösterir.',
    navOrder: 8,
  },
  {
    slug: 'tatil/almanya',
    title: 'Almanya Tatil Planlayıcı',
    navLabel: 'Tatil Planlayıcı: Almanya',
    description: 'Eyaletini ve tarih aralığını seç; toplam tatili, gereken izin günlerini ve resmi tatilleri gör.',
    category: 'Yaşam ve Destek',
    kind: 'planner',
    access: 'none',
    icon: Sun,
    ctaLabel: 'Tatilini planla',
    meta: 'Planlayıcı',
    spotlight: 'Köprü günlerini ve gereken izin gününü birlikte gösterir.',
    navOrder: 11,
    homeOrder: 7,
  },
  {
    slug: 'tatil/turkiye',
    title: 'Türkiye Tatil Planlayıcı',
    navLabel: 'Tatil Planlayıcı: Türkiye',
    description: 'Seçtiğin tarih aralığında Türkiye’deki resmi tatilleri ve izinden gidecek günleri hesapla.',
    category: 'Yaşam ve Destek',
    kind: 'planner',
    access: 'none',
    icon: TreePalm,
    ctaLabel: 'Tatilini planla',
    meta: 'Planlayıcı',
    spotlight: 'İş gününe denk gelen resmi tatilleri ve köprü ihtimalini gösterir.',
    navOrder: 12,
  },
  {
    slug: 'hizmet-rehberi',
    title: 'Türkçe Hizmet Rehberi',
    navLabel: 'Türkçe Hizmet Rehberi',
    description: 'Almanya’da Türkçe hizmet veren doktor, avukat ve diğer uzmanları şehre göre bul.',
    category: 'Yaşam ve Destek',
    kind: 'directory',
    access: 'none',
    icon: BookUser,
    ctaLabel: 'Uzman bul',
    meta: 'Rehber',
    spotlight: 'Şehir ve uzmanlık alanına göre süzülebilen liste sunar.',
    navOrder: 13,
    homeOrder: 5,
  },
  {
    slug: 'is-ilanlari',
    title: 'İşe Alım Firmaları',
    navLabel: 'İşe Alım Firmaları',
    description: 'Almanya’daki işe alım ajanslarını, İngilizce işe alan şirketleri ve kariyer platformlarını incele.',
    category: 'Kariyer ve Gelir',
    kind: 'directory',
    access: 'none',
    icon: Building2,
    ctaLabel: 'Listeyi incele',
    meta: 'Rehber',
    spotlight: 'Alana göre süzülebilen ajans ve platform listesi sunar.',
    navOrder: 14,
    homeOrder: 8,
  },
];

function withDerived(entry: EntryInput): ToolRegistryEntry {
  return { ...entry, href: `/${entry.slug}`, gated: entry.access !== 'none' };
}

export const TOOL_REGISTRY: readonly ToolRegistryEntry[] = [
  ...TOOL_CATALOG.map(catalogEntry),
  ...HAND_WRITTEN_TOOLS,
].map(withDerived);

export const TOOLS_HUB_HREF = '/almanya-araclari';

export function getToolEntry(slug: string): ToolRegistryEntry | null {
  const normalized = slug.replace(/^\/+/, '');
  return TOOL_REGISTRY.find((entry) => entry.slug === normalized) ?? null;
}

/** Tools in the header drawer, in drawer order. */
export function getNavTools(): ToolRegistryEntry[] {
  return TOOL_REGISTRY.filter((entry) => entry.navOrder !== undefined).sort(
    (a, b) => (a.navOrder ?? 0) - (b.navOrder ?? 0),
  );
}

/** Curated home grid, in home order. */
export function getHomeTools(): ToolRegistryEntry[] {
  return TOOL_REGISTRY.filter((entry) => entry.homeOrder !== undefined).sort(
    (a, b) => (a.homeOrder ?? 0) - (b.homeOrder ?? 0),
  );
}

/** Tool URLs where some step needs a free account (lib/utils/gated-routes.ts). */
export function getGatedToolHrefs(): string[] {
  return TOOL_REGISTRY.filter((entry) => entry.gated).map((entry) => entry.href);
}

export const TOOL_ACCESS_LABELS: Record<ToolAccess, string> = {
  login: 'Ücretsiz üyelikle',
  'after-3': 'İlk 3 soru açık',
  none: 'Herkese açık',
};
