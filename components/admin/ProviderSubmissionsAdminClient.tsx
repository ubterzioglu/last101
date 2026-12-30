'use client';

import { useEffect, useState } from 'react';
import { useAdminSummary } from '@/components/admin/AdminSessionContext';
import { useConfirm } from '@/components/admin/ui/AdminConfirm';
import { AdminEmptyState } from '@/components/admin/ui/AdminEmptyState';
import { ADMIN_CONTROL_CLASS } from '@/components/admin/ui/AdminField';
import { AdminFilterBar } from '@/components/admin/ui/AdminFilterBar';
import { AdminNotice } from '@/components/admin/ui/AdminNotice';
import { AdminPagination } from '@/components/admin/ui/AdminPagination';
import { AdminStatCard } from '@/components/admin/ui/AdminStatCard';
import { AdminStatusBadge } from '@/components/admin/ui/AdminStatusBadge';
import { Chip } from '@/components/site/Chip';
import { Button } from '@/components/ui/Button';
import { useAdminMutation } from '@/hooks/useAdminMutation';
import { useAdminResource } from '@/hooks/useAdminResource';
import { adminFetch } from '@/lib/admin/adminFetch';
import { formatDateTime } from '@/lib/admin/format';
import { cn } from '@/lib/utils/cn';

type SubmissionStatus = 'all' | 'pending' | 'approved' | 'rejected';
type SubmissionAction = 'approve' | 'reject' | 'pending' | 'delete';

interface SubmissionRow {
  id: string;
  type: string;
  display_name: string;
  city: string;
  address: string | null;
  phone: string | null;
  website: string | null;
  tag_labels: string | null;
  google_maps_url: string | null;
  note: string | null;
  status: Exclude<SubmissionStatus, 'all'>;
  admin_comment: string | null;
  approved_provider_id: string | null;
  created_at: string | null;
}

interface SubmissionStats {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
}

interface SubmissionData {
  items: SubmissionRow[];
  total: number;
  stats: SubmissionStats;
}

const LIST_API_URL = '/api/provider-submissions-admin-list';
const ACTION_API_URL = '/api/provider-submissions-admin-action';
const PAGE_SIZE = 25;

const EMPTY_DATA: SubmissionData = { items: [], total: 0, stats: { total: 0, pending: 0, approved: 0, rejected: 0 } };

const TYPE_OPTIONS = [
  { value: 'all', label: 'Tüm türler' },
  { value: 'doctor', label: 'Doktor' },
  { value: 'lawyer', label: 'Avukat' },
  { value: 'terapist', label: 'Terapist' },
  { value: 'ebe', label: 'Ebe / Kadın Doğum' },
  { value: 'nakliyat', label: 'Nakliyat' },
  { value: 'sigorta', label: 'Sigorta' },
  { value: 'vergi_danismani', label: 'Vergi Danışmanı' },
  { value: 'berber', label: 'Berber' },
  { value: 'kuafor', label: 'Kuaför' },
  { value: 'surucu_kursu', label: 'Sürücü Kursu' },
  { value: 'tamirci_otomobil', label: 'Tamirci / Otomobil' },
  { value: 'tamirci_tesisat', label: 'Tamirci / Tesisat' },
  { value: 'tamirci_boyaci', label: 'Tamirci / Boyacı' },
] as const;

const STATUS_LABELS: Record<Exclude<SubmissionStatus, 'all'>, string> = {
  pending: 'Bekliyor',
  approved: 'Onaylandı',
  rejected: 'Reddedildi',
};

function getTypeLabel(value: string) {
  return TYPE_OPTIONS.find((item) => item.value === value)?.label || value;
}

function normalizeStatus(value: string | undefined): SubmissionStatus {
  return value === 'all' || value === 'approved' || value === 'rejected' || value === 'pending' ? value : 'pending';
}

function selectData(payload: unknown): SubmissionData {
  const value = (payload ?? {}) as Partial<SubmissionData> & { stats?: Partial<SubmissionStats> };
  return {
    items: Array.isArray(value.items) ? value.items : [],
    total: Number(value.total || 0),
    stats: {
      total: Number(value.stats?.total || 0),
      pending: Number(value.stats?.pending || 0),
      approved: Number(value.stats?.approved || 0),
      rejected: Number(value.stats?.rejected || 0),
    },
  };
}

interface ProviderSubmissionsAdminClientProps {
  /** `?status=` from the URL (pending by default). */
  initialStatus?: string;
  /** Called with the new status filter so the page can keep it in the URL. */
  onStatusChange?: (status: SubmissionStatus) => void;
}

/** "Kullanıcı Önerileri" sekmesi: kullanıcıların gönderdiği hizmet önerilerini onayla, reddet veya sil. */
export default function ProviderSubmissionsAdminClient({ initialStatus, onStatusChange }: ProviderSubmissionsAdminClientProps) {
  const { confirm } = useConfirm();
  const { refresh: refreshSummary } = useAdminSummary();
  const mutation = useAdminMutation();
  const [statusFilter, setStatusFilter] = useState<SubmissionStatus>(() => normalizeStatus(initialStatus));
  const [typeFilter, setTypeFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});

  const { data, loading, loaded, error, reload } = useAdminResource<SubmissionData>({
    url: LIST_API_URL,
    query: { status: statusFilter, type: typeFilter, q: search, page, limit: PAGE_SIZE },
    initialData: EMPTY_DATA,
    select: selectData,
    errorLogLabel: 'provider-submissions-admin-list',
  });

  useEffect(() => {
    setCommentDrafts((prev) => {
      const next = { ...prev };
      for (const row of data.items) if (!(row.id in next)) next[row.id] = row.admin_comment || '';
      return next;
    });
  }, [data.items]);

  function changeStatus(next: SubmissionStatus) {
    setStatusFilter(next);
    setPage(1);
    onStatusChange?.(next);
  }

  async function runAction(row: SubmissionRow, action: SubmissionAction, { skipConfirm = false } = {}) {
    if (!skipConfirm && action === 'reject') {
      const ok = await confirm({
        title: 'Öneri reddedilsin mi?',
        message: `"${row.display_name}" önerisi reddedilir ve rehbere eklenmez. Admin notu kayda geçer.`,
        confirmLabel: 'Reddet',
        tone: 'danger',
      });
      if (!ok) return;
    }
    if (!skipConfirm && action === 'delete') {
      const ok = await confirm({
        title: 'Öneri silinsin mi?',
        message: `"${row.display_name}" önerisi kalıcı olarak silinir. Rehbere eklenmiş kayıt etkilenmez. Bu işlem geri alınamaz.`,
        confirmLabel: 'Sil',
        tone: 'danger',
      });
      if (!ok) return;
    }

    const messages: Record<SubmissionAction, string> = {
      approve: `"${row.display_name}" onaylandı ve rehbere eklendi.`,
      reject: `"${row.display_name}" reddedildi.`,
      pending: `"${row.display_name}" beklemeye alındı.`,
      delete: 'Öneri silindi.',
    };

    const result = await mutation.run(
      row.id,
      () => adminFetch(ACTION_API_URL, { method: 'POST', body: { id: row.id, action, adminComment: commentDrafts[row.id] || '' } }),
      {
        success: messages[action],
        successToast:
          action === 'reject'
            ? { actionLabel: 'Geri al', onAction: () => runAction(row, 'pending', { skipConfirm: true }) }
            : undefined,
      },
    );
    if (result === undefined) return;
    await reload();
    void refreshSummary();
  }

  const filtersActive = statusFilter !== 'pending' || typeFilter !== 'all' || Boolean(search.trim());

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <AdminStatCard label="Toplam öneri" value={data.stats.total} tone="blue" />
        <AdminStatCard label="Bekleyen" value={data.stats.pending} tone="yellow" />
        <AdminStatCard label="Onaylanan" value={data.stats.approved} tone="green" />
        <AdminStatCard label="Reddedilen" value={data.stats.rejected} tone="red" />
      </div>

      <AdminFilterBar title="Öneri kuyruğu">
        <div className="min-w-[220px] flex-1">
          <label htmlFor="provider-search" className="mb-2 block text-sm font-semibold text-ink">
            Ara
          </label>
          <input
            id="provider-search"
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="İsim, şehir veya not"
            className={ADMIN_CONTROL_CLASS}
          />
        </div>
        <div className="w-full sm:w-48">
          <label htmlFor="provider-status" className="mb-2 block text-sm font-semibold text-ink">
            Durum
          </label>
          <select
            id="provider-status"
            value={statusFilter}
            onChange={(event) => changeStatus(normalizeStatus(event.target.value))}
            className={ADMIN_CONTROL_CLASS}
          >
            <option value="pending">Bekleyen</option>
            <option value="approved">Onaylanan</option>
            <option value="rejected">Reddedilen</option>
            <option value="all">Tüm durumlar</option>
          </select>
        </div>
        <div className="w-full sm:w-56">
          <label htmlFor="provider-type" className="mb-2 block text-sm font-semibold text-ink">
            Tür
          </label>
          <select
            id="provider-type"
            value={typeFilter}
            onChange={(event) => {
              setTypeFilter(event.target.value);
              setPage(1);
            }}
            className={ADMIN_CONTROL_CLASS}
          >
            {TYPE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </AdminFilterBar>

      {error ? (
        <AdminNotice
          title="Öneriler yüklenemedi"
          action={
            <Button type="button" size="sm" variant="outline" onClick={() => void reload()}>
              Tekrar dene
            </Button>
          }
        >
          {error}
        </AdminNotice>
      ) : null}

      {!loaded ? (
        <p className="text-sm text-muted" role="status">
          Öneriler yükleniyor...
        </p>
      ) : data.items.length === 0 ? (
        <AdminEmptyState
          title={filtersActive ? 'Bu filtre için öneri yok' : 'Bekleyen öneri yok'}
          description={filtersActive ? 'Filtreleri değiştir veya temizle.' : 'Yeni öneriler geldiğinde burada listelenir.'}
          action={
            filtersActive ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setSearch('');
                  setTypeFilter('all');
                  changeStatus('pending');
                }}
              >
                Filtreleri temizle
              </Button>
            ) : undefined
          }
        />
      ) : (
        <ul className={cn('divide-y divide-line rounded-card border border-line bg-white', loading && 'opacity-70')}>
          {data.items.map((row) => {
            const isBusy = mutation.isBusy(row.id);
            return (
              <li key={row.id} className="p-5 sm:p-6">
                <article aria-labelledby={`provider-${row.id}-title`}>
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="max-w-3xl">
                      <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
                        <span className="font-semibold uppercase tracking-[0.12em]">{getTypeLabel(row.type)}</span>
                        <AdminStatusBadge status={row.status} label={STATUS_LABELS[row.status] ?? row.status} />
                        <span>{formatDateTime(row.created_at)}</span>
                      </div>
                      <h3 id={`provider-${row.id}-title`} className="mt-3 text-xl font-bold text-ink">
                        {row.display_name}
                      </h3>
                      <p className="mt-1 text-sm text-muted">
                        {row.city}
                        {row.address ? `, ${row.address}` : ''}
                      </p>
                    </div>
                    {row.approved_provider_id ? <Chip tone="green">Rehbere eklendi</Chip> : null}
                  </div>

                  <dl className="mt-4 grid gap-x-6 gap-y-3 text-sm md:grid-cols-2">
                    <InfoItem label="Telefon" value={row.phone} />
                    <InfoItem label="Web sitesi" value={row.website} href={row.website} />
                    <InfoItem label="Google Maps" value={row.google_maps_url} href={row.google_maps_url} />
                    <InfoItem label="Etiketler" value={row.tag_labels} />
                  </dl>

                  {row.note ? (
                    <p className="mt-4 rounded-btn border border-line bg-band p-4 text-sm leading-7 text-ink">
                      <span className="font-semibold">Gönderen notu: </span>
                      {row.note}
                    </p>
                  ) : null}

                  <div className="mt-4">
                    <label htmlFor={`admin-note-${row.id}`} className="mb-2 block text-sm font-semibold text-ink">
                      Admin notu
                    </label>
                    <textarea
                      id={`admin-note-${row.id}`}
                      value={commentDrafts[row.id] || ''}
                      onChange={(event) => setCommentDrafts((prev) => ({ ...prev, [row.id]: event.target.value }))}
                      className={cn(ADMIN_CONTROL_CLASS, 'min-h-20 py-3 text-sm')}
                      placeholder="İç not, düzeltme talebi veya karar sebebi"
                    />
                  </div>

                  <div className="mt-5 flex flex-wrap gap-3">
                    {row.status !== 'approved' ? (
                      <Button type="button" variant="success" disabled={isBusy} onClick={() => void runAction(row, 'approve')}>
                        {isBusy ? 'İşleniyor...' : 'Onayla ve rehbere ekle'}
                      </Button>
                    ) : null}
                    {row.status !== 'rejected' ? (
                      <Button type="button" variant="outline" disabled={isBusy} onClick={() => void runAction(row, 'reject')}>
                        Reddet
                      </Button>
                    ) : null}
                    {row.status !== 'pending' ? (
                      <Button type="button" variant="outline" disabled={isBusy} onClick={() => void runAction(row, 'pending')}>
                        Beklemeye al
                      </Button>
                    ) : null}
                    <Button type="button" variant="danger" disabled={isBusy} onClick={() => void runAction(row, 'delete')}>
                      Sil
                    </Button>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      )}

      <AdminPagination
        page={page}
        limit={PAGE_SIZE}
        total={data.total}
        shown={data.items.length}
        onPageChange={setPage}
        noun="öneri"
        disabled={loading}
      />
    </div>
  );
}

function InfoItem({ label, value, href }: { label: string; value: string | null; href?: string | null }) {
  if (!value) return null;
  const safeHref = href && /^https?:\/\//i.test(href) ? href : null;
  return (
    <div className="min-w-0">
      <dt className="text-xs font-semibold text-muted">{label}</dt>
      <dd className="mt-0.5 break-all text-ink">
        {safeHref ? (
          <a href={safeHref} target="_blank" rel="noopener noreferrer" className="text-brand-700 underline-offset-4 hover:underline">
            {value}
          </a>
        ) : (
          value
        )}
      </dd>
    </div>
  );
}
