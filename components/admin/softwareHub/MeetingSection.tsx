'use client';

import { useConfirm } from '@/components/admin/ui/AdminConfirm';
import { AdminEmptyState } from '@/components/admin/ui/AdminEmptyState';
import { AdminNotice } from '@/components/admin/ui/AdminNotice';
import { AdminStatCard } from '@/components/admin/ui/AdminStatCard';
import { AdminTable, AdminTd, AdminTh, AdminThead, AdminTr } from '@/components/admin/ui/AdminTable';
import { Button } from '@/components/ui/Button';
import { useAdminMutation } from '@/hooks/useAdminMutation';
import { useAdminResource } from '@/hooks/useAdminResource';
import { adminFetch } from '@/lib/admin/adminFetch';
import type {
  SoftwareHubMeetingDateStat,
  SoftwareHubMeetingListPayload,
  SoftwareHubMeetingParticipant,
} from '@/types/software-hub';
import {
  MEETING_ADMIN_LIST_API_URL,
  MEETING_RESET_API_URL,
  MEETING_RESET_CONFIRMATION,
  buildWaMeUrl,
  formatDate,
  formatDateLabel,
} from './api';
import { ARCHIVE_NOTICE, LoadState, SectionHeading } from './SectionShell';

interface MeetingData {
  total: number;
  dateStats: SoftwareHubMeetingDateStat[];
  participants: SoftwareHubMeetingParticipant[];
}

const EMPTY: MeetingData = { total: 0, dateStats: [], participants: [] };

/** Arşiv: geçmiş tanışma toplantısı anketi. Tek işlem: tüm kayıtları temizlemek (SIFIRLA onayı ile). */
export default function MeetingSection() {
  const { confirm } = useConfirm();
  const { run, isBusy } = useAdminMutation();

  const resource = useAdminResource<MeetingData>({
    url: MEETING_ADMIN_LIST_API_URL,
    query: { limit: 1000 },
    initialData: EMPTY,
    select: (payload) => {
      const data = payload as SoftwareHubMeetingListPayload;
      return {
        total: Number(data.stats?.total || 0),
        dateStats: Array.isArray(data.date_stats) ? data.date_stats : [],
        participants: Array.isArray(data.items) ? data.items : [],
      };
    },
  });
  const { total, dateStats, participants } = resource.data;
  const maxVotes = Math.max(0, ...dateStats.map((item) => item.vote_count));

  async function handleReset() {
    const ok = await confirm({
      title: 'Toplantı kayıtları temizlensin mi?',
      message: `Toplantı anketine verilen ${total} yanıtın tamamı kalıcı olarak silinir. Bu işlem geri alınamaz.`,
      confirmLabel: 'Kayıtları temizle',
      tone: 'danger',
      typedConfirmation: MEETING_RESET_CONFIRMATION,
    });
    if (!ok) return;
    const result = await run(
      'reset',
      () =>
        adminFetch<{ deleted?: number }>(
          `${MEETING_RESET_API_URL}?confirm=${encodeURIComponent(MEETING_RESET_CONFIRMATION)}`,
          { method: 'DELETE' },
        ),
      { success: (payload) => `${Number(payload.deleted ?? 0)} kayıt silindi.` },
    );
    if (result) await resource.reload();
  }

  return (
    <div className="space-y-6">
      <AdminNotice tone="info">{ARCHIVE_NOTICE}</AdminNotice>

      <div className="grid gap-4 sm:grid-cols-3">
        <AdminStatCard label="Toplam katılımcı" value={resource.loaded ? total : '-'} tone="blue" />
      </div>

      <section className="space-y-6 rounded-card border border-line bg-white p-5 sm:p-6">
        <SectionHeading
          title="Toplantı anketi sonuçları"
          actions={
            <>
              <Button type="button" variant="outline" size="sm" onClick={() => void resource.reload()} disabled={resource.loading}>
                {resource.loading ? 'Yenileniyor...' : 'Yenile'}
              </Button>
              <Button
                type="button"
                variant="danger"
                size="sm"
                onClick={() => void handleReset()}
                disabled={isBusy('reset') || !resource.loaded || total === 0}
              >
                Kayıtları temizle
              </Button>
            </>
          }
        />

        <LoadState loaded={resource.loaded} loading={resource.loading} error={resource.error} onRetry={() => void resource.reload()}>
          <div className="space-y-6">
            <section aria-labelledby="meeting-dates" className="space-y-3">
              <h3 id="meeting-dates" className="text-base font-bold text-ink">
                Tarih dağılımı
              </h3>
              {dateStats.length === 0 ? (
                <p className="text-sm text-muted">Henüz veri yok.</p>
              ) : (
                <ul className="divide-y divide-line rounded-card border border-line">
                  {dateStats.map((item) => {
                    const percentage = maxVotes > 0 ? (item.vote_count / maxVotes) * 100 : 0;
                    return (
                      <li key={item.date_option} className="flex items-center justify-between gap-4 px-4 py-3">
                        <div>
                          <div className="font-semibold text-ink">{formatDateLabel(item.date_option)}</div>
                          <div className="text-xs text-muted">20:00 - 21:00 TSİ</div>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="h-1.5 w-[100px] overflow-hidden rounded-full bg-line" aria-hidden="true">
                            <div className="h-full rounded-full bg-brand-600" style={{ width: `${percentage}%` }} />
                          </div>
                          <span className="min-w-6 text-right font-semibold tabular-nums text-ink">{item.vote_count}</span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <section aria-labelledby="meeting-people" className="space-y-3">
              <h3 id="meeting-people" className="text-base font-bold text-ink">
                Katılımcı listesi
              </h3>
              {participants.length === 0 ? (
                <AdminEmptyState title="Henüz katılımcı yok." />
              ) : (
                <AdminTable caption="Toplantı katılımcıları">
                  <AdminThead>
                    <AdminTr>
                      <AdminTh>Ad soyad</AdminTh>
                      <AdminTh>WhatsApp</AdminTh>
                      <AdminTh>Uygun tarihler</AdminTh>
                      <AdminTh>Kayıt tarihi</AdminTh>
                    </AdminTr>
                  </AdminThead>
                  <tbody>
                    {participants.map((p) => {
                      const waUrl = buildWaMeUrl(p.whatsapp);
                      return (
                        <AdminTr key={p.id || p.whatsapp}>
                          <AdminTd className="font-semibold text-ink">{p.full_name}</AdminTd>
                          <AdminTd>
                            {waUrl ? (
                              <a
                                href={waUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="font-medium text-brand-700 underline-offset-4 hover:underline"
                              >
                                {p.whatsapp}
                              </a>
                            ) : (
                              '-'
                            )}
                          </AdminTd>
                          <AdminTd>{p.available_dates?.map((date) => formatDateLabel(date)).join(', ') || '-'}</AdminTd>
                          <AdminTd className="whitespace-nowrap text-muted">{formatDate(p.created_at)}</AdminTd>
                        </AdminTr>
                      );
                    })}
                  </tbody>
                </AdminTable>
              )}
            </section>
          </div>
        </LoadState>
      </section>
    </div>
  );
}
