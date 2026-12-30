'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import MarkdownPreview from '@/components/MarkdownPreview';
import { adminJsonFetch, toDateTimeLocalValue } from '@/components/admin/news/api';
import { useAdminSummary, useUnsavedFlag } from '@/components/admin/AdminSessionContext';
import { useConfirm } from '@/components/admin/ui/AdminConfirm';
import { ADMIN_CONTROL_CLASS, AdminField } from '@/components/admin/ui/AdminField';
import { AdminNotice } from '@/components/admin/ui/AdminNotice';
import { AdminStatusBadge } from '@/components/admin/ui/AdminStatusBadge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useAdminMutation } from '@/hooks/useAdminMutation';
import { adminErrorMessage, adminFetch } from '@/lib/admin/adminFetch';
import { newsHistoryLabel } from '@/lib/admin/auditLabels';
import { formatDateTime } from '@/lib/admin/format';
import { cn } from '@/lib/utils/cn';
import { NEWS_CATEGORIES, getNewsCategoryLabel, getNewsStatusLabel, normalizeNewsCategory } from '@/lib/news/shared';
import type { NewsPostAdminRecord, NewsStatus } from '@/types/news';
import { NEWS_STATUS_TONES } from './newsLabels';

interface PostDetailResponse {
  post: NewsPostAdminRecord;
  rawItem: Record<string, unknown> | null;
  actions: Array<{
    id: string;
    actor_user_id: string | null;
    action_type: string;
    note: string | null;
    metadata: Record<string, unknown>;
    created_at: string;
  }>;
}

const initialForm = {
  title: '',
  slug: '',
  category: 'almanya',
  summary: '',
  content: '',
  cover_image_url: '',
  cover_image_alt: '',
  cover_image_credit: '',
  source_name: '',
  source_url: '',
  source_published_at: '',
  status: 'draft' as NewsStatus,
  is_featured: false,
  featured_rank: 1,
  reading_minutes: 3,
  whatsapp_share_text: '',
  relevance_score: 0,
  relevance_reason: '',
  editor_notes: '',
  published_at: '',
  show_in_carousel: true,
};

type EditorForm = typeof initialForm;

const EDITABLE_STATUSES: readonly NewsStatus[] = ['pending_review', 'draft', 'published', 'rejected', 'archived'];

function toForm(post: NewsPostAdminRecord): EditorForm {
  return {
    title: post.title,
    slug: post.slug,
    category: post.category,
    summary: post.summary || '',
    content: post.content || '',
    cover_image_url: post.cover_image_url || '',
    cover_image_alt: post.cover_image_alt || '',
    cover_image_credit: post.cover_image_credit || '',
    source_name: post.source_name || '',
    source_url: post.source_url || '',
    source_published_at: toDateTimeLocalValue(post.source_published_at),
    status: post.status,
    is_featured: post.is_featured,
    featured_rank: post.featured_rank || 1,
    reading_minutes: post.reading_minutes || 3,
    whatsapp_share_text: post.whatsapp_share_text || '',
    relevance_score: post.relevance_score || 0,
    relevance_reason: post.relevance_reason || '',
    editor_notes: post.editor_notes || '',
    published_at: toDateTimeLocalValue(post.published_at),
    show_in_carousel: Boolean(post.show_in_carousel),
  };
}

/** next/image throws on partial URLs while typing; only preview absolute http(s) or root paths. */
function isPreviewableUrl(value: string): boolean {
  if (value.startsWith('/') && !value.startsWith('//')) return true;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}

function toPayload(form: EditorForm, status: NewsStatus) {
  return {
    ...form,
    status,
    source_published_at: form.source_published_at ? new Date(form.source_published_at).toISOString() : null,
    published_at: form.published_at ? new Date(form.published_at).toISOString() : null,
  };
}

interface NewsEditorAdminClientProps {
  postId?: string;
  /**
   * SPA hook: a successful create calls this with the new post id. Without it the standalone
   * behaviour (navigate to `/admin/haberler?tab=editor&id=...`) is used.
   */
  onCreated?: (id: string) => void;
  /** Called after the post was deleted; defaults to opening the queue. */
  onDeleted?: () => void;
}

export function NewsEditorAdminClient({ postId, onCreated, onDeleted }: NewsEditorAdminClientProps) {
  const router = useRouter();
  const { confirm } = useConfirm();
  const { refresh: refreshSummary } = useAdminSummary();
  const mutation = useAdminMutation();
  const [form, setForm] = useState<EditorForm>(initialForm);
  const [baseline, setBaseline] = useState(() => JSON.stringify(initialForm));
  const [detail, setDetail] = useState<PostDetailResponse | null>(null);
  const [loading, setLoading] = useState(Boolean(postId));
  const [loadError, setLoadError] = useState('');

  const dirty = JSON.stringify(form) !== baseline;
  useUnsavedFlag('news-editor', dirty && !loading);

  const savedStatus: NewsStatus | null = detail?.post.status ?? null;
  const isPublished = savedStatus === 'published';
  const previewTitle = useMemo(() => form.title.trim() || 'Başlıksız haber', [form.title]);
  const busy = mutation.busy;

  const update = <K extends keyof EditorForm>(key: K, value: EditorForm[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const loadDetail = useCallback(async (id: string) => {
    setLoading(true);
    setLoadError('');
    try {
      const payload = await adminJsonFetch<PostDetailResponse>(`/api/admin/news/posts/${id}`);
      const next = toForm(payload.post);
      setDetail(payload);
      setForm(next);
      setBaseline(JSON.stringify(next));
    } catch (error) {
      setLoadError(adminErrorMessage(error, 'Haber yüklenemedi.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (postId) void loadDetail(postId);
  }, [postId, loadDetail]);

  async function handleFileUpload(file: File) {
    await mutation.run(
      'upload',
      async () => {
        const data = new FormData();
        data.set('file', file);
        data.set('slug', form.slug || form.title || 'haber');
        const payload = await adminFetch<{ publicUrl?: string }>('/api/admin/news/upload', { method: 'POST', body: data });
        if (!payload.publicUrl) throw new Error('Yükleme başarısız.');
        update('cover_image_url', payload.publicUrl);
        return payload;
      },
      { success: 'Görsel yüklendi. Kaydetmeyi unutma.', errorFallback: 'Yükleme başarısız.' },
    );
  }

  /** Asks before a published post leaves the public site. */
  async function confirmUnpublish(nextStatus: NewsStatus): Promise<boolean> {
    if (!isPublished || nextStatus === 'published') return true;
    return confirm({
      title: 'Haber yayından kalkacak',
      message: `Bu haber şu an sitede yayında. Durumu "${getNewsStatusLabel(nextStatus)}" olarak değişirse public sayfadan kaldırılır.`,
      confirmLabel: 'Devam et',
      tone: 'danger',
    });
  }

  /** New post: create with `status`, optionally publish, then open it in the editor. */
  async function createPost(publish: boolean) {
    const created = await mutation.run(
      'save',
      async () => {
        const result = await adminJsonFetch<{ item: NewsPostAdminRecord }>('/api/admin/news/posts', {
          method: 'POST',
          body: toPayload(form, 'draft'),
        });
        if (publish) await adminJsonFetch(`/api/admin/news/posts/${result.item.id}/publish`, { method: 'POST', body: {} });
        return result.item;
      },
      { success: publish ? 'Haber oluşturuldu ve yayınlandı.' : 'Taslak kaydedildi.', errorFallback: 'Kayıt başarısız.' },
    );
    if (!created) return;
    setBaseline(JSON.stringify(form));
    if (publish) void refreshSummary();
    if (onCreated) onCreated(created.id);
    else router.push(`/admin/haberler?tab=editor&id=${encodeURIComponent(created.id)}`);
  }

  /** Existing post: save every field and keep the status chosen in the form. */
  async function savePost() {
    if (!postId) return;
    if (!(await confirmUnpublish(form.status))) return;
    const result = await mutation.run(
      'save',
      () =>
        adminJsonFetch<{ item: NewsPostAdminRecord }>(`/api/admin/news/posts/${postId}`, {
          method: 'PATCH',
          body: toPayload(form, form.status),
        }),
      { success: 'Haber kaydedildi.', errorFallback: 'Kayıt başarısız.' },
    );
    if (!result) return;
    if (savedStatus !== form.status) void refreshSummary();
    await loadDetail(postId);
  }

  /** Saves the form, then publishes through the publish endpoint (sets published_at). */
  async function publishPost() {
    if (!postId) return;
    const result = await mutation.run(
      'publish',
      async () => {
        await adminJsonFetch(`/api/admin/news/posts/${postId}`, { method: 'PATCH', body: toPayload(form, form.status) });
        return adminJsonFetch(`/api/admin/news/posts/${postId}/publish`, { method: 'POST', body: {} });
      },
      { success: 'Haber yayınlandı.', errorFallback: 'Yayınlama başarısız.' },
    );
    if (!result) return;
    void refreshSummary();
    await loadDetail(postId);
  }

  async function unpublishPost() {
    if (!postId) return;
    if (!(await confirmUnpublish('draft'))) return;
    const result = await mutation.run(
      'unpublish',
      () =>
        adminJsonFetch(`/api/admin/news/posts/${postId}`, {
          method: 'PATCH',
          body: toPayload(form, 'draft'),
        }),
      { success: 'Haber yayından kaldırıldı ve taslağa alındı.', errorFallback: 'İşlem başarısız.' },
    );
    if (!result) return;
    void refreshSummary();
    await loadDetail(postId);
  }

  async function runAction(action: 'reject' | 'archive' | 'feature') {
    if (!postId) return;
    if (action === 'reject') {
      const ok = await confirm({
        title: 'Haber reddedilsin mi?',
        message: isPublished
          ? 'Bu haber şu an yayında. Reddedilirse public sayfadan kaldırılır.'
          : 'Reddedilen haber kuyruktan çıkar. Editör notu reddetme gerekçesi olarak kaydedilir.',
        confirmLabel: 'Reddet',
        tone: 'danger',
      });
      if (!ok) return;
    } else if (action === 'archive' && !(await confirmUnpublish('archived'))) {
      return;
    }

    const body =
      action === 'feature'
        ? { isFeatured: !form.is_featured, featuredRank: form.featured_rank || 1 }
        : { note: form.editor_notes || undefined };
    const successText =
      action === 'feature'
        ? form.is_featured
          ? 'Hero kaldırıldı.'
          : 'Hero seçildi.'
        : action === 'reject'
          ? 'Haber reddedildi.'
          : 'Haber arşivlendi.';
    const result = await mutation.run(
      action,
      () => adminJsonFetch(`/api/admin/news/posts/${postId}/${action}`, { method: 'POST', body }),
      { success: successText, errorFallback: 'İşlem başarısız.' },
    );
    if (!result) return;
    if (action !== 'feature') void refreshSummary();
    await loadDetail(postId);
  }

  async function deletePost() {
    if (!postId) return;
    const ok = await confirm({
      title: 'Haber silinsin mi?',
      message: `"${previewTitle}" kalıcı olarak silinir. Bu işlem geri alınamaz.`,
      confirmLabel: 'Sil',
      tone: 'danger',
    });
    if (!ok) return;
    const result = await mutation.run(
      'delete',
      () => adminJsonFetch(`/api/admin/news/posts/${postId}`, { method: 'DELETE' }),
      { success: 'Haber silindi.', errorFallback: 'Silme başarısız.' },
    );
    if (!result) return;
    setBaseline(JSON.stringify(form));
    void refreshSummary();
    if (onDeleted) onDeleted();
    else router.push('/admin/haberler?tab=kuyruk');
  }

  if (loading) {
    return (
      <p className="py-16 text-center text-sm text-muted" role="status">
        Haber yükleniyor...
      </p>
    );
  }

  if (loadError) {
    return (
      <AdminNotice
        title="Haber yüklenemedi"
        action={
          postId ? (
            <Button type="button" variant="outline" size="sm" onClick={() => void loadDetail(postId)}>
              Tekrar dene
            </Button>
          ) : undefined
        }
      >
        {loadError}
      </AdminNotice>
    );
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-ink">{postId ? 'Haberi düzenle' : 'Yeni haber'}</h2>
            <p className="mt-2 text-sm text-muted">Slug, görsel, kaynak ve içerik alanlarını yönet.</p>
          </div>
          {savedStatus ? (
            <AdminStatusBadge
              status={savedStatus}
              label={getNewsStatusLabel(savedStatus)}
              tone={NEWS_STATUS_TONES[savedStatus] ?? 'neutral'}
            />
          ) : null}
        </div>

        {dirty ? (
          <p className="mt-4 text-sm font-medium text-muted" role="status">
            Kaydedilmemiş değişiklikler var.
          </p>
        ) : null}

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <AdminField label="Başlık">
            <input value={form.title} onChange={(e) => update('title', e.target.value)} className={ADMIN_CONTROL_CLASS} />
          </AdminField>
          <AdminField label="Slug" hint="Boş bırakırsan başlıktan üretilir.">
            <input value={form.slug} onChange={(e) => update('slug', e.target.value)} className={ADMIN_CONTROL_CLASS} />
          </AdminField>
          <AdminField label="Kategori">
            <select value={form.category} onChange={(e) => update('category', e.target.value)} className={ADMIN_CONTROL_CLASS}>
              {NEWS_CATEGORIES.map((item) => (
                <option key={item} value={item}>
                  {getNewsCategoryLabel(item)}
                </option>
              ))}
            </select>
          </AdminField>
          {postId ? (
            <AdminField label="Durum" hint="Kaydet bu durumu uygular. Yayınlamak için Yayınla düğmesini kullan.">
              <select
                value={form.status}
                onChange={(e) => update('status', e.target.value as NewsStatus)}
                className={ADMIN_CONTROL_CLASS}
              >
                {EDITABLE_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {getNewsStatusLabel(status)}
                  </option>
                ))}
              </select>
            </AdminField>
          ) : null}
        </div>

        <AdminField label="Kısa Özet" className="mt-4">
          <textarea value={form.summary} onChange={(e) => update('summary', e.target.value)} className={cn(ADMIN_CONTROL_CLASS, 'min-h-28 py-3')} />
        </AdminField>

        <div className="mt-4 grid gap-4 xl:grid-cols-2">
          <AdminField label="İçerik (Markdown)">
            <textarea value={form.content} onChange={(e) => update('content', e.target.value)} className={cn(ADMIN_CONTROL_CLASS, 'min-h-96 py-3 font-mono')} />
          </AdminField>
          <section aria-label="İçerik önizlemesi" className="min-h-96 rounded-card border border-line bg-white p-4 xl:mt-7">
            <p className="mb-3 text-xs font-bold uppercase tracking-wider text-muted">Önizleme</p>
            <MarkdownPreview content={form.content} tone="light" />
          </section>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <AdminField
            label="Kapak Görseli URL"
            after={
              isPreviewableUrl(form.cover_image_url) ? (
                <div className="relative mt-3 aspect-video w-full overflow-hidden rounded-tile border border-line bg-band">
                  <Image
                    src={form.cover_image_url}
                    alt={form.cover_image_alt || 'Kapak görseli önizlemesi'}
                    fill
                    unoptimized
                    sizes="(min-width: 768px) 30vw, 100vw"
                    className="object-cover"
                  />
                </div>
              ) : null
            }
          >
            <input value={form.cover_image_url} onChange={(e) => update('cover_image_url', e.target.value)} className={ADMIN_CONTROL_CLASS} />
          </AdminField>
          <AdminField label="Görsel Yükle" hint="JPEG, PNG, WebP, AVIF veya GIF, en fazla 5 MB.">
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
              disabled={mutation.isBusy('upload')}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleFileUpload(file);
                e.target.value = '';
              }}
              className={cn(ADMIN_CONTROL_CLASS, 'py-2')}
            />
          </AdminField>
          <AdminField label="Kapak Alt Metni">
            <input value={form.cover_image_alt} onChange={(e) => update('cover_image_alt', e.target.value)} className={ADMIN_CONTROL_CLASS} />
          </AdminField>
          <AdminField label="Görsel Kredisi">
            <input value={form.cover_image_credit} onChange={(e) => update('cover_image_credit', e.target.value)} className={ADMIN_CONTROL_CLASS} />
          </AdminField>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <AdminField label="Kaynak Adı">
            <input value={form.source_name} onChange={(e) => update('source_name', e.target.value)} className={ADMIN_CONTROL_CLASS} />
          </AdminField>
          <AdminField label="Kaynak URL">
            <input value={form.source_url} onChange={(e) => update('source_url', e.target.value)} className={ADMIN_CONTROL_CLASS} />
          </AdminField>
          <AdminField label="Kaynak Tarihi">
            <input type="datetime-local" value={form.source_published_at} onChange={(e) => update('source_published_at', e.target.value)} className={ADMIN_CONTROL_CLASS} />
          </AdminField>
          <AdminField label="Yayın Tarihi">
            <input type="datetime-local" value={form.published_at} onChange={(e) => update('published_at', e.target.value)} className={ADMIN_CONTROL_CLASS} />
          </AdminField>
          <AdminField label="Okuma Süresi (dk)">
            <input type="number" min={1} max={60} value={form.reading_minutes} onChange={(e) => update('reading_minutes', Number(e.target.value) || 3)} className={ADMIN_CONTROL_CLASS} />
          </AdminField>
          <AdminField label="İlgi Puanı (0-100)">
            <input type="number" min={0} max={100} value={form.relevance_score} onChange={(e) => update('relevance_score', Number(e.target.value) || 0)} className={ADMIN_CONTROL_CLASS} />
          </AdminField>
        </div>

        <AdminField label="İlgi Gerekçesi" className="mt-4">
          <textarea value={form.relevance_reason} onChange={(e) => update('relevance_reason', e.target.value)} className={cn(ADMIN_CONTROL_CLASS, 'min-h-24 py-3')} />
        </AdminField>

        <AdminField label="WhatsApp Paylaşım Metni" className="mt-4">
          <textarea value={form.whatsapp_share_text} onChange={(e) => update('whatsapp_share_text', e.target.value)} className={cn(ADMIN_CONTROL_CLASS, 'min-h-24 py-3')} />
        </AdminField>

        <AdminField label="Editör Notu" hint="Reddet ve Arşivle bu notu gerekçe olarak kaydeder." className="mt-4">
          <textarea value={form.editor_notes} onChange={(e) => update('editor_notes', e.target.value)} className={cn(ADMIN_CONTROL_CLASS, 'min-h-24 py-3')} />
        </AdminField>

        <div className="mt-4 flex flex-wrap items-center gap-6 rounded-card border border-line bg-band p-4">
          <label className="flex min-h-[44px] items-center gap-3 text-sm font-semibold text-ink">
            <input type="checkbox" className="h-4 w-4 accent-brand-700" checked={form.is_featured} onChange={(e) => update('is_featured', e.target.checked)} />
            Hero olarak göster
          </label>
          <label className="flex min-h-[44px] items-center gap-3 text-sm font-semibold text-ink">
            <input type="checkbox" className="h-4 w-4 accent-brand-700" checked={form.show_in_carousel} onChange={(e) => update('show_in_carousel', e.target.checked)} />
            Ana sayfa carousel
          </label>
          <label className="flex min-h-[44px] items-center gap-3 text-sm font-semibold text-ink">
            Hero sırası
            <input type="number" min={1} max={999} value={form.featured_rank} onChange={(e) => update('featured_rank', Number(e.target.value) || 1)} className={cn(ADMIN_CONTROL_CLASS, 'w-24')} />
          </label>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-line pt-6">
          {postId ? (
            <>
              <Button type="button" disabled={busy} onClick={() => void savePost()}>
                {mutation.isBusy('save') ? 'Kaydediliyor...' : 'Kaydet'}
              </Button>
              {isPublished ? (
                <Button type="button" variant="outline" disabled={busy} onClick={() => void unpublishPost()}>
                  {mutation.isBusy('unpublish') ? 'Kaldırılıyor...' : 'Yayından kaldır'}
                </Button>
              ) : (
                <Button type="button" variant="success" disabled={busy} onClick={() => void publishPost()}>
                  {mutation.isBusy('publish') ? 'Yayınlanıyor...' : 'Yayınla'}
                </Button>
              )}
              <Button type="button" variant="outline" disabled={busy} onClick={() => void runAction('feature')}>
                {form.is_featured ? 'Hero Kaldır' : 'Hero Yap'}
              </Button>
              {savedStatus !== 'archived' ? (
                <Button type="button" variant="outline" disabled={busy} onClick={() => void runAction('archive')}>
                  Arşivle
                </Button>
              ) : null}
              {savedStatus !== 'rejected' ? (
                <Button type="button" variant="danger" disabled={busy} onClick={() => void runAction('reject')}>
                  Reddet
                </Button>
              ) : null}
              <Button type="button" variant="danger" disabled={busy} onClick={() => void deletePost()} className="sm:ml-auto">
                Sil
              </Button>
            </>
          ) : (
            <>
              <Button type="button" variant="outline" disabled={busy} onClick={() => void createPost(false)}>
                {mutation.isBusy('save') ? 'Kaydediliyor...' : 'Taslak Kaydet'}
              </Button>
              <Button type="button" disabled={busy} onClick={() => void createPost(true)}>
                Yayınla
              </Button>
            </>
          )}
        </div>
      </Card>

      <div className="space-y-6">
        <aside className="rounded-card border border-line bg-white p-5" aria-label="Ön bilgiler">
          <p className="text-xs font-bold uppercase tracking-wider text-muted">Ön Bilgiler</p>
          <dl className="mt-4 space-y-3 text-sm text-ink">
            <div>
              <dt className="inline text-muted">Başlık: </dt>
              <dd className="inline">{previewTitle}</dd>
            </div>
            <div>
              <dt className="inline text-muted">Kategori: </dt>
              <dd className="inline">{getNewsCategoryLabel(normalizeNewsCategory(form.category))}</dd>
            </div>
            <div>
              <dt className="inline text-muted">Durum: </dt>
              <dd className="inline">{getNewsStatusLabel(form.status)}</dd>
            </div>
            <div>
              <dt className="inline text-muted">Yayın: </dt>
              <dd className="inline">{form.published_at ? formatDateTime(form.published_at) : '-'}</dd>
            </div>
          </dl>
        </aside>

        <aside className="rounded-card border border-line bg-white p-5" aria-label="Ham RSS verisi">
          <p className="text-xs font-bold uppercase tracking-wider text-muted">Ham RSS verisi</p>
          {detail?.rawItem ? (
            <dl className="mt-4 space-y-3 text-sm text-ink">
              <div>
                <dt className="text-muted">Ham başlık</dt>
                <dd className="mt-1">{String(detail.rawItem.original_title || '-')}</dd>
              </div>
              <div>
                <dt className="text-muted">Ham açıklama</dt>
                <dd className="mt-1 whitespace-pre-wrap">{String(detail.rawItem.original_description || '-')}</dd>
              </div>
              <div>
                <dt className="text-muted">Kanonik URL</dt>
                <dd className="mt-1 break-all">{String(detail.rawItem.canonical_url || '-')}</dd>
              </div>
              <div>
                <dt className="text-muted">Tekrar mı?</dt>
                <dd className="mt-1">{detail.rawItem.is_duplicate ? 'Evet' : 'Hayır'}</dd>
              </div>
            </dl>
          ) : (
            <p className="mt-4 text-sm text-muted">Bu kayıt için ham RSS verisi bağlı değil.</p>
          )}
        </aside>

        <aside className="rounded-card border border-line bg-white p-5" aria-label="İşlem geçmişi">
          <p className="text-xs font-bold uppercase tracking-wider text-muted">İşlem Geçmişi</p>
          {detail?.actions?.length ? (
            <ol className="mt-4 divide-y divide-line">
              {detail.actions.map((action) => (
                <li key={action.id} className="py-3 text-sm first:pt-0 last:pb-0">
                  <p className="font-semibold text-ink">{newsHistoryLabel(action.action_type)}</p>
                  <p className="mt-1 text-muted">
                    {action.actor_user_id || 'admin'} · {formatDateTime(action.created_at)}
                  </p>
                  {action.note ? <p className="mt-2 text-ink">{action.note}</p> : null}
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-4 text-sm text-muted">Henüz işlem kaydı yok.</p>
          )}
        </aside>
      </div>
    </div>
  );
}
