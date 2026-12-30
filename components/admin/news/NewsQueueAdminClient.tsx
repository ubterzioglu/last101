'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useAdminSummary } from '@/components/admin/AdminSessionContext';
import { useConfirm } from '@/components/admin/ui/AdminConfirm';
import { ADMIN_CONTROL_CLASS } from '@/components/admin/ui/AdminField';
import { AdminEmptyState } from '@/components/admin/ui/AdminEmptyState';
import { AdminNotice } from '@/components/admin/ui/AdminNotice';
import { AdminPagination } from '@/components/admin/ui/AdminPagination';
import { AdminStatCard } from '@/components/admin/ui/AdminStatCard';
import { AdminStatusBadge } from '@/components/admin/ui/AdminStatusBadge';
import { AdminTable, AdminTd, AdminTh, AdminThead, AdminTr } from '@/components/admin/ui/AdminTable';
import { Chip } from '@/components/site/Chip';
import type { SiteTone } from '@/components/site/tones';
import { Button } from '@/components/ui/Button';
import { useAdminMutation } from '@/hooks/useAdminMutation';
import { useAdminResource } from '@/hooks/useAdminResource';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { adminFetch } from '@/lib/admin/adminFetch';
import { formatDateTime } from '@/lib/admin/format';
import {
  NEWS_CATEGORIES,
  NEWS_LANGUAGES,
  NEWS_STATUSES,
  getNewsCategoryLabel,
  getNewsLanguageLabel,
  getNewsStatusLabel,
} from '@/lib/news/shared';
import type { NewsPostAdminRecord, NewsStatus } from '@/types/news';
import { NEWS_STATUS_TONES } from './newsLabels';

const PAGE_SIZE = 25;
const LANGUAGE_FILTERS = ['all', ...NEWS_LANGUAGES, 'unknown'] as const;

interface PostsResponse {
  items: NewsPostAdminRecord[];
  total: number;
  stats: Record<string, number>;
}

const EMPTY: PostsResponse = { items: [], total: 0, stats: {} };

const STAT_CARDS: ReadonlyArray<{ key: string; label: string; status: NewsStatus | 'all'; tone: SiteTone }> = [
  { key: 'total', label: 'Toplam', status: 'all', tone: 'blue' },
  { key: 'pending_review', label: 'İnceleme', status: 'pending_review', tone: 'yellow' },
  { key: 'draft', label: 'Taslak', status: 'draft', tone: 'blue' },
  { key: 'published', label: 'Yayında', status: 'published', tone: 'green' },
  { key: 'rejected', label: 'Reddedildi', status: 'rejected', tone: 'red' },
  { key: 'archived', label: 'Arşiv', status: 'archived', tone: 'orange' },
];

function pick<T extends string>(value: string | null, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}

interface NewsQueueAdminClientProps {
  onEdit?: (id: string) => void;
  onCreateNew?: () => void;
}

/**
 * Review queue. Filters live in the URL (`status`, `category`, `language`, `q`, `page`) so a
 * dashboard link such as `?tab=kuyruk&status=pending_review` opens the right slice.
 */
export function NewsQueueAdminClient({ onEdit, onCreateNew }: NewsQueueAdminClientProps = {}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { confirm } = useConfirm();
  const { refresh: refreshSummary } = useAdminSummary();
  const mutation = useAdminMutation();

  const status = pick(searchParams.get('status'), ['all', ...NEWS_STATUSES] as const, 'all');
  const category = pick(searchParams.get('category'), ['all', ...NEWS_CATEGORIES] as const, 'all');
  const language = pick(searchParams.get('language'), LANGUAGE_FILTERS, 'all');
  const page = Math.max(1, Number.parseInt(searchParams.get('page') || '1', 10) || 1);
  const urlQuery = searchParams.get('q') || '';

  const [search, setSearch] = useState(urlQuery);
  const debouncedSearch = useDebouncedValue(search.trim(), 300);

  function updateParams(changes: Record<string, string | null>, resetPage = true) {
    const params = new URLSearchParams(searchParams.toString());
    params.set('tab', 'kuyruk');
    for (const [key, value] of Object.entries(changes)) {
      if (!value || value === 'all') params.delete(key);
      else params.set(key, value);
    }
    if (resetPage && !('page' in changes)) params.delete('page');
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }

  // Debounced search box -> URL. The ref keeps the latest params so only the debounced value
  // triggers a write.
  const syncSearchRef = useRef((value: string) => {
    void value;
  });
  useEffect(() => {
    syncSearchRef.current = (value: string) => {
      if (value !== urlQuery.trim()) updateParams({ q: value || null });
    };
  });
  useEffect(() => {
    syncSearchRef.current(debouncedSearch);
  }, [debouncedSearch]);

  const resource = useAdminResource<PostsResponse>({
    url: '/api/admin/news/posts',
    query: {
      limit: PAGE_SIZE,
      page,
      status: status === 'all' ? null : status,
      category: category === 'all' ? null : category,
      language: language === 'all' ? null : language,
      q: urlQuery.trim(),
    },
    searchKeys: [],
    initialData: EMPTY,
    select: (payload) => {
      const value = payload as Partial<PostsResponse>;
      return {
        items: Array.isArray(value.items) ? value.items : [],
        total: Number(value.total || 0),
        stats: value.stats || {},
      };
    },
    errorLogLabel: 'news queue load failed',
  });

  const { items, total, stats } = resource.data;

  async function runAction(item: NewsPostAdminRecord, action: 'publish' | 'reject' | 'feature' | 'unpublish') {
    if (action === 'reject') {
      const ok = await confirm({
        title: 'Haber reddedilsin mi?',
        message: `"${item.title}" kuyruktan çıkarılır ve reddedildi olarak işaretlenir.`,
        confirmLabel: 'Reddet',
        tone: 'danger',
      });
      if (!ok) return;
    }
    if (action === 'unpublish') {
      const ok = await confirm({
        title: 'Haber yayından kaldırılsın mı?',
        message: `"${item.title}" public sayfadan kaldırılır ve taslağa alınır.`,
        confirmLabel: 'Yayından kaldır',
        tone: 'danger',
      });
      if (!ok) return;
    }

    const successText = {
      publish: 'Haber yayınlandı.',
      reject: 'Haber reddedildi.',
      feature: item.is_featured ? 'Hero kaldırıldı.' : 'Hero seçildi.',
      unpublish: 'Haber taslağa alındı.',
    }[action];

    const result = await mutation.run(
      `${action}:${item.id}`,
      () =>
        action === 'unpublish'
          ? adminFetch(`/api/admin/news/posts/${item.id}`, { method: 'PATCH', body: { status: 'draft' } })
          : adminFetch(`/api/admin/news/posts/${item.id}/${action}`, {
              method: 'POST',
              body:
                action === 'feature'
                  ? { isFeatured: !item.is_featured, featuredRank: item.featured_rank || 1 }
                  : action === 'reject'
                    ? { note: 'Admin kuyruğundan reddedildi' }
                    : {},
            }),
      { success: successText, errorFallback: 'İşlem başarısız.' },
    );
    if (result === undefined) return;
    if (action !== 'feature') void refreshSummary();
    await resource.reload();
  }

  const rowBusy = (id: string) => ['publish', 'reject', 'feature', 'unpublish'].some((action) => mutation.isBusy(`${action}:${id}`));
  const statusHref = (value: NewsStatus | 'all') =>
    value === 'all' ? '/admin/haberler?tab=kuyruk' : `/admin/haberler?tab=kuyruk&status=${value}`;
  const hasFilters = status !== 'all' || category !== 'all' || language !== 'all' || Boolean(urlQuery);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {STAT_CARDS.map((card) => (
          <AdminStatCard
            key={card.key}
            label={card.label}
            value={resource.loaded ? (stats[card.key] ?? 0) : '-'}
            tone={card.tone}
            href={statusHref(card.status)}
            className={status === card.status ? 'border-brand-700' : undefined}
          />
        ))}
      </div>

      <section aria-labelledby="news-queue-heading" className="rounded-card border border-line bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="news-queue-heading" className="text-2xl font-extrabold tracking-tight text-ink">
              İnceleme Kuyruğu
            </h2>
            <p className="mt-2 text-sm text-muted">Filtreler adres çubuğuna yazılır; bağlantıyı paylaşınca aynı liste açılır.</p>
          </div>
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={() => void resource.reload()} disabled={resource.loading}>
              {resource.loading ? 'Yükleniyor...' : 'Yenile'}
            </Button>
            {onCreateNew ? (
              <Button type="button" onClick={onCreateNew}>
                Yeni Haber
              </Button>
            ) : (
              <Button href="/admin/haberler?tab=editor">Yeni Haber</Button>
            )}
          </div>
        </div>

        <div className="mt-5 grid gap-3 rounded-card bg-band p-4 md:grid-cols-4">
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Başlık veya özet ara"
            aria-label="Başlık veya özet ara"
            className={ADMIN_CONTROL_CLASS}
          />
          <select
            value={status}
            onChange={(event) => updateParams({ status: event.target.value })}
            aria-label="Durum filtresi"
            className={ADMIN_CONTROL_CLASS}
          >
            <option value="all">Tüm durumlar</option>
            {NEWS_STATUSES.map((item) => (
              <option key={item} value={item}>
                {getNewsStatusLabel(item)}
              </option>
            ))}
          </select>
          <select
            value={category}
            onChange={(event) => updateParams({ category: event.target.value })}
            aria-label="Kategori filtresi"
            className={ADMIN_CONTROL_CLASS}
          >
            <option value="all">Tüm kategoriler</option>
            {NEWS_CATEGORIES.map((item) => (
              <option key={item} value={item}>
                {getNewsCategoryLabel(item)}
              </option>
            ))}
          </select>
          <select
            value={language}
            onChange={(event) => updateParams({ language: event.target.value })}
            aria-label="Dil filtresi"
            className={ADMIN_CONTROL_CLASS}
          >
            <option value="all">Tüm diller</option>
            {NEWS_LANGUAGES.map((item) => (
              <option key={item} value={item}>
                {getNewsLanguageLabel(item)}
              </option>
            ))}
            <option value="unknown">Dili bilinmeyen</option>
          </select>
        </div>

        {resource.error ? (
          <AdminNotice
            className="mt-4"
            action={
              <Button type="button" variant="outline" size="sm" onClick={() => void resource.reload()}>
                Tekrar dene
              </Button>
            }
          >
            {resource.error}
          </AdminNotice>
        ) : null}

        <div className="mt-6">
          {!resource.loaded ? (
            <p className="py-10 text-center text-sm text-muted" role="status">
              Yükleniyor...
            </p>
          ) : items.length === 0 && !resource.error ? (
            <AdminEmptyState
              title={hasFilters ? 'Bu filtre için haber yok' : 'Kuyruk boş'}
              description={hasFilters ? 'Filtreleri değiştir veya temizle.' : 'Pipeline yeni aday getirdiğinde burada görünür.'}
              action={
                hasFilters ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSearch('');
                      router.replace(`${pathname}?tab=kuyruk`, { scroll: false });
                    }}
                  >
                    Filtreleri temizle
                  </Button>
                ) : undefined
              }
            />
          ) : items.length > 0 ? (
            <AdminTable caption="Haber kuyruğu">
              <AdminThead>
                <AdminTr className="hover:bg-transparent">
                  <AdminTh>Başlık</AdminTh>
                  <AdminTh>Kategori</AdminTh>
                  <AdminTh>Durum</AdminTh>
                  <AdminTh>Kaynak</AdminTh>
                  <AdminTh>Tarih</AdminTh>
                  <AdminTh>Hero</AdminTh>
                  <AdminTh>İşlemler</AdminTh>
                </AdminTr>
              </AdminThead>
              <tbody aria-busy={resource.loading}>
                {items.map((item) => {
                  const busy = rowBusy(item.id);
                  return (
                    <AdminTr key={item.id}>
                      <AdminTd>
                        <div className="flex items-start gap-2">
                          <Chip
                            tone={item.language_code === 'en' ? 'red' : 'neutral'}
                            className="mt-0.5 shrink-0 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                          >
                            <span title={getNewsLanguageLabel(item.language_code)}>{item.language_code || '?'}</span>
                          </Chip>
                          <div className="font-semibold text-ink">{item.title}</div>
                        </div>
                        {item.summary ? <div className="mt-2 max-w-md text-xs leading-6 text-muted">{item.summary}</div> : null}
                      </AdminTd>
                      <AdminTd>{getNewsCategoryLabel(item.category)}</AdminTd>
                      <AdminTd>
                        <AdminStatusBadge
                          status={item.status}
                          label={getNewsStatusLabel(item.status)}
                          tone={NEWS_STATUS_TONES[item.status] ?? 'neutral'}
                        />
                      </AdminTd>
                      <AdminTd className="text-muted">{item.source_name || 'almanya101'}</AdminTd>
                      <AdminTd className="whitespace-nowrap text-muted">{formatDateTime(item.published_at || item.created_at)}</AdminTd>
                      <AdminTd className="text-muted">
                        {item.is_featured ? `Evet${item.featured_rank ? ` (#${item.featured_rank})` : ''}` : 'Hayır'}
                      </AdminTd>
                      <AdminTd>
                        <div className="flex flex-wrap gap-2">
                          {onEdit ? (
                            <Button type="button" variant="outline" size="sm" onClick={() => onEdit(item.id)}>
                              Düzenle
                            </Button>
                          ) : (
                            <Button href={`/admin/haberler?tab=editor&id=${item.id}`} variant="outline" size="sm">
                              Düzenle
                            </Button>
                          )}
                          {item.status !== 'published' ? (
                            <Button type="button" variant="success" size="sm" disabled={busy} onClick={() => void runAction(item, 'publish')}>
                              Yayınla
                            </Button>
                          ) : (
                            <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => void runAction(item, 'unpublish')}>
                              Taslağa Al
                            </Button>
                          )}
                          <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => void runAction(item, 'feature')}>
                            {item.is_featured ? 'Hero Kaldır' : 'Hero Yap'}
                          </Button>
                          {item.status !== 'published' && item.status !== 'rejected' ? (
                            <Button type="button" variant="danger" size="sm" disabled={busy} onClick={() => void runAction(item, 'reject')}>
                              Reddet
                            </Button>
                          ) : null}
                        </div>
                      </AdminTd>
                    </AdminTr>
                  );
                })}
              </tbody>
            </AdminTable>
          ) : null}

          {resource.loaded && total > 0 ? (
            <AdminPagination
              className="mt-4"
              page={page}
              limit={PAGE_SIZE}
              total={total}
              shown={items.length}
              noun="haber"
              disabled={resource.loading}
              onPageChange={(next) => updateParams({ page: next > 1 ? String(next) : null }, false)}
            />
          ) : null}
        </div>
      </section>
    </div>
  );
}
