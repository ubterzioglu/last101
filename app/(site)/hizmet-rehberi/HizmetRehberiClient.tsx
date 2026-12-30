'use client';

import { useEffect, useMemo, useState } from 'react';
import { Chip } from '@/components/site/Chip';
import { PROVIDER_CATEGORIES, type ProviderType } from '@/lib/rehber/types';
import {
  countByCategory,
  EMPTY_FILTERS,
  filterProviders,
  type DirectoryFilters,
  type DirectoryProvider,
  type DirectorySummary,
} from './directory';
import { CategoryGrid, RehberFilters } from './RehberFilters';
import { RehberResults } from './RehberResults';

const DATA_URL = '/hizmet-rehberi/veri.json';
const LOAD_ERROR = 'Kayıtlar şu an yüklenemedi. Sayfayı yenileyip tekrar dene.';

interface HizmetRehberiClientProps {
  summary: Pick<DirectorySummary, 'total' | 'categoryCounts' | 'cities' | 'tags'>;
  /** First page of the default listing, rendered on the server. */
  initialProviders: DirectoryProvider[];
}

function isDefaultFilters(filters: DirectoryFilters): boolean {
  return (
    filters.category === EMPTY_FILTERS.category &&
    !filters.citySlug &&
    !filters.query.trim() &&
    filters.tagIds.length === 0
  );
}

/** Search, city, category and tag filters over the cached provider list. */
export default function HizmetRehberiClient({ summary, initialProviders }: HizmetRehberiClientProps) {
  const [filters, setFilters] = useState<DirectoryFilters>(EMPTY_FILTERS);
  const [allProviders, setAllProviders] = useState<DirectoryProvider[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch(DATA_URL, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json() as Promise<{ providers: DirectoryProvider[] }>;
      })
      .then((data) => setAllProviders(data.providers))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        console.error('[hizmet-rehberi]', error);
        setLoadError(LOAD_ERROR);
      });
    return () => controller.abort();
  }, []);

  const categories = useMemo(
    () => PROVIDER_CATEGORIES.filter((category) => (summary.categoryCounts[category.id] ?? 0) > 0),
    [summary.categoryCounts]
  );

  const tags = useMemo(
    () =>
      filters.category === 'all'
        ? []
        : summary.tags.filter((tag) => tag.type === filters.category || tag.type === 'common'),
    [filters.category, summary.tags]
  );

  const defaultView = isDefaultFilters(filters);
  const filteredProviders = useMemo(
    () => (allProviders ? filterProviders(allProviders, filters) : initialProviders),
    [allProviders, filters, initialProviders]
  );
  const counts = useMemo(
    () => (allProviders ? countByCategory(allProviders, filters) : summary.categoryCounts),
    [allProviders, filters, summary.categoryCounts]
  );

  const total = allProviders ? filteredProviders.length : summary.total;
  const waitingForData = !allProviders && !defaultView;

  const selectedCategory = categories.find((category) => category.id === filters.category) ?? null;
  const selectedCity = summary.cities.find((city) => city.slug === filters.citySlug) ?? null;

  const activeFilterPills = [
    selectedCity ? `Şehir: ${selectedCity.name}` : '',
    selectedCategory ? `Kategori: ${selectedCategory.label}` : '',
    filters.query.trim() ? `Arama: ${filters.query.trim()}` : '',
    filters.tagIds.length > 0 ? `Uzmanlık: ${filters.tagIds.length} seçili` : '',
  ].filter(Boolean);

  const update = (patch: Partial<DirectoryFilters>) => setFilters((current) => ({ ...current, ...patch }));
  const clearFilters = () => setFilters(EMPTY_FILTERS);
  const selectCategory = (category: ProviderType | 'all') => update({ category, tagIds: [] });
  const toggleTag = (tagId: string) =>
    setFilters((current) => ({
      ...current,
      tagIds: current.tagIds.includes(tagId)
        ? current.tagIds.filter((id) => id !== tagId)
        : [...current.tagIds, tagId],
    }));

  const filterKey = JSON.stringify(filters);

  return (
    <div className="space-y-10">
      <RehberFilters
        searchQuery={filters.query}
        onSearchChange={(query) => update({ query })}
        selectedCity={filters.citySlug}
        onCityChange={(citySlug) => update({ citySlug })}
        cities={summary.cities}
        tags={tags}
        selectedTags={[...filters.tagIds]}
        onToggleTag={toggleTag}
        hasActiveFilters={activeFilterPills.length > 0}
        onClear={clearFilters}
      />

      {categories.length > 1 ? (
        <CategoryGrid
          categories={categories}
          selectedCategory={filters.category}
          onSelect={selectCategory}
          counts={counts}
        />
      ) : null}

      <section aria-labelledby="rehber-sonuclar-baslik" className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <h2
              id="rehber-sonuclar-baslik"
              className="text-[clamp(1.75rem,3vw,2.4rem)] font-extrabold leading-tight tracking-[-0.04em] text-ink"
            >
              {selectedCategory ? `${selectedCategory.label} listesi` : 'Bütün kayıtlar'}
              {selectedCity ? `: ${selectedCity.name}` : ''}
            </h2>
            <p className="mt-2 leading-relaxed text-muted">
              Telefon, adres ve web sitesi bilgisi en eksiksiz olan kayıtlar önce gelir.
            </p>
          </div>
          <div className="text-right" aria-live="polite">
            <p className="text-sm text-muted">Sonuç</p>
            <p className="text-[28px] font-extrabold leading-none tracking-[-0.03em] text-ink">
              {waitingForData ? '...' : total.toLocaleString('tr-TR')}
            </p>
          </div>
        </div>

        {activeFilterPills.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            {activeFilterPills.map((pill) => (
              <Chip key={pill}>{pill}</Chip>
            ))}
          </div>
        ) : null}

        <RehberResults
          loading={waitingForData}
          error={allProviders ? null : loadError}
          providers={filteredProviders}
          total={total}
          filterKey={filterKey}
          onClear={clearFilters}
        />
      </section>
    </div>
  );
}
