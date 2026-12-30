'use client';

import { useMemo, useState } from 'react';
import { useAdminSummary } from '@/components/admin/AdminSessionContext';
import { useConfirm } from '@/components/admin/ui/AdminConfirm';
import { AdminEmptyState } from '@/components/admin/ui/AdminEmptyState';
import { AdminNotice } from '@/components/admin/ui/AdminNotice';
import { AdminStatCard } from '@/components/admin/ui/AdminStatCard';
import { AdminStatusBadge } from '@/components/admin/ui/AdminStatusBadge';
import { AdminTable, AdminTd, AdminTh, AdminThead, AdminTr } from '@/components/admin/ui/AdminTable';
import { AdminTabPanel, AdminTabs } from '@/components/admin/ui/AdminTabs';
import { Button } from '@/components/ui/Button';
import { useAdminMutation } from '@/hooks/useAdminMutation';
import { useAdminResource } from '@/hooks/useAdminResource';
import { adminFetch } from '@/lib/admin/adminFetch';
import type {
  SoftwareHubBracketSlot,
  SoftwareHubParticipant,
  SoftwareHubParticipantListPayload,
} from '@/types/software-hub';
import {
  APPROVAL_TABS,
  PARTICIPANT_ACTION_API_URL,
  PARTICIPANT_LIST_API_URL,
  bracketRoundName,
  buildWaMeUrl,
  filledBracketSlots,
  formatDate,
  getParticipantNameById,
  isApprovalFilter,
  normalizeLinkedinUrl,
  type ApprovalFilter,
} from './api';
import { ARCHIVE_NOTICE, LoadState, SectionHeading } from './SectionShell';
import type { ParticipantCategory, ParticipantSectionProps } from './types';

const TITLES: Record<ParticipantCategory, string> = {
  promote: 'Tanıtım başvuruları',
  cvopt: 'CV ve LinkedIn iyileştirme başvuruları',
  tavla: 'Tavla turnuvası katılımcıları',
  typing: 'Klavye yarışması katılımcıları',
  vct: 'Vibecoding hackathonu katılımcıları',
};

const LINK_CLASS = 'font-medium text-brand-700 underline-offset-4 hover:underline';

interface ParticipantData {
  participants: SoftwareHubParticipant[];
  bracket: SoftwareHubBracketSlot[];
}

const EMPTY: ParticipantData = { participants: [], bracket: [] };

function BracketTable({ participants, bracket }: ParticipantData) {
  const slots = filledBracketSlots(bracket);
  return (
    <section className="space-y-3" aria-labelledby="bracket-heading">
      <h3 id="bracket-heading" className="text-base font-bold text-ink">
        Eşleşme tablosu
      </h3>
      {slots.length === 0 ? (
        <p className="text-sm text-muted">Eşleşme tablosunda kayıt yok.</p>
      ) : (
        <AdminTable caption="Eşleşme tablosu">
          <AdminThead>
            <AdminTr>
              <AdminTh>Sıra</AdminTh>
              <AdminTh>Tur</AdminTh>
              <AdminTh>Katılımcı</AdminTh>
              <AdminTh>Sonuç</AdminTh>
            </AdminTr>
          </AdminThead>
          <tbody>
            {slots.map(({ index, slot }) => (
              <AdminTr key={index}>
                <AdminTd>{index + 1}</AdminTd>
                <AdminTd className="text-muted">{bracketRoundName(index)}</AdminTd>
                <AdminTd>{getParticipantNameById(participants, slot.participant_id) || '-'}</AdminTd>
                <AdminTd>{slot.winner ? <AdminStatusBadge status="approved" label="Kazandı" /> : '-'}</AdminTd>
              </AdminTr>
            ))}
          </tbody>
        </AdminTable>
      )}
    </section>
  );
}

/** Participant list of one Etkinlikler table; archived events are read-only. */
export default function ParticipantSection({ category, archived = false }: ParticipantSectionProps) {
  const { confirm } = useConfirm();
  const { refresh: refreshSummary } = useAdminSummary();
  const { run, isBusy } = useAdminMutation();
  const [filter, setFilter] = useState<ApprovalFilter>(archived ? 'all' : 'pending');

  const resource = useAdminResource<ParticipantData>({
    url: PARTICIPANT_LIST_API_URL,
    query: { category },
    initialData: EMPTY,
    select: (payload) => {
      const data = (payload as SoftwareHubParticipantListPayload).data ?? {};
      return {
        participants: Array.isArray(data.participants) ? data.participants : [],
        bracket: Array.isArray(data.bracket) ? data.bracket : [],
      };
    },
  });
  const { participants, bracket } = resource.data;

  const rows = useMemo(
    () =>
      participants.filter((p) => {
        if (filter === 'pending') return !p.approved;
        if (filter === 'approved') return Boolean(p.approved);
        return true;
      }),
    [participants, filter],
  );

  const approvedCount = participants.filter((p) => p.approved).length;
  const pendingCount = participants.length - approvedCount;
  const hasBracket = category === 'tavla' || category === 'typing';

  async function sendAction(action: string, participant: SoftwareHubParticipant) {
    await adminFetch(PARTICIPANT_ACTION_API_URL, { method: 'POST', body: { category, action, id: participant.id } });
  }

  async function act(action: string, participant: SoftwareHubParticipant, options: { success: string; undo?: string }) {
    const result = await run(
      participant.id,
      async () => {
        await sendAction(action, participant);
        return true;
      },
      {
        success: options.success,
        successToast: options.undo
          ? {
              actionLabel: 'Geri al',
              onAction: async () => {
                await run(`${participant.id}:undo`, () => sendAction(options.undo as string, participant), {
                  success: 'İşlem geri alındı.',
                });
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

  async function handleUnapprove(participant: SoftwareHubParticipant) {
    const ok = await confirm({
      title: 'Onay kaldırılsın mı?',
      message: `${participant.name || 'Bu katılımcı'} yeniden onay bekleyenlere taşınır.`,
      confirmLabel: 'Onayı kaldır',
      tone: 'danger',
    });
    if (ok) await act('unapprove', participant, { success: 'Onay kaldırıldı.', undo: 'approve' });
  }

  async function handleDelete(participant: SoftwareHubParticipant) {
    const ok = await confirm({
      title: 'Katılımcı silinsin mi?',
      message: `${participant.name || 'Bu katılımcı'} kalıcı olarak silinir. Bu işlem geri alınamaz.`,
      confirmLabel: 'Sil',
      tone: 'danger',
    });
    if (ok) await act('delete', participant, { success: 'Katılımcı silindi.' });
  }

  const idBase = `participants-${category}`;

  return (
    <div className="space-y-6">
      {archived ? <AdminNotice tone="info">{ARCHIVE_NOTICE}</AdminNotice> : null}

      <div className="grid gap-4 sm:grid-cols-3">
        <AdminStatCard label="Toplam kayıt" value={resource.loaded ? participants.length : '-'} tone="blue" />
        <AdminStatCard label="Onay bekleyen" value={resource.loaded ? pendingCount : '-'} tone="yellow" />
        <AdminStatCard label="Onaylı" value={resource.loaded ? approvedCount : '-'} tone="green" />
      </div>

      <section className="space-y-4 rounded-card border border-line bg-white p-5 sm:p-6">
        <SectionHeading
          title={TITLES[category]}
          actions={
            <Button type="button" variant="outline" size="sm" onClick={() => void resource.reload()} disabled={resource.loading}>
              {resource.loading ? 'Yenileniyor...' : 'Yenile'}
            </Button>
          }
        />
        <AdminTabs
          idBase={idBase}
          ariaLabel="Onay durumu"
          tabs={APPROVAL_TABS.map((tab) => ({
            ...tab,
            count: tab.key === 'pending' ? pendingCount : undefined,
          }))}
          active={filter}
          onChange={(key) => {
            if (isApprovalFilter(key)) setFilter(key);
          }}
        />
        <AdminTabPanel idBase={idBase} active={filter}>
          <LoadState loaded={resource.loaded} loading={resource.loading} error={resource.error} onRetry={() => void resource.reload()}>
            {rows.length === 0 ? (
              <AdminEmptyState title="Bu filtrede kayıt yok." />
            ) : (
              <AdminTable caption={TITLES[category]}>
                <AdminThead>
                  <AdminTr>
                    <AdminTh>Katılımcı</AdminTh>
                    {category === 'promote' ? <AdminTh>Ürün veya proje</AdminTh> : null}
                    <AdminTh>İletişim</AdminTh>
                    <AdminTh>Kayıt tarihi</AdminTh>
                    <AdminTh>Durum</AdminTh>
                    {archived ? null : <AdminTh>İşlemler</AdminTh>}
                  </AdminTr>
                </AdminThead>
                <tbody>
                  {rows.map((p) => {
                    const waUrl = buildWaMeUrl(p.whatsapp);
                    const linkedinUrl = normalizeLinkedinUrl(String(p.linkedin || ''));
                    const busy = isBusy(p.id);
                    return (
                      <AdminTr key={p.id}>
                        <AdminTd className="font-semibold text-ink">{p.name || '-'}</AdminTd>
                        {category === 'promote' ? (
                          <AdminTd>
                            <div className="font-semibold text-ink">{p.product_name || '-'}</div>
                            {p.product_desc ? <div className="max-w-[260px] text-xs text-muted">{p.product_desc}</div> : null}
                          </AdminTd>
                        ) : null}
                        <AdminTd>
                          <div className="flex flex-col gap-1">
                            {waUrl ? (
                              <a href={waUrl} target="_blank" rel="noopener noreferrer" className={LINK_CLASS}>
                                WhatsApp: {p.whatsapp}
                              </a>
                            ) : (
                              <span className="text-muted">{p.whatsapp || '-'}</span>
                            )}
                            {linkedinUrl ? (
                              <a href={linkedinUrl} target="_blank" rel="noopener noreferrer" className={LINK_CLASS}>
                                LinkedIn profili
                              </a>
                            ) : null}
                          </div>
                        </AdminTd>
                        <AdminTd className="whitespace-nowrap text-muted">{formatDate(p.created_at)}</AdminTd>
                        <AdminTd>
                          <div className="flex flex-wrap gap-1.5">
                            {p.approved ? (
                              <AdminStatusBadge status="approved" label="Onaylı" />
                            ) : (
                              <AdminStatusBadge status="pending" label="Onay bekliyor" />
                            )}
                            {category === 'cvopt' ? (
                              <>
                                <AdminStatusBadge
                                  status="linkedin"
                                  tone={p.linkedin_ok ? 'blue' : 'neutral'}
                                  label={p.linkedin_ok ? 'LinkedIn tamam' : 'LinkedIn bekliyor'}
                                />
                                <AdminStatusBadge
                                  status="cv"
                                  tone={p.cv_ok ? 'blue' : 'neutral'}
                                  label={p.cv_ok ? 'CV tamam' : 'CV bekliyor'}
                                />
                              </>
                            ) : null}
                          </div>
                        </AdminTd>
                        {archived ? null : (
                          <AdminTd>
                            <div className="flex flex-wrap gap-2">
                              {p.approved ? (
                                <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => void handleUnapprove(p)}>
                                  Onayı kaldır
                                </Button>
                              ) : (
                                <Button
                                  type="button"
                                  variant="success"
                                  size="sm"
                                  disabled={busy}
                                  onClick={() => void act('approve', p, { success: 'Katılımcı onaylandı.', undo: 'unapprove' })}
                                >
                                  Onayla
                                </Button>
                              )}
                              {category === 'cvopt' ? (
                                <>
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    disabled={busy}
                                    onClick={() =>
                                      void act(p.linkedin_ok ? 'linkedin_pending' : 'linkedin_ok', p, {
                                        success: p.linkedin_ok ? 'LinkedIn bekliyor olarak işaretlendi.' : 'LinkedIn tamamlandı olarak işaretlendi.',
                                      })
                                    }
                                  >
                                    {p.linkedin_ok ? 'LinkedIn bekliyor' : 'LinkedIn tamam'}
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    disabled={busy}
                                    onClick={() =>
                                      void act(p.cv_ok ? 'cv_pending' : 'cv_ok', p, {
                                        success: p.cv_ok ? 'CV bekliyor olarak işaretlendi.' : 'CV tamamlandı olarak işaretlendi.',
                                      })
                                    }
                                  >
                                    {p.cv_ok ? 'CV bekliyor' : 'CV tamam'}
                                  </Button>
                                </>
                              ) : null}
                              <Button type="button" variant="danger" size="sm" disabled={busy} onClick={() => void handleDelete(p)}>
                                Sil
                              </Button>
                            </div>
                          </AdminTd>
                        )}
                      </AdminTr>
                    );
                  })}
                </tbody>
              </AdminTable>
            )}
          </LoadState>
        </AdminTabPanel>
      </section>

      {hasBracket && resource.loaded && !resource.error ? (
        <section className="rounded-card border border-line bg-white p-5 sm:p-6">
          <BracketTable participants={participants} bracket={bracket} />
        </section>
      ) : null}
    </div>
  );
}
