/**
 * Pure helpers for the recruitment directory on /is-ilanlari: the lean record
 * the page sends to the client, filtering and the sub-category options that
 * actually have entries.
 */

export interface DirectoryAgency {
  id: string;
  name: string;
  url: string;
  description: string;
  category: string;
  subCategory: string;
}

export const ALL_CATEGORIES = 'Tüm Kategoriler';
export const ALL_SUB_CATEGORIES = 'Tümü';
export const AGENCY_PAGE_SIZE = 24;

export const AGENCY_CATEGORIES = [
  'İş Bulma Ajansları',
  'İngilizce İşe Alan Şirketler',
  'İş ve Kariyer Platformları',
] as const;

export interface AgencyFilters {
  search: string;
  category: string;
  subCategory: string;
}

export const EMPTY_AGENCY_FILTERS: AgencyFilters = {
  search: '',
  category: ALL_CATEGORIES,
  subCategory: ALL_SUB_CATEGORIES,
};

function fold(value: string): string {
  return value
    .toLocaleLowerCase('tr-TR')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ı/g, 'i');
}

export function filterAgencies(agencies: readonly DirectoryAgency[], filters: AgencyFilters): DirectoryAgency[] {
  const query = fold(filters.search.trim());
  return agencies.filter((agency) => {
    if (filters.category !== ALL_CATEGORIES && agency.category !== filters.category) return false;
    if (filters.subCategory !== ALL_SUB_CATEGORIES && agency.subCategory !== filters.subCategory) return false;
    if (!query) return true;
    return fold(`${agency.name} ${agency.description} ${agency.subCategory}`).includes(query);
  });
}

/** Sub-categories of one category that have entries, most entries first. */
export function subCategoryOptions(
  agencies: readonly DirectoryAgency[],
  category: string,
): Array<{ value: string; count: number }> {
  if (category === ALL_CATEGORIES) return [];
  const counts = new Map<string, number>();
  for (const agency of agencies) {
    if (agency.category === category && agency.subCategory) {
      counts.set(agency.subCategory, (counts.get(agency.subCategory) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value, 'tr'));
}

export function countByAgencyCategory(agencies: readonly DirectoryAgency[], category: string): number {
  return agencies.filter((agency) => agency.category === category).length;
}
