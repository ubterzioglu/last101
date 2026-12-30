'use client';

import { useEffect, useId, useState } from 'react';
import { useAdminSummary } from '@/components/admin/AdminSessionContext';
import { LoadState, SectionHeading } from '@/components/admin/softwareHub/SectionShell';
import { useConfirm } from '@/components/admin/ui/AdminConfirm';
import { AdminEmptyState } from '@/components/admin/ui/AdminEmptyState';
import { ADMIN_CONTROL_CLASS } from '@/components/admin/ui/AdminField';
import { AdminFilterBar } from '@/components/admin/ui/AdminFilterBar';
import { AdminStatCard } from '@/components/admin/ui/AdminStatCard';
import { AdminStatusBadge } from '@/components/admin/ui/AdminStatusBadge';
import { AdminTabPanel, AdminTabs } from '@/components/admin/ui/AdminTabs';
import { useAdminToast } from '@/components/admin/ui/AdminToast';
import { Button } from '@/components/ui/Button';
import { useAdminMutation } from '@/hooks/useAdminMutation';
import { useAdminResource } from '@/hooks/useAdminResource';
import { adminFetch } from '@/lib/admin/adminFetch';
import { formatDateTime } from '@/lib/admin/format';
import { normalizeFounderStatus } from '@/lib/founder';
import { cn } from '@/lib/utils/cn';

type FounderSubmissionStatusFilter = 'all' | 'pending' | 'approved' | 'rejected';
type FounderSubmissionAction = 'approve' | 'reject' | 'pending' | 'delete';

interface FounderSubmissionRow {
  id: string;
  full_name: string | null;
  linkedin_url: string | null;
  whatsapp: string | null;
  phone: string | null;
  project_name: string | null;
  project_url: string | null;
  short_description: string | null;
  status: 'pending' | 'approved' | 'rejected';
  admin_comment: string | null;
  created_at: string | null;
  updated_at: string | null;
  /** Signed survey token; only set for approved founders (lib/security/founder-token.ts). */
  vote_token?: string | null;
}

/** /api/founder-submissions-admin-list yanıtı. */
interface FounderListPayload {
  items?: FounderSubmissionRow[];
  stats?: Partial<Record<'total' | 'pending' | 'approved' | 'rejected', number>>;
}

interface FounderListData {
  items: FounderSubmissionRow[];
  stats: { total: number; pending: number; approved: number; rejected: number };
}

const LIST_API_URL = '/api/founder-submissions-admin-list';
const ACTION_API_URL = '/api/founder-submissions-admin-action';
const IDBASE = 'founder-submissions';
const NO_TOKEN_HINT = 'Anket linki yalnızca onaylı başvurular için oluşturulur.';

const STATUS_TABS = [
  { key: 'all', label: 'Tümü' },
  { key: 'pending', label: 'Bekleyen' },
  { key: 'approved', label: 'Onaylı' },
  { key: 'rejected', label: 'Reddedilen' },
] as const;

const STATUS_LABELS = { approved: 'Onaylı', rejected: 'Reddedildi', pending: 'Onay bekliyor' } as const;
const SUCCESS_MESSAGES: Record<FounderSubmissionAction, string> = {
  approve: 'Başvuru onaylandı.',
  reject: 'Başvuru reddedildi.',
  pending: 'Başvuru beklemeye alındı.',
  delete: 'Başvuru silindi.',
};

const SMALL_LABEL_CLASS = 'text-xs font-semibold uppercase tracking-wider text-muted';
const EMPTY: FounderListData = { items: [], stats: { total: 0, pending: 0, approved: 0, rejected: 0 } };

function isStatusFilter(value: string): value is FounderSubmissionStatusFilter {
  return STATUS_TABS.some((tab) => tab.key === value);
}

function buildWaUrl(value: string | null) {
  const digits = String(value || '').replace(/\D/g, '');
  return digits ? `https://wa.me/${digits}` : '';
}

/** Founder başvuruları: onay, ret, not ve kişiye özel anket linki. */
export default function FounderSubmissionsAdminSection() {
  const toast = useAdminToast();
  const { confirm } = useConfirm();
  const { refresh: refreshSummary } = useAdminSummary();
  const { run, isBusy } = useAdminMutation();
  const searchId = useId();
  const [statusFilter, setStatusFilter] = useState<FounderSubmissionStatusFilter>('pending');
  const [search, setSearch] = useState('');
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});

  const resource = useAdminResource<FounderListData>({
    url: LIST_API_URL,
    query: { status: statusFilter, q: search, limit: 400 },
    initialData: EMPTY,
    select: (payload) => {
      const data = payload as FounderListPayload;
      return {
        items: Array.isArray(data.items) ? data.items : [],
        stats: {
          total: Number(data.stats?.total || 0),
          pending: Number(data.stats?.pending || 0),
          approved: Number(data.stats?.approved || 0),
          rejected: Number(data.stats?.rejected || 0),
        },
      };
    },
  });
  const { items: rows, stats } = resource.data;

  // Seed the note drafts with the stored comment the first time a row shows up.
  useEffect(() => {
    setCommentDrafts((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const item of rows) {
        if (!(item.id in next)) {
          next[item.id] = item.admin_comment || '';
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [rows]);

  async function send(id: string, action: FounderSubmissionAction) {
    await adminFetch(ACTION_API_URL, {
      method: 'POST',
      body: { id, action, admin_comment: commentDrafts[id] || '' },
    });
  }

  async function runAction(row: FounderSubmissionRow, action: FounderSubmissionAction) {
    if (action === 'reject' || action === 'delete') {
      const ok = await confirm(
        action === 'delete'
          ? {
              title: 'Başvuru silinsin mi?',
              message: `${row.full_name || 'Bu founder'} kaydı kalıcı olarak silinir. Bu işlem geri alınamaz.`,
              confirmLabel: 'Sil',
              tone: 'danger',
            }
          : {
              title: 'Başvuru reddedilsin mi?',
              message: `${row.full_name || 'Bu founder'} başvurusu reddedilir. Admin notu kayda eklenir.`,
              confirmLabel: 'Reddet',
              tone: 'danger',
            },
      );
      if (!ok) return;
    }

    const canUndo = action === 'approve' || action === 'reject';
    const result = await run(
      row.id,
      async () => {
        await send(row.id, action);
        return true;
      },
      {
        success: SUCCESS_MESSAGES[action],
        successToast: canUndo
          ? {
              actionLabel: 'Geri al',
              onAction: async () => {
                await run(`${row.id}:undo`, () => send(row.id, 'pending'), { success: 'Başvuru yeniden beklemede.' });
                await resource.reload();
                void refreshSummary();
              },
            }
          : undefined,
      },
    );
    if (result) {
      await resource.reload();
      void refreshSummary();
    }
  }

  async function copySurveyLink(row: FounderSubmissionRow) {
    const origin = window.location.origin;
    const link = `${origin}/devuser/founder-survey?founder=${encodeURIComponent(row.id)}&token=${encodeURIComponent(row.vote_token ?? '')}`;
    try {
      await navigator.clipboard.writeText(link);
      toast.success('Anket linki panoya kopyalandı.');
    } catch {
      toast.info(`Link panoya kopyalanamadı. Elle kopyala: ${link}`, { durationMs: 20000 });
    }
  }

  const visibleRows = rows.filter((row) => statusFilter === 'all' || normalizeFounderStatus(row.status) === statusFilter);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <AdminStatCard label="Toplam başvuru" value={resource.loaded ? stats.total : '-'} tone="blue" />
        <AdminStatCard label="Bekleyen" value={resource.loaded ? stats.pending : '-'} tone="yellow" />
        <AdminStatCard label="Onaylı" value={resource.loaded ? stats.approved : '-'} tone="green" />
        <AdminStatCard label="Reddedilen" value={resource.loaded ? stats.rejected : '-'} tone="red" />
      </div>

      <section className="space-y-5 rounded-card border border-line bg-white p-5 sm:p-6">
        <SectionHeading
          title="Founder başvuruları"
          actions={
            <Button type="button" variant="outline" size="sm" onClick={() => void resource.reload()} disabled={resource.loading}>
              {resource.loading ? 'Yenileniyor...' : 'Yenile'}
            </Button>
          }
        />

        <AdminTabs
          idBase={IDBASE}
          ariaLabel="Başvuru durumu"
          tabs={STATUS_TABS.map((tab) => ({ ...tab, count: tab.key === 'pending' ? stats.pending : undefined }))}
          active={statusFilter}
          onChange={(key) => {
            if (isStatusFilter(key)) setStatusFilter(key);
          }}
        />

        <AdminTabPanel idBase={IDBASE} active={statusFilter} className="space-y-5">
          <AdminFilterBar>
            <label htmlFor={searchId} className="sr-only">
              Founder başvurularında ara
            </label>
            <input
              id={searchId}
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="İsim, proje, WhatsApp veya LinkedIn ara"
              className={cn(ADMIN_CONTROL_CLASS, 'w-auto min-w-[240px] flex-1')}
            />
            <span className="pb-3 text-sm text-muted" aria-live="polite">
              {visibleRows.length} kayıt
            </span>
          </AdminFilterBar>

          <LoadState loaded={resource.loaded} loading={resource.loading} error={resource.error} onRetry={() => void resource.reload()}>
            {visibleRows.length === 0 ? (
              <AdminEmptyState title="Bu filtre için founder kaydı yok." />
            ) : (
              <div className="grid gap-4">
                {visibleRows.map((row) => {
                  const status = normalizeFounderStatus(row.status);
                  const busy = isBusy(row.id);
                  const waUrl = buildWaUrl(row.whatsapp);
                  const hintId = `${row.id}-survey-hint`;
                  const noteId = `${row.id}-note`;
                  return (
                    <article key={row.id} className="rounded-card border border-line bg-white p-5 md:p-6">
                      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="mb-2 flex flex-wrap gap-2">
                            <AdminStatusBadge
                              status={status}
                              tone={status === 'approved' ? 'green' : status === 'rejected' ? 'red' : 'yellow'}
                              label={STATUS_LABELS[status]}
                            />
                            <AdminStatusBadge status="date" tone="neutral" label={formatDateTime(row.created_at)} />
                          </div>
                          <h3 className="text-xl font-extrabold tracking-tight text-ink">{row.full_name || 'İsimsiz kayıt'}</h3>
                          <p className="mt-1 text-muted">{row.project_name || 'Proje adı belirtilmedi'}</p>
                        </div>
                        <div className="flex max-w-[260px] flex-col items-end gap-1 text-right">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={!row.vote_token}
                            aria-describedby={row.vote_token ? undefined : hintId}
                            onClick={() => void copySurveyLink(row)}
                          >
                            Anket linkini kopyala
                          </Button>
                          {row.vote_token ? null : (
                            <p id={hintId} className="text-xs text-muted">
                              {NO_TOKEN_HINT}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="mb-4 grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(220px,1fr))]">
                        <InfoChip label="LinkedIn" value={row.linkedin_url} href={row.linkedin_url} />
                        <InfoChip label="WhatsApp" value={row.whatsapp} href={waUrl || null} />
                        <InfoChip label="Proje linki" value={row.project_url} href={row.project_url} />
                      </div>

                      <div className="rounded-card border border-line bg-band p-4">
                        <div className={cn('mb-1.5', SMALL_LABEL_CLASS)}>Kısa açıklama</div>
                        <div className="whitespace-pre-wrap leading-relaxed text-ink">
                          {row.short_description || 'Açıklama bırakılmadı.'}
                        </div>
                      </div>

                      <div className="mt-4">
                        <label htmlFor={noteId} className="mb-2 block text-sm font-semibold text-ink">
                          Admin notu
                        </label>
                        <textarea
                          id={noteId}
                          value={commentDrafts[row.id] || ''}
                          onChange={(event) => setCommentDrafts((prev) => ({ ...prev, [row.id]: event.target.value }))}
                          className={cn(ADMIN_CONTROL_CLASS, 'min-h-[90px] py-3')}
                          placeholder="İç not, dönüş notu veya karar gerekçesi"
                        />
                        <p className="mt-1 text-xs text-muted">Not, bir sonraki durum değişikliğiyle kaydedilir.</p>
                      </div>

                      <div className="mt-4 flex flex-wrap gap-2">
                        {status !== 'approved' ? (
                          <Button type="button" variant="success" size="sm" disabled={busy} onClick={() => void runAction(row, 'approve')}>
                            Onayla
                          </Button>
                        ) : null}
                        {status !== 'pending' ? (
                          <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => void runAction(row, 'pending')}>
                            Beklemeye al
                          </Button>
                        ) : null}
                        {status !== 'rejected' ? (
                          <Button type="button" variant="danger" size="sm" disabled={busy} onClick={() => void runAction(row, 'reject')}>
                            Reddet
                          </Button>
                        ) : null}
                        <Button type="button" variant="danger" size="sm" disabled={busy} onClick={() => void runAction(row, 'delete')}>
                          Sil
                        </Button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </LoadState>
        </AdminTabPanel>
      </section>
    </div>
  );
}

function InfoChip({ label, value, href }: { label: string; value: string | null; href?: string | null }) {
  if (!value) return null;
  const safeHref = href && /^https?:\/\//i.test(href) ? href : null;
  return (
    <div className="rounded-btn border border-line bg-band px-4 py-3">
      <div className={cn('mb-1.5', SMALL_LABEL_CLASS)}>{label}</div>
      {safeHref ? (
        <a
          href={safeHref}
          target="_blank"
          rel="noopener noreferrer"
          className="break-all text-brand-700 underline underline-offset-4 hover:text-brand-800"
        >
          {value}
        </a>
      ) : (
        <div className="break-all text-ink">{value}</div>
      )}
    </div>
  );
}
