'use client';

import { useMemo, useState, type FormEvent } from 'react';
import { LoadState, SectionHeading } from '@/components/admin/softwareHub/SectionShell';
import { useConfirm } from '@/components/admin/ui/AdminConfirm';
import { AdminEmptyState } from '@/components/admin/ui/AdminEmptyState';
import { ADMIN_CONTROL_CLASS, AdminField } from '@/components/admin/ui/AdminField';
import { AdminStatCard } from '@/components/admin/ui/AdminStatCard';
import { AdminStatusBadge } from '@/components/admin/ui/AdminStatusBadge';
import { AdminTable, AdminTd, AdminTh, AdminThead, AdminTr } from '@/components/admin/ui/AdminTable';
import { Button } from '@/components/ui/Button';
import { useAdminMutation } from '@/hooks/useAdminMutation';
import { useAdminResource } from '@/hooks/useAdminResource';
import { adminFetch } from '@/lib/admin/adminFetch';
import { formatDateTime } from '@/lib/admin/format';
import { formatFounderSlotLabel, type FounderEventSlot } from '@/lib/founder';

interface VoteRow {
  id: string;
  founder_submission_id: string;
  founder_full_name: string;
  founder_project_name: string;
  founder_whatsapp: string;
  founder_status: string;
  selected_slot_ids: string[];
  created_at: string | null;
  updated_at: string | null;
}

interface SurveyPayload {
  slots: FounderEventSlot[];
  slot_vote_stats: Array<{ slot_id: string; vote_count: number }>;
  votes: VoteRow[];
  stats: {
    total_slots: number;
    active_slots: number;
    total_votes: number;
    approved_founders: number;
  };
}

const LIST_API_URL = '/api/founder-event-admin-list';
const ACTION_API_URL = '/api/founder-event-admin-action';

const EMPTY: SurveyPayload = {
  slots: [],
  slot_vote_stats: [],
  votes: [],
  stats: { total_slots: 0, active_slots: 0, total_votes: 0, approved_founders: 0 },
};

const EMPTY_FORM = { title: '', startsAt: '', endsAt: '', sortOrder: '100', isActive: true };

function toDateTimeLocalValue(value: string | null) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (input: number) => String(input).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Founder etkinlik anketi: zaman dilimleri ve founder oyları. */
export default function FounderEventSurveyAdminSection() {
  const { confirm } = useConfirm();
  const { run, isBusy, busy } = useAdminMutation();
  const [editingSlotId, setEditingSlotId] = useState('');
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');

  const resource = useAdminResource<SurveyPayload>({
    url: LIST_API_URL,
    initialData: EMPTY,
    select: (payload) => {
      const data = payload as Partial<SurveyPayload>;
      return {
        slots: Array.isArray(data.slots) ? data.slots : [],
        slot_vote_stats: Array.isArray(data.slot_vote_stats) ? data.slot_vote_stats : [],
        votes: Array.isArray(data.votes) ? data.votes : [],
        stats: { ...EMPTY.stats, ...(data.stats ?? {}) },
      };
    },
  });
  const { slots, votes, stats, slot_vote_stats: voteStats } = resource.data;

  const slotMap = useMemo(() => new Map(slots.map((slot) => [slot.id, slot])), [slots]);

  function resetForm() {
    setEditingSlotId('');
    setForm(EMPTY_FORM);
    setFormError('');
  }

  function startEdit(slot: FounderEventSlot) {
    setEditingSlotId(slot.id);
    setFormError('');
    setForm({
      title: slot.title || '',
      startsAt: toDateTimeLocalValue(slot.starts_at),
      endsAt: toDateTimeLocalValue(slot.ends_at),
      sortOrder: String(slot.sort_order ?? 100),
      isActive: Boolean(slot.is_active),
    });
    document.getElementById('founder-slot-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function submitSlot(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form.startsAt) {
      setFormError('Başlangıç zamanı gerekli.');
      return;
    }
    setFormError('');
    const result = await run(
      'slot-form',
      () =>
        adminFetch(ACTION_API_URL, {
          method: 'POST',
          body: {
            action: editingSlotId ? 'update' : 'create',
            id: editingSlotId || undefined,
            title: form.title,
            starts_at: form.startsAt,
            ends_at: form.endsAt || null,
            sort_order: form.sortOrder,
            is_active: form.isActive,
          },
        }),
      { success: editingSlotId ? 'Zaman dilimi güncellendi.' : 'Zaman dilimi eklendi.' },
    );
    if (result) {
      resetForm();
      await resource.reload();
    }
  }

  async function runSlotAction(action: 'delete' | 'toggle_active', slot: FounderEventSlot) {
    if (action === 'delete') {
      const ok = await confirm({
        title: 'Zaman dilimi silinsin mi?',
        message: `${formatFounderSlotLabel(slot)} silinir ve mevcut oylardan da kaldırılır. Bu işlem geri alınamaz.`,
        confirmLabel: 'Sil',
        tone: 'danger',
      });
      if (!ok) return;
    }
    const result = await run(
      slot.id,
      () =>
        adminFetch(ACTION_API_URL, {
          method: 'POST',
          body: { action, id: slot.id, is_active: action === 'toggle_active' ? !slot.is_active : undefined },
        }),
      {
        success:
          action === 'delete' ? 'Zaman dilimi silindi.' : slot.is_active ? 'Zaman dilimi pasife alındı.' : 'Zaman dilimi etkinleştirildi.',
      },
    );
    if (result) {
      if (editingSlotId === slot.id) resetForm();
      await resource.reload();
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <AdminStatCard label="Toplam zaman dilimi" value={resource.loaded ? stats.total_slots : '-'} tone="blue" />
        <AdminStatCard label="Aktif zaman dilimi" value={resource.loaded ? stats.active_slots : '-'} tone="green" />
        <AdminStatCard label="Oy kaydı" value={resource.loaded ? stats.total_votes : '-'} tone="yellow" />
        <AdminStatCard label="Onaylı founder" value={resource.loaded ? stats.approved_founders : '-'} tone="blue" />
      </div>

      <section className="space-y-6 rounded-card border border-line bg-white p-5 sm:p-6">
        <SectionHeading
          title="Founder etkinlik anketi"
          actions={
            <Button type="button" variant="outline" size="sm" onClick={() => void resource.reload()} disabled={resource.loading}>
              {resource.loading ? 'Yenileniyor...' : 'Yenile'}
            </Button>
          }
        />

        <form id="founder-slot-form" onSubmit={submitSlot} className="space-y-4 rounded-card bg-band p-4" noValidate>
          <h3 className="text-base font-bold text-ink">{editingSlotId ? 'Zaman dilimini düzenle' : 'Yeni zaman dilimi'}</h3>
          <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(200px,1fr))]">
            <AdminField label="Başlık" hint="İsteğe bağlı">
              <input
                value={form.title}
                onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
                className={ADMIN_CONTROL_CLASS}
              />
            </AdminField>
            <AdminField label="Başlangıç" error={formError || undefined}>
              <input
                type="datetime-local"
                value={form.startsAt}
                onChange={(event) => setForm((prev) => ({ ...prev, startsAt: event.target.value }))}
                className={ADMIN_CONTROL_CLASS}
                required
              />
            </AdminField>
            <AdminField label="Bitiş" hint="İsteğe bağlı">
              <input
                type="datetime-local"
                value={form.endsAt}
                onChange={(event) => setForm((prev) => ({ ...prev, endsAt: event.target.value }))}
                className={ADMIN_CONTROL_CLASS}
              />
            </AdminField>
            <AdminField label="Sıra" hint="Küçük sayı önce gösterilir">
              <input
                type="number"
                value={form.sortOrder}
                onChange={(event) => setForm((prev) => ({ ...prev, sortOrder: event.target.value }))}
                className={ADMIN_CONTROL_CLASS}
              />
            </AdminField>
          </div>

          <label className="inline-flex min-h-[44px] items-center gap-2.5 text-sm text-ink">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(event) => setForm((prev) => ({ ...prev, isActive: event.target.checked }))}
              className="h-4 w-4 accent-brand-700"
            />
            Zaman dilimi oylamaya açık olsun
          </label>

          <div className="flex flex-wrap gap-2">
            <Button type="submit" variant="primary" size="sm" disabled={isBusy('slot-form')}>
              {isBusy('slot-form') ? 'Kaydediliyor...' : editingSlotId ? 'Değişiklikleri kaydet' : 'Zaman dilimi ekle'}
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={resetForm} disabled={isBusy('slot-form')}>
              {editingSlotId ? 'Düzenlemeyi iptal et' : 'Formu temizle'}
            </Button>
          </div>
        </form>

        <LoadState loaded={resource.loaded} loading={resource.loading} error={resource.error} onRetry={() => void resource.reload()}>
          <div className="space-y-6">
            <section aria-labelledby="founder-slots" className="space-y-3">
              <h3 id="founder-slots" className="text-base font-bold text-ink">
                Zaman dilimleri
              </h3>
              {slots.length === 0 ? (
                <AdminEmptyState title="Henüz zaman dilimi eklenmedi." />
              ) : (
                <ul className="divide-y divide-line rounded-card border border-line">
                  {slots.map((slot) => {
                    const voteCount = voteStats.find((stat) => stat.slot_id === slot.id)?.vote_count || 0;
                    return (
                      <li key={slot.id} className="flex flex-wrap items-start justify-between gap-3 px-4 py-3.5">
                        <div>
                          <div className="mb-1.5 flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-ink">{formatFounderSlotLabel(slot)}</span>
                            <AdminStatusBadge
                              status={slot.is_active ? 'active' : 'inactive'}
                              label={slot.is_active ? 'Aktif' : 'Pasif'}
                            />
                          </div>
                          <div className="text-[13px] text-muted">
                            {voteCount} oy, sıra {slot.sort_order}
                          </div>
                          <div className="mt-1 text-xs text-muted">
                            Oluşturma: {formatDateTime(slot.created_at || null)}, güncelleme: {formatDateTime(slot.updated_at || null)}
                          </div>
                        </div>
                        <div className="flex flex-wrap items-start gap-2">
                          <Button type="button" variant="outline" size="sm" onClick={() => startEdit(slot)} disabled={busy}>
                            Düzenle
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => void runSlotAction('toggle_active', slot)}
                            disabled={isBusy(slot.id)}
                          >
                            {slot.is_active ? 'Pasife al' : 'Etkinleştir'}
                          </Button>
                          <Button
                            type="button"
                            variant="danger"
                            size="sm"
                            onClick={() => void runSlotAction('delete', slot)}
                            disabled={isBusy(slot.id)}
                          >
                            Sil
                          </Button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <section aria-labelledby="founder-votes" className="space-y-3">
              <h3 id="founder-votes" className="text-base font-bold text-ink">
                Founder oyları
              </h3>
              {votes.length === 0 ? (
                <AdminEmptyState title="Henüz oy kaydı yok." />
              ) : (
                <AdminTable caption="Founder oyları">
                  <AdminThead>
                    <AdminTr>
                      <AdminTh>Founder</AdminTh>
                      <AdminTh>Proje</AdminTh>
                      <AdminTh>WhatsApp</AdminTh>
                      <AdminTh>Seçilen zaman dilimleri</AdminTh>
                      <AdminTh>Son güncelleme</AdminTh>
                    </AdminTr>
                  </AdminThead>
                  <tbody>
                    {votes.map((vote) => (
                      <AdminTr key={vote.id}>
                        <AdminTd className="font-semibold text-ink">{vote.founder_full_name}</AdminTd>
                        <AdminTd>{vote.founder_project_name}</AdminTd>
                        <AdminTd>{vote.founder_whatsapp || '-'}</AdminTd>
                        <AdminTd>
                          {vote.selected_slot_ids.length === 0
                            ? '-'
                            : vote.selected_slot_ids
                                .map((slotId) => {
                                  const slot = slotMap.get(slotId);
                                  return slot ? formatFounderSlotLabel(slot) : 'Silinmiş zaman dilimi';
                                })
                                .join(', ')}
                        </AdminTd>
                        <AdminTd className="whitespace-nowrap text-muted">{formatDateTime(vote.updated_at || vote.created_at)}</AdminTd>
                      </AdminTr>
                    ))}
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
