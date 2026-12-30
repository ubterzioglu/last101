'use client';

import { useState } from 'react';
import { useAdminSummary } from '@/components/admin/AdminSessionContext';
import { useConfirm } from '@/components/admin/ui/AdminConfirm';
import { AdminEmptyState } from '@/components/admin/ui/AdminEmptyState';
import { ADMIN_CONTROL_CLASS } from '@/components/admin/ui/AdminField';
import { AdminFilterBar } from '@/components/admin/ui/AdminFilterBar';
import { AdminNotice } from '@/components/admin/ui/AdminNotice';
import { AdminPagination } from '@/components/admin/ui/AdminPagination';
import { AdminStatusBadge } from '@/components/admin/ui/AdminStatusBadge';
import { Button } from '@/components/ui/Button';
import { useAdminMutation } from '@/hooks/useAdminMutation';
import { useAdminResource } from '@/hooks/useAdminResource';
import { adminFetch } from '@/lib/admin/adminFetch';
import { formatDateTime } from '@/lib/admin/format';
import { cn } from '@/lib/utils/cn';

type ReportStatusFilter = 'open' | 'resolved' | 'all';
type ReportAction = 'resolve' | 'reopen' | 'delete';

export interface BrokenLinkReport {
  id: number;
  agency_id: string | null;
  agency_name: string;
  report_text: string;
  status: 'open' | 'resolved';
  resolved_at: string | null;
  created_at: string;
}

interface ReportsData {
  reports: BrokenLinkReport[];
  total: number;
  statusSupported: boolean;
  stats: { open: number; resolved: number };
}

const REPORTS_API_URL = '/api/broken-link-reports-admin-list';
const REPORTS_ACTION_API_URL = '/api/broken-link-reports-admin-action';
const PAGE_SIZE = 25;

const EMPTY_DATA: ReportsData = { reports: [], total: 0, statusSupported: true, stats: { open: 0, resolved: 0 } };

function selectData(payload: unknown): ReportsData {
  const value = (payload ?? {}) as Partial<ReportsData> & { stats?: Partial<ReportsData['stats']> };
  return {
    reports: Array.isArray(value.reports) ? value.reports : [],
    total: Number(value.total || 0),
    statusSupported: value.statusSupported !== false,
    stats: { open: Number(value.stats?.open || 0), resolved: Number(value.stats?.resolved || 0) },
  };
}

interface BrokenLinkReportsAdminClientProps {
  /** "Ajansı düzenle": opens the agency of the report in the Ajanslar tab. */
  onEditAgency?: (report: BrokenLinkReport) => void;
}

/** "Bildirimler" sekmesi: kullanıcıların bildirdiği kırık ajans linkleri. */
export default function BrokenLinkReportsAdminClient({ onEditAgency }: BrokenLinkReportsAdminClientProps) {
  const { confirm } = useConfirm();
  const { refresh: refreshSummary } = useAdminSummary();
  const mutation = useAdminMutation();
  const [statusFilter, setStatusFilter] = useState<ReportStatusFilter>('open');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const { data, loading, loaded, error, reload } = useAdminResource<ReportsData>({
    url: REPORTS_API_URL,
    query: { status: statusFilter, search, page, limit: PAGE_SIZE },
    initialData: EMPTY_DATA,
    select: selectData,
    errorLogLabel: 'broken-link-reports-admin-list',
    searchKeys: ['search'],
  });

  async function runAction(report: BrokenLinkReport, action: ReportAction, { skipConfirm = false } = {}) {
    if (action === 'delete' && !skipConfirm) {
      const ok = await confirm({
        title: 'Bildirim silinsin mi?',
        message: `"${report.agency_name}" için gelen bildirim kalıcı olarak silinir. Çözülen bildirimleri silmek yerine "Çözüldü" olarak işaretlemek geçmişi korur.`,
        confirmLabel: 'Sil',
        tone: 'danger',
      });
      if (!ok) return;
    }
    const messages: Record<ReportAction, string> = {
      resolve: 'Bildirim çözüldü olarak işaretlendi.',
      reopen: 'Bildirim yeniden açıldı.',
      delete: 'Bildirim silindi.',
    };
    const result = await mutation.run(
      String(report.id),
      () => adminFetch(REPORTS_ACTION_API_URL, { method: 'POST', body: { action, id: report.id } }),
      {
        success: messages[action],
        successToast:
          action === 'resolve'
            ? { actionLabel: 'Geri al', onAction: () => runAction(report, 'reopen', { skipConfirm: true }) }
            : undefined,
      },
    );
    if (result === undefined) return;
    await reload();
    void refreshSummary();
  }

  const filtersActive = statusFilter !== 'open' || Boolean(search.trim());

  return (
    <div className="space-y-6">
      {!data.statusSupported ? (
        <AdminNotice tone="warning" title="Durum takibi henüz açık değil">
          Bildirimleri çözüldü olarak işaretlemek için veritabanı güncellemesi (20261230100200_broken_link_reports_status)
          uygulanmalı. O zamana kadar tüm bildirimler açık sayılır; silme çalışır.
        </AdminNotice>
      ) : null}

      <p className="text-sm text-muted">
        <span className="font-semibold text-ink">{data.stats.open}</span> açık,{' '}
        <span className="font-semibold text-ink">{data.stats.resolved}</span> çözülmüş bildirim.
      </p>

      <AdminFilterBar>
        <div className="min-w-[220px] flex-1">
          <label htmlFor="report-search" className="mb-2 block text-sm font-semibold text-ink">
            Ara
          </label>
          <input
            id="report-search"
            type="search"
            placeholder="Ajans adı veya bildirim metni"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            className={ADMIN_CONTROL_CLASS}
          />
        </div>
        <div className="w-full sm:w-44">
          <label htmlFor="report-status" className="mb-2 block text-sm font-semibold text-ink">
            Durum
          </label>
          <select
            id="report-status"
            value={statusFilter}
            disabled={!data.statusSupported}
            onChange={(event) => {
              setStatusFilter(event.target.value as ReportStatusFilter);
              setPage(1);
            }}
            className={ADMIN_CONTROL_CLASS}
          >
            <option value="open">Açık</option>
            <option value="resolved">Çözüldü</option>
            <option value="all">Tümü</option>
          </select>
        </div>
      </AdminFilterBar>

      {error ? (
        <AdminNotice
          title="Bildirimler yüklenemedi"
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
          Bildirimler yükleniyor...
        </p>
      ) : data.reports.length === 0 ? (
        <AdminEmptyState
          title={filtersActive ? 'Filtreye uyan bildirim yok' : 'Açık bildirim yok'}
          description={filtersActive ? 'Aramayı veya durum filtresini değiştir.' : 'Kullanıcılar kırık link bildirdiğinde burada listelenir.'}
        />
      ) : (
        <ul className={cn('divide-y divide-line rounded-card border border-line bg-white', loading && 'opacity-70')}>
          {data.reports.map((report) => {
            const busy = mutation.isBusy(String(report.id));
            const resolved = report.status === 'resolved';
            return (
              <li key={report.id} className="flex flex-wrap items-start justify-between gap-4 p-5">
                <div className="min-w-0 max-w-3xl">
                  <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
                    <AdminStatusBadge
                      status={report.status}
                      label={resolved ? 'Çözüldü' : 'Açık'}
                      tone={resolved ? 'green' : 'orange'}
                    />
                    <span>{formatDateTime(report.created_at)}</span>
                    {resolved && report.resolved_at ? <span>Çözüldü: {formatDateTime(report.resolved_at)}</span> : null}
                  </div>
                  <h3 className="mt-2 font-bold text-ink">{report.agency_name}</h3>
                  <p className="mt-1 whitespace-pre-line break-words text-sm text-ink">{report.report_text}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {onEditAgency ? (
                    <Button type="button" variant="outline" onClick={() => onEditAgency(report)}>
                      Ajansı düzenle
                    </Button>
                  ) : null}
                  {data.statusSupported ? (
                    resolved ? (
                      <Button type="button" variant="outline" disabled={busy} onClick={() => void runAction(report, 'reopen')}>
                        Yeniden aç
                      </Button>
                    ) : (
                      <Button type="button" variant="success" disabled={busy} onClick={() => void runAction(report, 'resolve')}>
                        Çözüldü
                      </Button>
                    )
                  ) : null}
                  <Button type="button" variant="danger" disabled={busy} onClick={() => void runAction(report, 'delete')}>
                    Sil
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <AdminPagination
        page={page}
        limit={PAGE_SIZE}
        total={data.total}
        shown={data.reports.length}
        onPageChange={setPage}
        noun="bildirim"
        disabled={loading}
      />
    </div>
  );
}
