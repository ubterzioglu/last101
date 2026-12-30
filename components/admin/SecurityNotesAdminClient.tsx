'use client';

import { useCallback, useId, useState, type FormEvent } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useAdminSummary } from '@/components/admin/AdminSessionContext';
import { LoadState } from '@/components/admin/softwareHub/SectionShell';
import { useConfirm } from '@/components/admin/ui/AdminConfirm';
import { AdminEmptyState } from '@/components/admin/ui/AdminEmptyState';
import { ADMIN_CONTROL_CLASS, AdminField } from '@/components/admin/ui/AdminField';
import { AdminFilterBar } from '@/components/admin/ui/AdminFilterBar';
import { AdminPageHeader } from '@/components/admin/ui/AdminPageHeader';
import { AdminPagination } from '@/components/admin/ui/AdminPagination';
import { AdminStatCard } from '@/components/admin/ui/AdminStatCard';
import { AdminStatusBadge } from '@/components/admin/ui/AdminStatusBadge';
import type { AdminStatusTone } from '@/components/admin/ui/AdminStatusBadge';
import { Chip } from '@/components/site/Chip';
import type { ChipTone } from '@/components/site/Chip';
import { TONE_STYLES } from '@/components/site/tones';
import { Button } from '@/components/ui/Button';
import { useAdminMutation } from '@/hooks/useAdminMutation';
import { useAdminResource } from '@/hooks/useAdminResource';
import { adminFetch } from '@/lib/admin/adminFetch';
import { formatDateTime } from '@/lib/admin/format';
import { cn } from '@/lib/utils/cn';

interface SecurityNote {
  id: string;
  title: string;
  description: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  category: 'secret' | 'auth' | 'rls' | 'validation' | 'dependency' | 'config' | 'general';
  status: 'open' | 'in_progress' | 'resolved' | 'wontfix';
  related_path: string | null;
  source: 'manual' | 'agent' | 'system';
  resolution_note: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
}

interface NoteStats {
  total: number;
  open: number;
  critical: number;
}

interface NotesData {
  notes: SecurityNote[];
  total: number;
  stats: NoteStats | null;
}

const API_URL = '/api/admin/security-notes';
const PAGE_SIZE = 20;

const SEVERITIES = ['low', 'medium', 'high', 'critical'] as const;
const CATEGORIES = ['secret', 'auth', 'rls', 'validation', 'dependency', 'config', 'general'] as const;
const STATUSES = ['open', 'in_progress', 'resolved', 'wontfix'] as const;

const SEVERITY_LABEL: Record<string, string> = { low: 'Düşük', medium: 'Orta', high: 'Yüksek', critical: 'Kritik' };
const CATEGORY_LABEL: Record<string, string> = {
  secret: 'Gizli anahtar',
  auth: 'Yetki',
  rls: 'RLS',
  validation: 'Doğrulama',
  dependency: 'Bağımlılık',
  config: 'Yapılandırma',
  general: 'Genel',
};
const STATUS_LABEL: Record<string, string> = {
  open: 'Açık',
  in_progress: 'Üzerinde çalışılıyor',
  resolved: 'Çözüldü',
  wontfix: 'Yapılmayacak',
};
const SOURCE_LABEL: Record<string, string> = { manual: 'Manuel', agent: 'Agent', system: 'Sistem' };

const SEVERITY_TONE: Record<string, ChipTone> = { low: 'neutral', medium: 'brand', high: 'orange', critical: 'red' };
const STATUS_TONE: Record<string, AdminStatusTone> = {
  open: 'red',
  in_progress: 'yellow',
  resolved: 'green',
  wontfix: 'neutral',
};

const EMPTY_FORM = { title: '', description: '', severity: 'medium', category: 'general', related_path: '' };
const EMPTY: NotesData = { notes: [], total: 0, stats: null };

function pickParam(value: string | null, allowed: readonly string[]): string {
  return value && allowed.includes(value) ? value : '';
}

export default function SecurityNotesAdminClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { confirm, prompt } = useConfirm();
  const { refresh: refreshSummary } = useAdminSummary();
  const { run, isBusy } = useAdminMutation();
  const searchId = useId();
  const statusId = useId();
  const severityId = useId();

  const statusFilter = pickParam(searchParams.get('status'), STATUSES);
  const severityFilter = pickParam(searchParams.get('severity'), SEVERITIES);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');

  const updateQuery = useCallback(
    (patch: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(patch)) {
        if (value) params.set(key, value);
        else params.delete(key);
      }
      const query = params.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  const resource = useAdminResource<NotesData>({
    url: API_URL,
    query: { status: statusFilter, severity: severityFilter, search, page, limit: PAGE_SIZE },
    initialData: EMPTY,
    errorLogLabel: 'Load notes error:',
    select: (payload) => {
      const data = payload as Partial<NotesData>;
      return {
        notes: Array.isArray(data.notes) ? data.notes : [],
        total: Number(data.total || 0),
        stats: data.stats ?? null,
      };
    },
  });
  const { notes, total, stats } = resource.data;

  async function afterChange() {
    await resource.reload();
    void refreshSummary();
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form.title.trim() || !form.description.trim()) {
      setFormError('Başlık ve açıklama zorunlu.');
      return;
    }
    setFormError('');
    const result = await run('create', () => adminFetch(API_URL, { method: 'POST', body: { ...form, source: 'manual' } }), {
      success: 'Güvenlik notu eklendi.',
    });
    if (result) {
      setForm(EMPTY_FORM);
      setShowForm(false);
      await afterChange();
    }
  }

  async function updateNote(note: SecurityNote, patch: Record<string, unknown>, success: string, undoPatch?: Record<string, unknown>) {
    const send = (body: Record<string, unknown>) => adminFetch(API_URL, { method: 'PATCH', body: { id: note.id, ...body } });
    const result = await run(note.id, () => send(patch), {
      success,
      successToast: undoPatch
        ? {
            actionLabel: 'Geri al',
            onAction: async () => {
              await run(`${note.id}:undo`, () => send(undoPatch), { success: 'İşlem geri alındı.' });
              await afterChange();
            },
          }
        : undefined,
    });
    if (result) await afterChange();
  }

  async function handleResolve(note: SecurityNote) {
    const resolution = await prompt({
      title: 'Not çözüldü olarak işaretlensin mi?',
      message: note.title,
      label: 'Çözüm notu',
      placeholder: 'Ne yapıldı? (isteğe bağlı)',
      defaultValue: note.resolution_note || '',
      multiline: true,
      maxLength: 2000,
      confirmLabel: 'Çözüldü olarak işaretle',
    });
    if (resolution === null) return;
    await updateNote(note, { status: 'resolved', resolution_note: resolution }, 'Not çözüldü olarak işaretlendi.', {
      status: note.status,
      resolution_note: note.resolution_note || '',
    });
  }

  async function handleDelete(note: SecurityNote) {
    const ok = await confirm({
      title: 'Güvenlik notu silinsin mi?',
      message: `"${note.title}" kalıcı olarak silinir. Bu işlem geri alınamaz.`,
      confirmLabel: 'Sil',
      tone: 'danger',
    });
    if (!ok) return;
    const result = await run(note.id, () => adminFetch(`${API_URL}?id=${encodeURIComponent(note.id)}`, { method: 'DELETE' }), {
      success: 'Not silindi.',
    });
    if (result) await afterChange();
  }

  return (
    <div className="min-h-screen bg-page text-ink">
      <AdminPageHeader
        eyebrow="Sistem"
        title="Güvenlik Notları"
        description="Güvenlik uyarıları, yapılacaklar ve çözüm notları. Kritik ve açık notlar genel bakışta da listelenir."
        actions={
          <Button type="button" size="sm" onClick={() => setShowForm((value) => !value)} aria-expanded={showForm} aria-controls="security-note-form">
            {showForm ? 'Formu kapat' : 'Yeni not'}
          </Button>
        }
      />

      <div className="space-y-6 px-4 py-8 sm:px-6 lg:px-9">
        <div className="grid gap-4 sm:grid-cols-3">
          <AdminStatCard label="Toplam not" value={stats ? stats.total : '-'} tone="blue" />
          <AdminStatCard label="Açık" value={stats ? stats.open : '-'} tone="red" />
          <AdminStatCard label="Kritik (açık veya devam eden)" value={stats ? stats.critical : '-'} tone="red" />
        </div>

        <form
          id="security-note-form"
          hidden={!showForm}
          onSubmit={handleCreate}
          noValidate
          className="space-y-4 rounded-card border border-line bg-white p-5"
        >
          <h2 className="text-lg font-extrabold tracking-tight text-ink">Yeni güvenlik notu</h2>
          <AdminField label="Başlık" error={formError && !form.title.trim() ? formError : undefined}>
            <input
              type="text"
              value={form.title}
              maxLength={300}
              onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
              className={ADMIN_CONTROL_CLASS}
              required
            />
          </AdminField>
          <AdminField label="Açıklama" error={formError && !form.description.trim() ? formError : undefined}>
            <textarea
              value={form.description}
              onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
              rows={4}
              className={cn(ADMIN_CONTROL_CLASS, 'py-2.5')}
              required
            />
          </AdminField>
          <div className="grid gap-4 sm:grid-cols-3">
            <AdminField label="Önem">
              <select
                value={form.severity}
                onChange={(event) => setForm((prev) => ({ ...prev, severity: event.target.value }))}
                className={ADMIN_CONTROL_CLASS}
              >
                {SEVERITIES.map((value) => (
                  <option key={value} value={value}>
                    {SEVERITY_LABEL[value]}
                  </option>
                ))}
              </select>
            </AdminField>
            <AdminField label="Kategori">
              <select
                value={form.category}
                onChange={(event) => setForm((prev) => ({ ...prev, category: event.target.value }))}
                className={ADMIN_CONTROL_CLASS}
              >
                {CATEGORIES.map((value) => (
                  <option key={value} value={value}>
                    {CATEGORY_LABEL[value]}
                  </option>
                ))}
              </select>
            </AdminField>
            <AdminField label="İlgili dosya veya alan" hint="İsteğe bağlı">
              <input
                type="text"
                value={form.related_path}
                onChange={(event) => setForm((prev) => ({ ...prev, related_path: event.target.value }))}
                className={ADMIN_CONTROL_CLASS}
              />
            </AdminField>
          </div>
          <Button type="submit" variant="primary" disabled={isBusy('create')}>
            {isBusy('create') ? 'Kaydediliyor...' : 'Notu kaydet'}
          </Button>
        </form>

        <AdminFilterBar>
          <div className="min-w-[220px] flex-1">
            <label htmlFor={searchId} className="mb-2 block text-sm font-semibold text-ink">
              Ara
            </label>
            <input
              id={searchId}
              type="search"
              placeholder="Başlık veya açıklama"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              className={ADMIN_CONTROL_CLASS}
            />
          </div>
          <div className="min-w-[180px]">
            <label htmlFor={statusId} className="mb-2 block text-sm font-semibold text-ink">
              Durum
            </label>
            <select
              id={statusId}
              value={statusFilter}
              onChange={(event) => {
                setPage(1);
                updateQuery({ status: event.target.value || null });
              }}
              className={ADMIN_CONTROL_CLASS}
            >
              <option value="">Tüm durumlar</option>
              {STATUSES.map((value) => (
                <option key={value} value={value}>
                  {STATUS_LABEL[value]}
                </option>
              ))}
            </select>
          </div>
          <div className="min-w-[160px]">
            <label htmlFor={severityId} className="mb-2 block text-sm font-semibold text-ink">
              Önem
            </label>
            <select
              id={severityId}
              value={severityFilter}
              onChange={(event) => {
                setPage(1);
                updateQuery({ severity: event.target.value || null });
              }}
              className={ADMIN_CONTROL_CLASS}
            >
              <option value="">Tüm önemler</option>
              {SEVERITIES.map((value) => (
                <option key={value} value={value}>
                  {SEVERITY_LABEL[value]}
                </option>
              ))}
            </select>
          </div>
          <Button type="button" variant="outline" onClick={() => void resource.reload()} disabled={resource.loading}>
            {resource.loading ? 'Yenileniyor...' : 'Yenile'}
          </Button>
        </AdminFilterBar>

        <LoadState loaded={resource.loaded} loading={resource.loading} error={resource.error} onRetry={() => void resource.reload()}>
          {notes.length === 0 ? (
            <AdminEmptyState
              title={statusFilter || severityFilter || search ? 'Filtreye uyan not yok.' : 'Henüz güvenlik notu yok.'}
            />
          ) : (
            <ul className="space-y-3">
              {notes.map((note) => {
                const busy = isBusy(note.id);
                const urgent = note.severity === 'critical' && (note.status === 'open' || note.status === 'in_progress');
                return (
                  <li
                    key={note.id}
                    className={cn('rounded-card border bg-white p-5', urgent ? cn(TONE_STYLES.red.border, TONE_STYLES.red.wash) : 'border-line')}
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="mb-2 flex flex-wrap items-center gap-2">
                          <Chip tone={SEVERITY_TONE[note.severity] ?? 'neutral'}>{SEVERITY_LABEL[note.severity] ?? note.severity}</Chip>
                          <AdminStatusBadge
                            status={note.status}
                            label={STATUS_LABEL[note.status] ?? note.status}
                            tone={STATUS_TONE[note.status] ?? 'neutral'}
                          />
                          <Chip tone="neutral">{CATEGORY_LABEL[note.category] ?? note.category}</Chip>
                          <span className="text-xs text-muted">Kaynak: {SOURCE_LABEL[note.source] ?? note.source}</span>
                        </div>
                        <h2 className="font-semibold text-ink">{note.title}</h2>
                        <p className="mt-1 whitespace-pre-wrap break-words text-sm text-muted">{note.description}</p>
                        {note.related_path ? (
                          <p className="mt-2 break-all font-mono text-xs text-brand-700">{note.related_path}</p>
                        ) : null}
                        {note.resolution_note ? (
                          <p className={cn('mt-2 break-words rounded-tile px-3 py-2 text-sm', TONE_STYLES.green.tint, TONE_STYLES.green.text)}>
                            <span className="font-semibold">Çözüm:</span> {note.resolution_note}
                          </p>
                        ) : null}
                        <p className="mt-2 text-xs text-muted">
                          Oluşturma: {formatDateTime(note.created_at)}
                          {note.resolved_at ? `, çözüm: ${formatDateTime(note.resolved_at)}` : ''}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2 sm:shrink-0 sm:flex-col">
                        {note.status !== 'resolved' ? (
                          <Button type="button" size="sm" variant="success" disabled={busy} onClick={() => void handleResolve(note)}>
                            Çözüldü
                          </Button>
                        ) : null}
                        {note.status === 'open' ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={busy}
                            onClick={() =>
                              void updateNote(note, { status: 'in_progress' }, 'Not üzerinde çalışılıyor olarak işaretlendi.', {
                                status: 'open',
                              })
                            }
                          >
                            Üzerinde çalışılıyor
                          </Button>
                        ) : null}
                        {note.status === 'resolved' || note.status === 'wontfix' ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={busy}
                            onClick={() => void updateNote(note, { status: 'open' }, 'Not yeniden açıldı.')}
                          >
                            Yeniden aç
                          </Button>
                        ) : null}
                        <Button type="button" size="sm" variant="danger" disabled={busy} onClick={() => void handleDelete(note)}>
                          Sil
                        </Button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          <AdminPagination
            className="mt-4"
            page={page}
            limit={PAGE_SIZE}
            total={total}
            shown={notes.length}
            noun="not"
            onPageChange={setPage}
            disabled={resource.loading}
          />
        </LoadState>
      </div>
    </div>
  );
}
