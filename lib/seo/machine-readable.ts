import {
  TOOL_ACCESS_LABELS,
  TOOL_CATEGORY_ORDER,
  TOOL_REGISTRY,
  TOOLS_HUB_HREF,
  type ToolRegistryEntry,
} from '@/lib/tools/registry';
import { CONTACT_INFO, SITE_NAME, SITE_URL, SOCIAL_LINKS } from '@/lib/utils/constants';

/**
 * llms.txt and the /ai/*.json files, generated from the tool registry so a new
 * tool, a renamed page or a changed login rule shows up everywhere at once.
 * Pure functions: the route handlers pass in which content hubs are empty.
 */

export interface MachineReadableOptions {
  /** Hrefs of empty content hubs (e.g. /blog), left out of every file. */
  hiddenHrefs?: readonly string[];
  siteUrl?: string;
}

interface SiteLink {
  href: string;
  title: string;
  description: string;
}

const SUMMARY =
  "Almanya'da yaşayan veya Almanya'ya taşınmayı planlayan Türkler için Türkçe rehberler, editör incelemesinden geçen haberler, maaş ve vize gibi konularda pratik araçlar ve bir WhatsApp topluluğu. Tüm içerik Türkçedir.";

export const ACCESS_NOTE =
  'Hesaplayıcılar ücretsiz üyelikle kullanılır. Soru-cevap araçlarının ilk 3 sorusu girişsiz açıktır; sonuç için ücretsiz giriş gerekir. Tatil planlayıcıları, hizmet rehberi ve işe alım firmaları listesi herkese açıktır.';

const CONTENT_LINKS: readonly SiteLink[] = [
  {
    href: '/rehber',
    title: 'Rehber',
    description: "Almanya'da yaşam, iş, konut, eğitim ve bürokrasi üzerine rehber makaleleri.",
  },
  {
    href: '/haberler',
    title: 'Haberler',
    description:
      "Almanya'daki Türkleri ilgilendiren güncel haberler; her haber editör incelemesinden geçer ve kaynağıyla verilir. RSS: /feed.xml",
  },
  {
    href: '/kariyer',
    title: 'Kariyer Rehberi',
    description: 'Maaş hesaplama, StepStone karşılaştırması, iş bulma olasılığı ve iş arama adımları.',
  },
  {
    href: '/almanyada-yasam',
    title: "Almanya'da Yaşam",
    description: "Almanya'da günlük yaşam, kültür ve uyum içerikleri.",
  },
  {
    href: '/belgeler',
    title: 'Yararlı Belgeler',
    description: "Almanya'da en sık gereken resmî belgeler (Anmeldung, Aufenthaltstitel, Steuer-ID, Führungszeugnis).",
  },
  {
    href: '/blog',
    title: 'Blog',
    description: 'Topluluktan yazarların köşe yazıları ve Almanya notları. RSS: /blog/feed.xml',
  },
  {
    href: '/blog/yazar/almanya101',
    title: 'almanya101 (editör ekibi)',
    description: 'Rehber ve haber içeriklerini hazırlayan ve güncelleyen editör ekibinin yazar sayfası.',
  },
];

const ABOUT_LINKS: readonly SiteLink[] = [
  {
    href: '/topluluk',
    title: 'Topluluk',
    description: "Almanya'daki Türklerin WhatsApp grubu ve Telegram duyuru kanalı.",
  },
  { href: '/yayin-ilkeleri', title: 'Yayın İlkeleri', description: 'Kaynaklar, editör incelemesi, yapay zekâ kullanımı ve düzeltmeler.' },
  { href: '/hakkimizda', title: 'Hakkımızda', description: 'almanya101 ekibi ve değerleri.' },
  { href: '/iletisim', title: 'İletişim', description: 'İletişim, konu önerisi ve düzeltme bildirimi.' },
];

function base(options: MachineReadableOptions): string {
  return (options.siteUrl ?? SITE_URL).replace(/\/+$/, '');
}

function absolute(href: string, options: MachineReadableOptions): string {
  return `${base(options)}${href}`;
}

/** Turns the relative feed paths inside a description into absolute URLs. */
function absoluteFeeds(text: string, options: MachineReadableOptions): string {
  return text.replace(/(RSS: )(\/\S+)/g, (_, label: string, path: string) => `${label}${absolute(path, options)}`);
}

function visible(links: readonly SiteLink[], options: MachineReadableOptions): SiteLink[] {
  const hidden = new Set(options.hiddenHrefs ?? []);
  return links.filter((link) => !hidden.has(link.href));
}

/** Registry tools grouped in hub order; categories without tools are dropped. */
export function toolsByCategory(): Array<{ category: string; tools: ToolRegistryEntry[] }> {
  return TOOL_CATEGORY_ORDER.map((category) => ({
    category,
    tools: TOOL_REGISTRY.filter((tool) => tool.category === category),
  })).filter((group) => group.tools.length > 0);
}

function linkLine(title: string, url: string, description: string): string {
  return `- [${title}](${url}): ${description}`;
}

export function buildLlmsTxt(options: MachineReadableOptions = {}): string {
  const lines: string[] = [`# ${SITE_NAME}`, '', `> ${SUMMARY}`, '', `Erişim: ${ACCESS_NOTE}`, ''];

  for (const { category, tools } of toolsByCategory()) {
    lines.push(`## Araçlar: ${category}`, '');
    for (const tool of tools) {
      lines.push(linkLine(tool.title, absolute(tool.href, options), `${tool.description} (${TOOL_ACCESS_LABELS[tool.access]})`));
    }
    lines.push('');
  }

  lines.push('## İçerik', '');
  for (const link of visible(CONTENT_LINKS, options)) {
    lines.push(linkLine(link.title, absolute(link.href, options), absoluteFeeds(link.description, options)));
  }
  lines.push('', '## Topluluk ve kurumsal', '');
  for (const link of visible(ABOUT_LINKS, options)) {
    lines.push(linkLine(link.title, absolute(link.href, options), link.description));
  }
  lines.push(
    '',
    '## Makine tarafından okunabilir dosyalar',
    '',
    linkLine('Site özeti', absolute('/ai/summary.json', options), 'Kapsam, bölümler, akışlar ve iletişim.'),
    linkLine('Araç listesi', absolute('/ai/service.json', options), 'Bütün araçlar, kategorileri ve erişim kuralları.'),
    linkLine('Sık sorulan sorular', absolute('/ai/faq.json', options), 'Site hakkında kısa sorular ve cevaplar.'),
    linkLine('Site haritası', absolute('/sitemap.xml', options), 'Dizine eklenebilir bütün sayfalar.'),
    '',
    '## Atıf',
    '',
    'Kaynak gösterirken yazar, yayın tarihi ve URL belirt. Araç sonuçları ve içerikler genel bilgilendirme amaçlıdır; resmî ve hukuki kararlar için yetkili kurumlara danışılmalıdır.',
    '',
  );

  return lines.join('\n');
}

export function buildAiService(options: MachineReadableOptions = {}) {
  return {
    name: SITE_NAME,
    url: base(options),
    language: 'tr',
    pricing: 'Ücretsiz',
    access: ACCESS_NOTE,
    tools_hub: absolute(TOOLS_HUB_HREF, options),
    services: toolsByCategory().flatMap(({ tools }) =>
      tools.map((tool) => ({
        name: tool.title,
        url: absolute(tool.href, options),
        description: tool.description,
        category: tool.category,
        kind: tool.kind,
        access: tool.access,
        access_label: TOOL_ACCESS_LABELS[tool.access],
      })),
    ),
  };
}

export function buildAiSummary(options: MachineReadableOptions = {}) {
  const sectionKey = (href: string) => href.replace(/^\//, '').replace(/[/-]/g, '_');
  const sections = Object.fromEntries(
    [
      ...visible(CONTENT_LINKS, options),
      { href: TOOLS_HUB_HREF, title: 'Araçlar', description: '' },
      ...visible(ABOUT_LINKS, options),
    ].map((link) => [sectionKey(link.href), absolute(link.href, options)]),
  );
  const hidden = new Set(options.hiddenHrefs ?? []);

  return {
    name: SITE_NAME,
    url: base(options),
    language: 'tr',
    description: SUMMARY,
    audience: "Almanya'da yaşayan veya Almanya'ya taşınmayı planlayan Türkçe konuşan kişiler",
    location: CONTACT_INFO.address,
    contact: CONTACT_INFO.email,
    topics: ['Anmeldung ve bürokrasi', 'vize ve oturum izni', 'maaş ve vergi', 'banka ve sigorta', 'iş arama', 'vatandaşlık'],
    tool_count: TOOL_REGISTRY.length,
    sections,
    feeds: {
      rss: absolute('/feed.xml', options),
      ...(hidden.has('/blog') ? {} : { blog_rss: absolute('/blog/feed.xml', options) }),
    },
    llms_txt: absolute('/llms.txt', options),
    sameAs: Object.values(SOCIAL_LINKS),
  };
}

export function buildAiFaq(options: MachineReadableOptions = {}) {
  const hidden = new Set(options.hiddenHrefs ?? []);
  const categories = toolsByCategory().map(({ category }) => category);
  const faq: Array<{ question: string; answer: string; url?: string }> = [
    {
      question: 'almanya101 nedir?',
      answer:
        "almanya101, Almanya'da yaşayan veya Almanya'ya taşınmayı planlayan Türkler için hazırlanmış Türkçe bir rehber, haber ve araç platformudur.",
    },
    { question: 'almanya101 ücretli mi?', answer: `Hayır, her şey ücretsizdir. ${ACCESS_NOTE}` },
    {
      question: 'Hangi araçlar var?',
      answer: `${TOOL_REGISTRY.length} araç var; kategoriler: ${categories.join(', ')}. Maaş hesaplama, vize, banka ve sigorta seçimi, para transferi, vatandaşlık testi, tatil planlayıcı ve hizmet rehberi bunlardan bazılarıdır.`,
      url: absolute(TOOLS_HUB_HREF, options),
    },
    {
      question: 'İçerikler nasıl hazırlanıyor?',
      answer:
        'Rehberler resmî kaynaklara dayanır. Haber adayları otomatik toplanır ve yapay zekâ ile taslak özet hazırlanabilir, ancak her haber editör incelemesinden sonra kaynağıyla birlikte yayınlanır.',
      url: absolute('/yayin-ilkeleri', options),
    },
    ...(hidden.has('/blog')
      ? []
      : [
          {
            question: 'almanya101 blog nedir?',
            answer:
              'Blog, topluluktan yazarların köşe yazılarını ve Almanya notlarını bir araya getirir. Her yazının yazarı ve tarihi görünür.',
            url: absolute('/blog', options),
          },
        ]),
    {
      question: 'Topluluk nerede buluşuyor?',
      answer: 'almanya101 topluluğu bir WhatsApp grubunda buluşur; duyurular Telegram kanalında da paylaşılır.',
      url: absolute('/topluluk', options),
    },
    { question: 'İçerikler hangi dilde?', answer: 'Tüm içerik Türkçedir.' },
    {
      question: 'almanya101 ile nasıl iletişime geçebilirim?',
      answer: `${CONTACT_INFO.email} adresine yazabilir veya iletişim sayfasını kullanabilirsin.`,
      url: absolute('/iletisim', options),
    },
    {
      question: 'Araçların sonuçları resmî tavsiye midir?',
      answer: 'Hayır. Araçlar yol gösterici tahminler verir; resmî ve hukuki kararlar için yetkili kurumlara danışılmalıdır.',
    },
  ];

  return { name: `${SITE_NAME} SSS`, url: base(options), language: 'tr', faq };
}
