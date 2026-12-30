'use client';

import { useMemo, useState } from 'react';
import { ArrowUpRight, CircleAlert, Search } from 'lucide-react';
import { cn } from '@/lib/utils/cn';
import { Chip } from '@/components/site/Chip';
import { FilterPanel } from '@/components/site/FilterPanel';
import type { SiteTone } from '@/components/site/tones';
import { BrokenLinkReportModal } from '@/components/ui/BrokenLinkReportModal';
import {
  AGENCY_CATEGORIES,
  AGENCY_PAGE_SIZE,
  ALL_CATEGORIES,
  ALL_SUB_CATEGORIES,
  EMPTY_AGENCY_FILTERS,
  filterAgencies,
  subCategoryOptions,
  type AgencyFilters,
  type DirectoryAgency,
} from '@/components/sections/agency-directory';

interface RecruitmentAgenciesProps {
  agencies: DirectoryAgency[];
}

const CAREER_PLATFORMS = 'İş ve Kariyer Platformları';

const CATEGORY_TONES: Record<string, SiteTone> = {
  'İş Bulma Ajansları': 'blue',
  'İngilizce İşe Alan Şirketler': 'green',
  [CAREER_PLATFORMS]: 'orange',
};

const FIELD_CLASSES =
  'min-h-[48px] w-full rounded-btn border border-line bg-white px-4 text-sm text-ink transition-colors placeholder:text-muted focus:border-brand-700';

interface AgencyCardProps {
  agency: DirectoryAgency;
  onReport: (agency: DirectoryAgency) => void;
}

/** MediaCard-like agency card: the name link covers the card; the report button sits above it. */
function AgencyCard({ agency, onReport }: AgencyCardProps) {
  return (
    <article className="group relative flex h-full flex-col rounded-card border border-line bg-white p-5 transition-colors hover:border-ink/30">
      {agency.category && (
        <Chip tone={CATEGORY_TONES[agency.category]} className="mb-3 w-fit">
          {agency.category}
        </Chip>
      )}
      <h3 className="break-words text-[19px] font-extrabold leading-snug tracking-[-0.02em] text-ink">
        <a
          href={agency.url}
          target="_blank"
          rel="noopener noreferrer"
          title={`${agency.name} sitesine git`}
          className="transition-colors after:absolute after:inset-0 after:rounded-card group-hover:text-brand-700"
        >
          {agency.name}
        </a>
      </h3>
      <p className="mt-2 line-clamp-2 text-[15px] leading-relaxed text-muted">{agency.description}</p>
      <div className="mt-auto pt-4">
        <div className="flex items-center justify-between gap-3 border-t border-line pt-2">
          <span
            aria-hidden="true"
            className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 underline decoration-brand-700/30 underline-offset-4 transition-colors group-hover:decoration-brand-700"
          >
            Siteye git
            <ArrowUpRight className="h-3.5 w-3.5" />
          </span>
          <button
            type="button"
            onClick={() => onReport(agency)}
            title="Kırık link bildir"
            className="relative z-10 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-muted transition-colors hover:text-alm-red-ink"
          >
            <CircleAlert aria-hidden="true" className="h-4 w-4" />
            Kırık link bildir
          </button>
        </div>
      </div>
    </article>
  );
}

export function RecruitmentAgencies({ agencies }: RecruitmentAgenciesProps) {
  const [filters, setFilters] = useState<AgencyFilters>(EMPTY_AGENCY_FILTERS);
  const [visibleCount, setVisibleCount] = useState(AGENCY_PAGE_SIZE);
  const [selectedAgency, setSelectedAgency] = useState<DirectoryAgency | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const filteredAgencies = useMemo(() => filterAgencies(agencies, filters), [agencies, filters]);
  const subCategories = useMemo(() => subCategoryOptions(agencies, filters.category), [agencies, filters.category]);
  const visibleAgencies = filteredAgencies.slice(0, visibleCount);
  const remaining = filteredAgencies.length - visibleAgencies.length;

  // Every filter change starts again from the first page.
  const updateFilters = (next: Partial<AgencyFilters>) => {
    setFilters((current) => ({ ...current, ...next }));
    setVisibleCount(AGENCY_PAGE_SIZE);
  };

  const handleReportBrokenLink = (agency: DirectoryAgency) => {
    setSelectedAgency(agency);
    setIsModalOpen(true);
  };

  return (
    <div className="space-y-8">
      <FilterPanel>
        <div className={cn('grid gap-4', filters.category !== ALL_CATEGORIES ? 'md:grid-cols-3' : 'md:grid-cols-2')}>
          <div className="relative">
            <Search aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              aria-label="Firma veya platform ara"
              placeholder="Firma veya platform ara"
              value={filters.search}
              onChange={(e) => updateFilters({ search: e.target.value })}
              className={cn(FIELD_CLASSES, 'pl-10')}
            />
          </div>

          <select
            aria-label="Kategori"
            value={filters.category}
            onChange={(e) => updateFilters({ category: e.target.value, subCategory: ALL_SUB_CATEGORIES })}
            className={FIELD_CLASSES}
          >
            {[ALL_CATEGORIES, ...AGENCY_CATEGORIES].map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>

          {filters.category !== ALL_CATEGORIES && (
            <select
              aria-label="Alt kategori"
              value={filters.subCategory}
              onChange={(e) => updateFilters({ subCategory: e.target.value })}
              className={FIELD_CLASSES}
            >
              <option value={ALL_SUB_CATEGORIES}>{ALL_SUB_CATEGORIES}</option>
              {subCategories.map(({ value, count }) => (
                <option key={value} value={value}>
                  {value} ({count})
                </option>
              ))}
            </select>
          )}
        </div>
      </FilterPanel>

      <p className="text-sm text-muted" aria-live="polite">
        {filteredAgencies.length === agencies.length
          ? `${agencies.length} kayıt`
          : `${agencies.length} kayıttan ${filteredAgencies.length} tanesi eşleşti`}
      </p>

      <ul className="grid gap-[22px] md:grid-cols-2 lg:grid-cols-3">
        {visibleAgencies.map((agency) => (
          <li key={agency.id}>
            <AgencyCard agency={agency} onReport={handleReportBrokenLink} />
          </li>
        ))}
      </ul>

      {remaining > 0 ? (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => setVisibleCount((count) => count + AGENCY_PAGE_SIZE)}
            className="inline-flex min-h-[44px] items-center justify-center rounded-btn border border-ink px-6 py-3 text-sm font-semibold text-ink transition-colors hover:bg-ink hover:text-white"
          >
            {Math.min(remaining, AGENCY_PAGE_SIZE)} kayıt daha göster ({remaining} kaldı)
          </button>
        </div>
      ) : null}

      {filteredAgencies.length === 0 && (
        <div className="rounded-card border border-line bg-white py-12 text-center">
          <p className="text-muted">Aramanla eşleşen kayıt bulunamadı.</p>
          <button
            type="button"
            onClick={() => updateFilters(EMPTY_AGENCY_FILTERS)}
            className="mt-2 min-h-[44px] text-sm font-semibold text-brand-700 underline decoration-brand-700/30 underline-offset-4 hover:decoration-brand-700"
          >
            Filtreleri temizle
          </button>
        </div>
      )}

      <div className="border-t border-line py-8">
        <p className="text-sm text-muted">
          Liste: {agencies.length} işe alım firması, şirket ve kariyer platformu, kısa açıklamalarıyla. Derleyen{' '}
          <a
            href="https://www.linkedin.com/in/ubterzioglu/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-brand-700 underline decoration-brand-700/30 underline-offset-4 hover:decoration-brand-700"
          >
            Umut Barış Terzioğlu
          </a>
          .
        </p>
      </div>

      <BrokenLinkReportModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        agencyId={selectedAgency?.id}
        agencyName={selectedAgency?.name || ''}
      />
    </div>
  );
}
