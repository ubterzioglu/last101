import type { ProviderType } from '@/lib/rehber/types';

/**
 * Lean, serialisable provider record for the public directory. Built on the
 * server from the `providers` table; the client only filters these.
 */
export interface DirectoryProvider {
  id: string;
  type: ProviderType;
  name: string;
  /** City as stored, e.g. "Berlin-Mitte". */
  city: string;
  /** Slug of the normalised city ("berlin"); used for filters and city pages. */
  citySlug: string;
  address?: string;
  phone?: string;
  website?: string;
  appointmentUrl?: string;
  description?: string;
  tagIds?: string[];
}

export interface DirectoryCity {
  slug: string;
  name: string;
  count: number;
}

export interface DirectoryTag {
  id: string;
  type: string;
  label: string;
}

export interface DirectorySummary {
  total: number;
  /** Per category key (`tamir` groups the repair subtypes). */
  categoryCounts: Record<string, number>;
  /** Every normalised city, sorted by name. */
  cities: DirectoryCity[];
  /** Cities that get their own page (enough records, real city name). */
  cityPages: DirectoryCity[];
  /** Only tags at least one provider uses. */
  tags: DirectoryTag[];
}

export interface ProviderDirectory extends DirectorySummary {
  providers: DirectoryProvider[];
}

export interface DirectoryFilters {
  category: ProviderType | 'all';
  citySlug: string;
  query: string;
  tagIds: readonly string[];
}

export const EMPTY_FILTERS: DirectoryFilters = { category: 'all', citySlug: '', query: '', tagIds: [] };

/** A city needs this many records for its own page. */
export const CITY_PAGE_MIN_PROVIDERS = 3;

const DESCRIPTION_MAX_LENGTH = 220;
const TAMIRCI_TYPES: readonly ProviderType[] = ['tamirci_otomobil', 'tamirci_tesisat', 'tamirci_boyaci'];

/** Cities whose districts are stored as "Berlin-Mitte", "München-Riem" and so on. */
const DISTRICT_PARENTS = ['Berlin', 'München', 'Duisburg', 'Mainz', 'Frankfurt', 'Stuttgart', 'Mönchengladbach', 'Köln'];

/** Spelling variants and typos in the data, keyed by lower-case name. */
const CITY_ALIASES: Record<string, string> = {
  frankfurt: 'Frankfurt am Main',
  'offenbach a.m.': 'Offenbach am Main',
  'bad oeyenhausen': 'Bad Oeynhausen',
  heidenheim: 'Heidenheim an der Brenz',
};

const SLUG_CHARACTERS: Record<string, string> = {
  ä: 'ae',
  ö: 'oe',
  ü: 'ue',
  ß: 'ss',
  ı: 'i',
  ş: 's',
  ç: 'c',
  ğ: 'g',
};

export function categoryKey(type: ProviderType): ProviderType {
  return TAMIRCI_TYPES.includes(type) ? 'tamir' : type;
}

/**
 * City name without district or translation: "München – Münih" -> "München",
 * "Berlin-Mitte" -> "Berlin", "Frankfurt" -> "Frankfurt am Main".
 */
export function normalizeCityName(raw: string): string {
  let name = raw.trim().replace(/\s+/g, ' ');
  name = name.split(/\s[–—-]\s/)[0].trim();

  for (const parent of DISTRICT_PARENTS) {
    if (name !== parent && (name.startsWith(`${parent}-`) || name.startsWith(`${parent} `))) {
      name = parent;
      break;
    }
  }

  return CITY_ALIASES[name.toLocaleLowerCase('de-DE')] ?? name;
}

/** URL slug with German transliteration: "Düsseldorf" -> "duesseldorf". */
export function citySlug(name: string): string {
  return name
    .toLocaleLowerCase('tr-TR')
    .replace(/[äöüßışçğ]/g, (character) => SLUG_CHARACTERS[character] ?? character)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Real city names only: no region codes ("NRW") or labels such as "Türkiye'den Avukatlar". */
export function isCityPageCandidate(name: string): boolean {
  if (name.length < 3 || /^[A-ZÄÖÜ]{2,3}$/.test(name)) return false;
  if (/türkiye|turkey|online/i.test(name)) return false;
  return /^\p{Lu}/u.test(name) && !/[()]/.test(name);
}

/** Shortens long public notes at a word boundary. */
export function shortenDescription(text: string, max: number = DESCRIPTION_MAX_LENGTH): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).replace(/[\s,.;:]+$/, '')}…`;
}

/** Lower-case, diacritic-free text so "dusseldorf" also finds "Düsseldorf". */
export function foldForSearch(value: string): string {
  return value
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '');
}

function completeness(provider: DirectoryProvider): number {
  return [provider.phone, provider.website, provider.address, provider.description].filter(Boolean).length;
}

/** Records with more ways to get in touch first, then alphabetical. */
export function compareProviders(a: DirectoryProvider, b: DirectoryProvider): number {
  return completeness(b) - completeness(a) || a.name.localeCompare(b.name, 'tr-TR');
}

function matchesQuery(provider: DirectoryProvider, foldedQuery: string): boolean {
  if (!foldedQuery) return true;
  const haystack = foldForSearch(
    [provider.name, provider.city, provider.address ?? '', provider.description ?? ''].join(' ')
  );
  return haystack.includes(foldedQuery);
}

function matchesTags(provider: DirectoryProvider, tagIds: readonly string[]): boolean {
  if (tagIds.length === 0) return true;
  return tagIds.some((tagId) => provider.tagIds?.includes(tagId));
}

export function filterProviders(
  providers: readonly DirectoryProvider[],
  filters: DirectoryFilters
): DirectoryProvider[] {
  const foldedQuery = foldForSearch(filters.query.trim());
  return providers.filter(
    (provider) =>
      (filters.category === 'all' || categoryKey(provider.type) === filters.category) &&
      (!filters.citySlug || provider.citySlug === filters.citySlug) &&
      matchesQuery(provider, foldedQuery) &&
      matchesTags(provider, filters.tagIds)
  );
}

/** Category counts under the city and search filters (tags only narrow the selected category). */
export function countByCategory(
  providers: readonly DirectoryProvider[],
  filters: DirectoryFilters
): Record<string, number> {
  const foldedQuery = foldForSearch(filters.query.trim());
  const counts: Record<string, number> = { total: 0 };

  for (const provider of providers) {
    if (filters.citySlug && provider.citySlug !== filters.citySlug) continue;
    if (!matchesQuery(provider, foldedQuery)) continue;
    const key = categoryKey(provider.type);
    if (filters.category === key && !matchesTags(provider, filters.tagIds)) continue;
    counts.total += 1;
    counts[key] = (counts[key] ?? 0) + 1;
  }

  return counts;
}

/** Cities, category counts and used tags for a provider list. */
export function summarizeDirectory(
  providers: readonly DirectoryProvider[],
  tags: readonly DirectoryTag[]
): DirectorySummary {
  const categoryCounts: Record<string, number> = { total: providers.length };
  const cityMap = new Map<string, { names: Map<string, number>; count: number }>();
  const usedTagIds = new Set<string>();

  for (const provider of providers) {
    const key = categoryKey(provider.type);
    categoryCounts[key] = (categoryCounts[key] ?? 0) + 1;
    provider.tagIds?.forEach((tagId) => usedTagIds.add(tagId));

    const entry = cityMap.get(provider.citySlug) ?? { names: new Map<string, number>(), count: 0 };
    const name = normalizeCityName(provider.city);
    entry.names.set(name, (entry.names.get(name) ?? 0) + 1);
    entry.count += 1;
    cityMap.set(provider.citySlug, entry);
  }

  const cities: DirectoryCity[] = [...cityMap.entries()]
    .filter(([slug]) => slug.length > 0)
    .map(([slug, entry]) => {
      const [name] = [...entry.names.entries()].sort((a, b) => b[1] - a[1])[0];
      return { slug, name, count: entry.count };
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'tr-TR'));

  const cityPages = cities
    .filter((city) => city.count >= CITY_PAGE_MIN_PROVIDERS && isCityPageCandidate(city.name))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'tr-TR'));

  return {
    total: providers.length,
    categoryCounts,
    cities,
    cityPages,
    tags: tags.filter((tag) => usedTagIds.has(tag.id)),
  };
}

const CATEGORY_PLURALS: Partial<Record<ProviderType, string>> = {
  doctor: 'doktor',
  lawyer: 'avukat',
  terapist: 'terapist',
  ebe: 'ebe ve hemşire',
  tamir: 'tamirci',
  nakliyat: 'nakliyat firması',
  sigorta: 'sigortacı',
  vergi_danismani: 'vergi danışmanı',
  berber: 'berber',
  kuafor: 'kuaför',
  surucu_kursu: 'sürücü kursu',
  restaurant: 'restoran',
  cafe: 'kafe',
  market: 'market',
  kasap: 'kasap',
  bakery: 'fırın ve pastane',
};

/** "776 doktor ve 177 avukat": categories with records, largest first. */
export function describeCategoryCounts(counts: Record<string, number>): string {
  const parts = Object.entries(counts)
    .filter(([key, count]) => key !== 'total' && count > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([key, count]) => `${count.toLocaleString('tr-TR')} ${CATEGORY_PLURALS[key as ProviderType] ?? 'kayıt'}`);

  if (parts.length <= 1) return parts.join('');
  return `${parts.slice(0, -1).join(', ')} ve ${parts[parts.length - 1]}`;
}

/** Plural of the last word in a list ("doktor ve avukatlar"). */
const CATEGORY_PLURAL_FORMS: Partial<Record<ProviderType, string>> = {
  doctor: 'doktorlar',
  lawyer: 'avukatlar',
  terapist: 'terapistler',
  ebe: 'ebe ve hemşireler',
  tamir: 'tamirciler',
  nakliyat: 'nakliyat firmaları',
  sigorta: 'sigortacılar',
  vergi_danismani: 'vergi danışmanları',
  berber: 'berberler',
  kuafor: 'kuaförler',
  surucu_kursu: 'sürücü kursları',
  restaurant: 'restoranlar',
  cafe: 'kafeler',
  market: 'marketler',
  kasap: 'kasaplar',
  bakery: 'fırın ve pastaneler',
};

/** "doktor ve avukatlar": categories with records, largest first, for headings. */
export function describeCategories(counts: Record<string, number>): string {
  const keys = Object.entries(counts)
    .filter(([key, count]) => key !== 'total' && count > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([key]) => key as ProviderType);

  if (keys.length === 0) return 'uzmanlar';
  const last = CATEGORY_PLURAL_FORMS[keys[keys.length - 1]] ?? 'uzmanlar';
  if (keys.length === 1) return last;
  const leading = keys.slice(0, -1).map((key) => CATEGORY_PLURALS[key] ?? 'uzman');
  return `${leading.join(', ')} ve ${last}`;
}
