'use client';

import { useId } from 'react';
import Link from 'next/link';
import {
  ACTIVE_SOFTWARE_HUB_SECTIONS,
  ARCHIVED_SOFTWARE_HUB_SECTIONS,
  type SoftwareHubSection,
} from '@/constants/adminSoftwareHubSections';
import { TONE_STYLES } from '@/components/site/tones';
import { cn } from '@/lib/utils/cn';

export const SOFTWARE_HUB_BASE_HREF = '/admin/software-hub';

export function sectionHref(key: string): string {
  return `${SOFTWARE_HUB_BASE_HREF}?section=${encodeURIComponent(key)}`;
}

interface MainMenuProps {
  /** Pending counts per section key (from /api/admin/summary); null = could not be loaded. */
  pending: Readonly<Record<string, number | null | undefined>>;
  showArchive: boolean;
  onToggleArchive: () => void;
}

function SectionRow({ section, count }: { section: SoftwareHubSection; count: number | null | undefined }) {
  return (
    <li>
      <Link
        href={sectionHref(section.key)}
        className="flex min-h-[56px] items-center gap-4 px-4 py-3 transition-colors hover:bg-band sm:px-5"
      >
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-ink">{section.label}</span>
          <span className="block text-xs text-muted">{section.description}</span>
        </span>
        {count === null ? (
          <span className={cn('shrink-0 text-xs font-semibold', TONE_STYLES.red.text)}>Sayı yüklenemedi</span>
        ) : typeof count === 'number' && count > 0 ? (
          <span
            className={cn(
              'shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-bold',
              TONE_STYLES.red.tint,
              TONE_STYLES.red.border,
              TONE_STYLES.red.text,
            )}
          >
            {count} bekliyor
          </span>
        ) : null}
      </Link>
    </li>
  );
}

/** Etkinlikler start page: active sections as a list, past events behind the "Arşiv" toggle. */
export default function MainMenu({ pending, showArchive, onToggleArchive }: MainMenuProps) {
  const archiveId = useId();

  return (
    <div className="space-y-8">
      <section aria-labelledby={`${archiveId}-active`} className="space-y-3">
        <h2 id={`${archiveId}-active`} className="text-lg font-extrabold tracking-tight text-ink">
          Aktif bölümler
        </h2>
        <ul className="divide-y divide-line rounded-card border border-line bg-white">
          {ACTIVE_SOFTWARE_HUB_SECTIONS.map((section) => (
            <SectionRow key={section.key} section={section} count={pending[section.key]} />
          ))}
        </ul>
      </section>

      <section className="space-y-3">
        <button
          type="button"
          onClick={onToggleArchive}
          aria-expanded={showArchive}
          aria-controls={`${archiveId}-archive`}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-btn border border-line bg-white px-4 text-sm font-semibold text-ink transition-colors hover:border-ink"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            className={cn('h-4 w-4 transition-transform', showArchive && 'rotate-90')}
            aria-hidden="true"
          >
            <path d="m9 6 6 6-6 6" />
          </svg>
          Arşiv ({ARCHIVED_SOFTWARE_HUB_SECTIONS.length})
        </button>
        <div id={`${archiveId}-archive`} className="space-y-3" hidden={!showArchive}>
          <p className="text-sm text-muted">Geçmiş etkinlikler. Kayıtlar salt okunur açılır.</p>
          <ul className="divide-y divide-line rounded-card border border-line bg-white">
            {ARCHIVED_SOFTWARE_HUB_SECTIONS.map((section) => (
              <SectionRow key={section.key} section={section} count={undefined} />
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
