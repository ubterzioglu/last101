'use client';

import { useMemo, useState } from 'react';
import { useAdminSummary } from '@/components/admin/AdminSessionContext';
import { useConfirm } from '@/components/admin/ui/AdminConfirm';
import { AdminEmptyState } from '@/components/admin/ui/AdminEmptyState';
import { AdminStatCard } from '@/components/admin/ui/AdminStatCard';
import { AdminStatusBadge } from '@/components/admin/ui/AdminStatusBadge';
import { AdminTable, AdminTd, AdminTh, AdminThead, AdminTr } from '@/components/admin/ui/AdminTable';
import { AdminTabPanel, AdminTabs } from '@/components/admin/ui/AdminTabs';
import { Button } from '@/components/ui/Button';
import { useAdminMutation } from '@/hooks/useAdminMutation';
import { useAdminResource } from '@/hooks/useAdminResource';
import { adminFetch } from '@/lib/admin/adminFetch';
import type { SoftwareHubDiscussionListPayload, SoftwareHubDiscussionRow } from '@/types/software-hub';
import {
  APPROVAL_TABS,
  DISCUSSION_ACTION_API_URL,
  DISCUSSION_LIST_API_URL,
  formatDate,
  isApprovalFilter,
  normalizeDiscussionStatus,
  type ApprovalFilter,
} from './api';
import { LoadState, SectionHeading } from './SectionShell';

const IDBASE = 'discussion';

/** Tartışma: konu başvurularını onayla, beklemeye al veya sil. */
export default function DiscussionSection() {
  const { confirm } = useConfirm();
  const { refresh: refreshSummary } = useAdminSummary();
  const { run, isBusy } = useAdminMutation();
  const [filter, setFilter] = useState<ApprovalFilter>('pending');

  const resource = useAdminResource<SoftwareHubDiscussionRow[]>({
    url: DISCUSSION_LIST_API_URL,
    query: { status: 'all', limit: 1000 },
    initialData: [],
    select: (payload) => {
      const items = (payload as SoftwareHubDiscussionListPayload).items;
      return Array.isArray(items) ? items : [];
    },
  });
  const allRows = resource.data;

  const pendingCount = allRows.filter((row) => normalizeDiscussionStatus(row.status) === 'pending').length;
  const rows = useMemo(
    () =>
      allRows.filter((row) => {
        const status = normalizeDiscussionStatus(row.status);
        return filter === 'all' || status === filter;
      }),
    [allRows, filter],
  );

  async function send(action: string, id: string) {
    await adminFetch(DISCUSSION_ACTION_API_URL, { method: 'POST', body: { action, id } });
  }

  async function act(action: 'approve' | 'pending' | 'delete', row: SoftwareHubDiscussionRow) {
    const undo = action === 'approve' ? 'pending' : action === 'pending' ? 'approve' : null;
    const messages = { approve: 'Konu onaylandı.', pending: 'Konu beklemeye alındı.', delete: 'Konu silindi.' };
    const ok = await run(
      row.id,
      async () => {
        await send(action, row.id);
        return true;
      },
      {
        success: messages[action],
        successToast: undo
          ? {
              actionLabel: 'Geri al',
              onAction: async () => {
                await run(`${row.id}:undo`, () => send(undo, row.id), { success: 'İşlem geri alındı.' });
                await resource.reload();
                void refreshSummary();
              },
            }
          : undefined,
      },
    );
    if (ok) {
      await resource.reload();
      void refreshSummary();
    }
  }

  async function handleDelete(row: SoftwareHubDiscussionRow) {
    const ok = await confirm({
      title: 'Konu silinsin mi?',
      message: 'Bu tartışma konusu kalıcı olarak silinir. Bu işlem geri alınamaz.',
      confirmLabel: 'Sil',
      tone: 'danger',
    });
    if (ok) await act('delete', row);
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <AdminStatCard label="Toplam konu" value={resource.loaded ? allRows.length : '-'} tone="blue" />
        <AdminStatCard label="Onay bekleyen" value={resource.loaded ? pendingCount : '-'} tone="yellow" />
        <AdminStatCard label="Onaylı" value={resource.loaded ? allRows.length - pendingCount : '-'} tone="green" />
      </div>

      <section className="space-y-4 rounded-card border border-line bg-white p-5 sm:p-6">
        <SectionHeading
          title="Tartışma konuları"
          actions={
            <Button type="button" variant="outline" size="sm" onClick={() => void resource.reload()} disabled={resource.loading}>
              {resource.loading ? 'Yenileniyor...' : 'Yenile'}
            </Button>
          }
        />
        <AdminTabs
          idBase={IDBASE}
          ariaLabel="Konu durumu"
          tabs={APPROVAL_TABS.map((tab) => ({ ...tab, count: tab.key === 'pending' ? pendingCount : undefined }))}
          active={filter}
          onChange={(key) => {
            if (isApprovalFilter(key)) setFilter(key);
          }}
        />
        <AdminTabPanel idBase={IDBASE} active={filter}>
          <LoadState loaded={resource.loaded} loading={resource.loading} error={resource.error} onRetry={() => void resource.reload()}>
            {rows.length === 0 ? (
              <AdminEmptyState title="Bu filtrede tartışma konusu yok." />
            ) : (
              <AdminTable caption="Tartışma konuları">
                <AdminThead>
                  <AdminTr>
                    <AdminTh>Konu</AdminTh>
                    <AdminTh>Gönderen</AdminTh>
                    <AdminTh>Durum</AdminTh>
                    <AdminTh>Tarih</AdminTh>
                    <AdminTh>İşlemler</AdminTh>
                  </AdminTr>
                </AdminThead>
                <tbody>
                  {rows.map((row) => {
                    const approved = normalizeDiscussionStatus(row.status) === 'approved';
                    const busy = isBusy(row.id);
                    return (
                      <AdminTr key={row.id}>
                        <AdminTd className="min-w-[280px] max-w-[520px] whitespace-pre-wrap break-words leading-snug">
                          {row.topic || '-'}
                        </AdminTd>
                        <AdminTd>{row.anonymous ? <span className="text-muted">Anonim</span> : row.full_name || '-'}</AdminTd>
                        <AdminTd>
                          {approved ? (
                            <AdminStatusBadge status="approved" label="Onaylı" />
                          ) : (
                            <AdminStatusBadge status="pending" label="Onay bekliyor" />
                          )}
                        </AdminTd>
                        <AdminTd className="whitespace-nowrap text-muted">{formatDate(row.created_at)}</AdminTd>
                        <AdminTd>
                          <div className="flex flex-wrap gap-2">
                            {approved ? (
                              <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => void act('pending', row)}>
                                Beklemeye al
                              </Button>
                            ) : (
                              <Button type="button" variant="success" size="sm" disabled={busy} onClick={() => void act('approve', row)}>
                                Onayla
                              </Button>
                            )}
                            <Button type="button" variant="danger" size="sm" disabled={busy} onClick={() => void handleDelete(row)}>
                              Sil
                            </Button>
                          </div>
                        </AdminTd>
                      </AdminTr>
                    );
                  })}
                </tbody>
              </AdminTable>
            )}
          </LoadState>
        </AdminTabPanel>
      </section>
    </div>
  );
}
