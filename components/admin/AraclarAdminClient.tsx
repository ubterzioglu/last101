'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { AdminEmptyState } from '@/components/admin/ui/AdminEmptyState';
import { ADMIN_CONTROL_CLASS } from '@/components/admin/ui/AdminField';
import { AdminFilterBar } from '@/components/admin/ui/AdminFilterBar';
import { AdminTable, AdminTd, AdminTh, AdminThead, AdminTr } from '@/components/admin/ui/AdminTable';
import { Chip } from '@/components/site/Chip';
import type { SiteTone } from '@/components/site/tones';
import { cn } from '@/lib/utils/cn';

/** One tool, prepared on the server (the questionnaire registry never reaches the client). */
export interface ToolCatalogRow {
  slug: string;
  href: string;
  title: string;
  description: string;
  category: string;
  categoryTone: SiteTone;
  /** Hand-written count from the display catalog. */
  catalogQuestionCount: number;
  /** Count from the questionnaire config; null when the tool has no questionnaire. */
  realQuestionCount: number | null;
  mismatch: boolean;
}

/** Search and table for the Araç Kataloğu page; filtering happens in the browser on the given rows. */
export function AraclarAdminClient({ rows }: { rows: readonly ToolCatalogRow[] }) {
  const [filter, setFilter] = useState('');
  const [category, setCategory] = useState('');
  const categories = useMemo(() => Array.from(new Set(rows.map((row) => row.category))), [rows]);

  const query = filter.trim().toLocaleLowerCase('tr-TR');
  const visible = rows.filter(
    (row) =>
      (!category || row.category === category) &&
      (!query ||
        row.title.toLocaleLowerCase('tr-TR').includes(query) ||
        row.slug.includes(query) ||
        row.description.toLocaleLowerCase('tr-TR').includes(query)),
  );

  return (
    <div className="space-y-4">
      <AdminFilterBar>
        <div className="min-w-[220px] flex-1">
          <label htmlFor="tool-search" className="mb-2 block text-sm font-semibold text-ink">
            Ara
          </label>
          <input
            id="tool-search"
            type="search"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            placeholder="Araç adı, adres veya açıklama"
            className={ADMIN_CONTROL_CLASS}
          />
        </div>
        <div className="w-full sm:w-60">
          <label htmlFor="tool-category" className="mb-2 block text-sm font-semibold text-ink">
            Kategori
          </label>
          <select
            id="tool-category"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className={ADMIN_CONTROL_CLASS}
          >
            <option value="">Tüm kategoriler</option>
            {categories.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
      </AdminFilterBar>

      <p className="text-sm text-muted" aria-live="polite">
        {visible.length} / {rows.length} araç
      </p>

      {visible.length === 0 ? (
        <AdminEmptyState title="Araç bulunamadı" description="Aramayı veya kategori filtresini değiştir." />
      ) : (
        <AdminTable caption="Araç kataloğu">
          <AdminThead>
            <AdminTr className="hover:bg-transparent">
              <AdminTh>Araç</AdminTh>
              <AdminTh>Kategori</AdminTh>
              <AdminTh className="text-right">Soru</AdminTh>
              <AdminTh>Bağlantı</AdminTh>
            </AdminTr>
          </AdminThead>
          <tbody>
            {visible.map((row) => (
              <AdminTr key={row.slug}>
                <AdminTd className="min-w-[280px]">
                  <div className="font-semibold">{row.title}</div>
                  <div className="mt-1 line-clamp-2 text-muted">{row.description}</div>
                </AdminTd>
                <AdminTd>
                  <Chip tone={row.categoryTone}>{row.category}</Chip>
                </AdminTd>
                <AdminTd className="whitespace-nowrap text-right">
                  <span className="text-base font-extrabold tabular-nums">{row.realQuestionCount ?? '-'}</span>
                  <span className={cn('block text-xs', row.mismatch ? 'font-semibold text-alm-red-ink' : 'text-muted')}>
                    {row.realQuestionCount === null
                      ? 'Anket yok'
                      : row.mismatch
                        ? `Katalogda ${row.catalogQuestionCount}`
                        : 'Katalogla aynı'}
                  </span>
                </AdminTd>
                <AdminTd className="whitespace-nowrap">
                  <Link
                    href={row.href}
                    target="_blank"
                    className="inline-flex min-h-[44px] items-center font-mono text-xs font-semibold text-brand-700 underline-offset-4 hover:underline"
                  >
                    {row.href}
                  </Link>
                </AdminTd>
              </AdminTr>
            ))}
          </tbody>
        </AdminTable>
      )}
    </div>
  );
}
