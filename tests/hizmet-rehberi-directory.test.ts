import { describe, expect, it } from 'vitest';
import {
  citySlug,
  countByCategory,
  describeCategories,
  describeCategoryCounts,
  EMPTY_FILTERS,
  filterProviders,
  isCityPageCandidate,
  normalizeCityName,
  shortenDescription,
  summarizeDirectory,
  type DirectoryProvider,
} from '@/app/(site)/hizmet-rehberi/directory';

function provider(overrides: Partial<DirectoryProvider> & { id: string; city: string }): DirectoryProvider {
  return {
    type: 'doctor',
    name: `Kayıt ${overrides.id}`,
    citySlug: citySlug(normalizeCityName(overrides.city)),
    ...overrides,
  };
}

describe('city normalisation', () => {
  it.each([
    ['München – Münih', 'München'],
    ['Berlin-Mitte', 'Berlin'],
    ['Berlin Reinickendorf/Hermsdorf', 'Berlin'],
    ['Stuttgart - Ost', 'Stuttgart'],
    ['Frankfurt', 'Frankfurt am Main'],
    ['Frankfurt-Bergen-Enkheim', 'Frankfurt am Main'],
    ['Frankfurt am Main', 'Frankfurt am Main'],
    ['Offenbach a.M.', 'Offenbach am Main'],
    ['Dortmund', 'Dortmund'],
  ])('%s -> %s', (raw, expected) => {
    expect(normalizeCityName(raw)).toBe(expected);
  });

  it('builds German-transliterated slugs', () => {
    expect(citySlug('Düsseldorf')).toBe('duesseldorf');
    expect(citySlug('Köln')).toBe('koeln');
    expect(citySlug('Frankfurt am Main')).toBe('frankfurt-am-main');
    expect(citySlug('Gießen')).toBe('giessen');
  });

  it('gives no city page to labels that are not cities', () => {
    expect(isCityPageCandidate('Türkiye’den Avukatlar')).toBe(false);
    expect(isCityPageCandidate('NRW')).toBe(false);
    expect(isCityPageCandidate('am Wiener Platz Köln (Mülheim)')).toBe(false);
    expect(isCityPageCandidate('Köln')).toBe(true);
  });
});

describe('directory summary and filters', () => {
  const providers = [
    provider({ id: '1', city: 'Berlin', name: 'Dr. Ayşe Kılıç', description: 'Dahiliye' }),
    provider({ id: '2', city: 'Berlin-Mitte', type: 'lawyer', name: 'Avukat Mehmet', tagIds: ['t-aile'] }),
    provider({ id: '3', city: 'Berlin – Neukölln', name: 'Dr. Can' }),
    provider({ id: '4', city: 'Düsseldorf', name: 'Dr. Deniz' }),
    provider({ id: '5', city: 'Türkiye’den Avukatlar', type: 'lawyer', name: 'Av. Ece' }),
    provider({ id: '6', city: 'Türkiye’den Avukatlar', type: 'lawyer', name: 'Av. Fatih' }),
    provider({ id: '7', city: 'Türkiye’den Avukatlar', type: 'lawyer', name: 'Av. Gül' }),
  ];
  const tags = [
    { id: 't-aile', type: 'lawyer', label: 'Aile Hukuku' },
    { id: 't-ceza', type: 'lawyer', label: 'Ceza Hukuku' },
  ];

  it('merges districts into one city and only offers real cities with enough records as pages', () => {
    const summary = summarizeDirectory(providers, tags);

    expect(summary.cities.find((city) => city.slug === 'berlin')).toEqual({ slug: 'berlin', name: 'Berlin', count: 3 });
    expect(summary.cityPages.map((city) => city.slug)).toEqual(['berlin']);
    expect(summary.categoryCounts).toMatchObject({ total: 7, doctor: 3, lawyer: 4 });
  });

  it('keeps only the tags providers use', () => {
    expect(summarizeDirectory(providers, tags).tags.map((tag) => tag.id)).toEqual(['t-aile']);
  });

  it('filters by city, category, folded search text and tags', () => {
    expect(filterProviders(providers, { ...EMPTY_FILTERS, citySlug: 'berlin' })).toHaveLength(3);
    expect(filterProviders(providers, { ...EMPTY_FILTERS, category: 'lawyer', citySlug: 'berlin' })).toHaveLength(1);
    expect(filterProviders(providers, { ...EMPTY_FILTERS, query: 'kilic' }).map((p) => p.id)).toEqual(['1']);
    expect(filterProviders(providers, { ...EMPTY_FILTERS, query: 'DUSSELDORF' }).map((p) => p.id)).toEqual(['4']);
    expect(
      filterProviders(providers, { ...EMPTY_FILTERS, category: 'lawyer', tagIds: ['t-aile'] }).map((p) => p.id)
    ).toEqual(['2']);
  });

  it('counts categories under the city filter', () => {
    expect(countByCategory(providers, { ...EMPTY_FILTERS, citySlug: 'berlin' })).toEqual({
      total: 3,
      doctor: 2,
      lawyer: 1,
    });
  });
});

describe('directory copy helpers', () => {
  it('describes categories largest first in Turkish', () => {
    expect(describeCategoryCounts({ total: 953, doctor: 776, lawyer: 177 })).toBe('776 doktor ve 177 avukat');
    expect(describeCategories({ total: 953, doctor: 776, lawyer: 177 })).toBe('doktor ve avukatlar');
    expect(describeCategories({ total: 5, lawyer: 5 })).toBe('avukatlar');
  });

  it('shortens long notes at a word boundary', () => {
    const long = 'kelime '.repeat(60);
    const short = shortenDescription(long, 50);

    expect(short.length).toBeLessThanOrEqual(51);
    expect(short.endsWith('…')).toBe(true);
    expect(shortenDescription('kısa not')).toBe('kısa not');
  });
});
