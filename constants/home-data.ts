/**
 * Home page data constants
 * Extracted from app/page.tsx for maintainability
 */

import type { LucideIcon } from 'lucide-react';
import type { AlmTone } from '@/constants/design-tokens';
import { TOOL_ACCESS_LABELS, getHomeTools, type ToolRegistryEntry } from '@/lib/tools/registry';

export type HomeToolGroupId = 'tasinmadan-once' | 'is-ve-maas' | 'yasarken';

/** One tile of the curated home tool grid (shape-compatible with the site ServiceItem). */
export interface HomeLinkItem {
  href: string;
  title: string;
  description: string;
  icon: LucideIcon;
  /** How the tool opens, e.g. "İlk 3 soru açık". */
  meta: string;
  group: HomeToolGroupId;
}

export interface HomeToolGroup {
  id: HomeToolGroupId;
  title: string;
  tone: AlmTone;
  /** Registry slugs, in display order. */
  slugs: readonly string[];
}

export interface HomeIntentItem {
  label: string;
  href: string;
}

export interface HomeFaqItem {
  question: string;
  answer: string;
}

/**
 * The home page shows a curated set of tools (registry `homeOrder`), grouped
 * by what the visitor is trying to do; the hub lists the rest.
 */
export const HOME_TOOL_GROUPS: readonly HomeToolGroup[] = [
  {
    id: 'tasinmadan-once',
    title: 'Taşınmadan önce',
    tone: 'blue',
    slugs: ['almanya-yolunu-sec', 'vize-secim', 'almanyaya-hazir-misin'],
  },
  { id: 'is-ve-maas', title: 'İş ve maaş', tone: 'green', slugs: ['maas-hesaplama', 'is-ilanlari'] },
  {
    id: 'yasarken',
    title: "Almanya'da yaşarken",
    tone: 'orange',
    slugs: ['banka-secim', 'hizmet-rehberi', 'tatil/almanya'],
  },
];

function toHomeLinkItem(tool: ToolRegistryEntry, group: HomeToolGroupId): HomeLinkItem {
  return {
    href: tool.href,
    title: tool.title,
    description: tool.description,
    icon: tool.icon,
    meta: TOOL_ACCESS_LABELS[tool.access],
    group,
  };
}

const HOME_TOOLS = getHomeTools();

/** Curated home tiles, grouped and ordered as in HOME_TOOL_GROUPS. */
export const HOMEPAGE_ITEMS: HomeLinkItem[] = HOME_TOOL_GROUPS.flatMap((group) =>
  group.slugs.flatMap((slug) => {
    const tool = HOME_TOOLS.find((entry) => entry.slug === slug);
    return tool ? [toHomeLinkItem(tool, group.id)] : [];
  }),
);

/**
 * Publication dates of the home page itself: rendered in the footer note and
 * in the WebPage JSON-LD (one source, so the two never drift apart).
 */
export const HOME_PAGE_DATES = {
  published: '2026-01-01',
  modified: '2026-12-30',
} as const;

/** Turkish long date for an ISO day, e.g. '2026-12-30' -> '30 Aralık 2026'. */
export function formatHomeDate(isoDay: string, options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' }): string {
  return new Date(`${isoDay}T00:00:00Z`).toLocaleDateString('tr-TR', { ...options, timeZone: 'UTC' });
}

export const HOME_INTENT_ITEMS: HomeIntentItem[] = [
  { label: "Almanya'ya taşınıyorum", href: '/almanya-yolunu-sec' },
  { label: 'İş arıyorum', href: '/is-ilanlari' },
  { label: 'Maaşımı hesaplayacağım', href: '/maas-hesaplama' },
  { label: 'Belgelerimi hazırlıyorum', href: '/belgeler' },
];

export const HOME_GUIDE_STEPS: string[] = [
  'Adres kaydı (Anmeldung)',
  'Vergi kimlik numarası (Steuer-ID)',
  'Sağlık sigortası (Krankenversicherung)',
  'Banka hesabı açma',
  'Telefon hattı ve internet',
  'Oturum izni (Aufenthaltstitel)',
];

/** Rendered in the FAQ section and in the FAQ JSON-LD (values must stay in sync). */
export const HOMEPAGE_FAQ_ITEMS: HomeFaqItem[] = [
  {
    question: "Almanya'ya yeni taşınan biri önce hangi adımları tamamlamalı?",
    answer:
      "İlk haftalarda adres kaydı, vergi numarası, sağlık sigortası, banka hesabı ve telefon hattı gibi temel adımları tamamlamak gerekir. Adres kaydı yasal olarak 14 gün içinde yapılmalıdır ve randevu bulunabildiğinde genellikle birkaç hafta içinde tamamlanır; oturum izni süreci ise yabancılar dairesinin yoğunluğuna göre birkaç haftadan birkaç aya kadar uzayabilir. Ardından oturum süreci, iş arama planı ve günlük yaşam maliyetleri için güvenilir kaynaklarla ilerlemek en sağlıklı yoldur.",
  },
  {
    question: 'Almanya iş bulma sürecinde hangi kaynaklara odaklanmalıyım?',
    answer:
      "İş ilanı platformları, sektör bazlı topluluklar, LinkedIn bağlantıları ve Almanca özgeçmiş hazırlığı birlikte yürütülmelidir. İlk mülakat davetine kadar gereken başvuru sayısı sektöre ve profile göre değişir; bu yüzden sadece ilan bakmak yerine profilinizi, belgelerinizi ve başvuru stratejinizi aynı anda güçlendirmek daha hızlı sonuç verir.",
  },
  {
    question: 'Almanya101 hangi konularda yardımcı olur?',
    answer:
      "Almanya101; yaşam rehberleri, iş ilanları, belgeler, uzman önerileri, araçlar ve topluluk bağlantılarıyla taşınma ve yerleşme sürecini daha net hale getirir. Destatis Mikrozensus 2025 ilk sonuçlarına göre yaklaşık 3 milyon Türk kökenli insanın yaşadığı Almanya'da, doğru bilgiye hızlı erişim kritik öneme sahiptir. Amaç tek bir içerik değil, karar vermeyi kolaylaştıran bütüncül bir yol haritası sunmaktır.",
  },
  {
    question: 'Topluluk neden önemli?',
    answer:
      "Yeni bir ülkede doğru insanlara hızlı ulaşmak zaman ve hata maliyetini ciddi biçimde azaltır. Deneyim paylaşımı, güncel tavsiyeler ve doğru yönlendirmeler; özellikle ilk aylarda resmi işlemlerden iş arayışına kadar birçok konuda fark yaratır.",
  },
  {
    question: "Almanya'ya taşınırken en sık yapılan hatalar neler?",
    answer:
      "En yaygın hatalar: adres kaydı süresini kaçırmak (14 gün sınırı var), sağlık sigortası seçimini ertelemek, Almanca özgeçmiş hazırlamadan başvuru yapmak ve kira sözleşmesi okumadan imzalamaktır. Adres kaydını zamanında yaptırmayanlar, vergi numarası gecikmesi nedeniyle maaş ödemelerinde sorun yaşayabilir. Bu tür sorunların çözümü için topluluk kanallarımızda güncel deneyimler paylaşılmaktadır.",
  },
];
