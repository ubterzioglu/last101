import type { ReactNode } from 'react';
import Link from 'next/link';
import { TONE_STYLES, type SiteTone } from '@/components/site/tones';
import { cn } from '@/lib/utils/cn';

/** Static building blocks of the admin guides (server components). */

export interface GuideEntry {
  /** Anchor id. */
  key: string;
  title: string;
  /** One line for the table of contents. */
  summary: string;
  tone: SiteTone;
  /** Admin or public route this section documents. */
  href?: string;
  hrefLabel?: string;
  body: ReactNode;
}

export const GUIDE_LINK_CLASS = 'font-semibold text-brand-700 underline-offset-4 hover:underline';

export function Code({ children }: { children: ReactNode }) {
  return <code className="rounded-tile bg-band px-1.5 py-0.5 text-xs text-ink">{children}</code>;
}

export function GuideLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className={GUIDE_LINK_CLASS}>
      {children}
    </Link>
  );
}

export function Bullets({ children }: { children: ReactNode }) {
  return <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-7 text-ink marker:text-muted">{children}</ul>;
}

export function Paragraph({ children }: { children: ReactNode }) {
  return <p className="mt-3 max-w-3xl text-sm leading-7 text-ink">{children}</p>;
}

/** Two-column term list (e.g. tabs of a section and what they do). */
export function TermList({ items }: { items: ReadonlyArray<{ term: string; detail: ReactNode }> }) {
  return (
    <dl className="mt-4 grid gap-x-8 gap-y-4 text-sm leading-6 md:grid-cols-2">
      {items.map((item) => (
        <div key={item.term}>
          <dt className="font-semibold text-ink">{item.term}</dt>
          <dd className="mt-1 text-muted">{item.detail}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Note({ tone = 'info', children }: { tone?: 'info' | 'warning'; children: ReactNode }) {
  const styles = tone === 'warning' ? TONE_STYLES.orange : TONE_STYLES.blue;
  return (
    <p className={cn('mt-4 max-w-3xl rounded-btn border px-4 py-3 text-sm leading-7 text-ink', styles.border, styles.wash)}>
      <span className={cn('font-semibold', styles.text)}>{tone === 'warning' ? 'Dikkat: ' : 'İpucu: '}</span>
      {children}
    </p>
  );
}

/** Table of contents plus one section per entry. */
export function GuideSections({ entries, tocLabel }: { entries: readonly GuideEntry[]; tocLabel: string }) {
  return (
    <div className="space-y-10">
      <nav aria-label={tocLabel}>
        <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted">İçindekiler</p>
        <ol className="mt-3 grid gap-x-8 gap-y-1 text-sm sm:grid-cols-2 lg:grid-cols-3">
          {entries.map((entry, index) => (
            <li key={entry.key}>
              <a href={`#${entry.key}`} className="flex min-h-[44px] items-center gap-3 text-ink hover:text-brand-700">
                <span className="w-5 shrink-0 text-right text-xs tabular-nums text-muted">{index + 1}</span>
                <span className="font-semibold">{entry.title}</span>
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <div className="divide-y divide-line border-t border-line">
        {entries.map((entry) => (
          <section key={entry.key} id={entry.key} aria-labelledby={`${entry.key}-title`} className="scroll-mt-24 py-8">
            <p className={cn('text-xs font-bold uppercase tracking-[0.12em]', TONE_STYLES[entry.tone].text)}>{entry.summary}</p>
            <h2 id={`${entry.key}-title`} className="mt-2 text-xl font-extrabold tracking-tight text-ink">
              {entry.title}
            </h2>
            {entry.body}
            {entry.href ? (
              <p className="mt-5">
                <Link
                  href={entry.href}
                  className="inline-flex min-h-[44px] items-center rounded-btn border border-line bg-white px-4 text-sm font-semibold text-ink transition-colors hover:border-ink"
                >
                  {entry.hrefLabel ?? 'Bölüme git'}
                </Link>
              </p>
            ) : null}
          </section>
        ))}
      </div>
    </div>
  );
}
