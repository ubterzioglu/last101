import { describe, expect, it } from 'vitest';
import {
  AGENCY_CATEGORIES,
  ALL_CATEGORIES,
  ALL_SUB_CATEGORIES,
  EMPTY_AGENCY_FILTERS,
  filterAgencies,
  subCategoryOptions,
  type DirectoryAgency,
} from '@/components/sections/agency-directory';
import { RECRUITMENT_AGENCIES } from '@/constants/recruitment-agencies';

const AGENCIES: DirectoryAgency[] = RECRUITMENT_AGENCIES.map((agency, index) => ({
  id: String(index + 1),
  name: agency.name,
  url: agency.url,
  description: agency.description,
  category: agency.category ?? '',
  subCategory: agency.subCategory ?? '',
}));

describe('agency directory', () => {
  it('puts every record in one of the three categories with a sub-category', () => {
    for (const agency of AGENCIES) {
      expect(AGENCY_CATEGORIES, agency.name).toContain(agency.category);
      expect(agency.subCategory, agency.name).not.toBe('');
    }
  });

  it('offers only sub-categories that have records, and they cover the whole category', () => {
    for (const category of AGENCY_CATEGORIES) {
      const options = subCategoryOptions(AGENCIES, category);
      expect(options.every((option) => option.count > 0)).toBe(true);
      expect(options.reduce((sum, option) => sum + option.count, 0)).toBe(
        AGENCIES.filter((agency) => agency.category === category).length,
      );
    }
    expect(subCategoryOptions(AGENCIES, ALL_CATEGORIES)).toEqual([]);
  });

  it('filters by sub-category exactly', () => {
    const [first] = subCategoryOptions(AGENCIES, 'İş ve Kariyer Platformları');
    const result = filterAgencies(AGENCIES, {
      search: '',
      category: 'İş ve Kariyer Platformları',
      subCategory: first.value,
    });
    expect(result).toHaveLength(first.count);
  });

  it('searches case- and diacritic-insensitively', () => {
    const randstad = filterAgencies(AGENCIES, { ...EMPTY_AGENCY_FILTERS, search: 'RANDSTAD' });
    expect(randstad.map((agency) => agency.name)).toContain('Randstad');
    expect(filterAgencies(AGENCIES, { ...EMPTY_AGENCY_FILTERS, search: 'kuresel' }).length).toBeGreaterThan(0);
  });

  it('returns everything without filters', () => {
    expect(filterAgencies(AGENCIES, EMPTY_AGENCY_FILTERS)).toHaveLength(AGENCIES.length);
    expect(EMPTY_AGENCY_FILTERS.subCategory).toBe(ALL_SUB_CATEGORIES);
  });
});
