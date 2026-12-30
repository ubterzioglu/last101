'use client';

import { useEffect, useId, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useAdminSummary, useUnsavedFlag } from '@/components/admin/AdminSessionContext';
import { useConfirm } from '@/components/admin/ui/AdminConfirm';
import { AdminEmptyState } from '@/components/admin/ui/AdminEmptyState';
import { ADMIN_CONTROL_CLASS, AdminField } from '@/components/admin/ui/AdminField';
import { AdminFilterBar } from '@/components/admin/ui/AdminFilterBar';
import { AdminNotice } from '@/components/admin/ui/AdminNotice';
import { AdminPageHeader } from '@/components/admin/ui/AdminPageHeader';
import { AdminPagination } from '@/components/admin/ui/AdminPagination';
import { AdminStatCard } from '@/components/admin/ui/AdminStatCard';
import { AdminStatusBadge } from '@/components/admin/ui/AdminStatusBadge';
import { AdminTabPanel, AdminTabs } from '@/components/admin/ui/AdminTabs';
import { useAdminToast } from '@/components/admin/ui/AdminToast';
import { Button } from '@/components/ui/Button';
import { CORNER_SHORT_BIO_MAX_LENGTH } from '@/constants/corner';
import { useAdminMutation } from '@/hooks/useAdminMutation';
import { useAdminResource } from '@/hooks/useAdminResource';
import { adminErrorMessage, adminFetch } from '@/lib/admin/adminFetch';
import { formatDateTime } from '@/lib/admin/format';
import { cn } from '@/lib/utils/cn';

type Tab = 'authors' | 'new' | 'posts';
type PostStatus = 'draft' | 'published';

const LIST_URL = '/api/corner-admin-list';
const ACTION_URL = '/api/corner-admin-action';
const UPLOAD_URL = '/api/corner-admin-upload';
const POSTS_PER_PAGE = 25;
const MIN_PASSWORD_LENGTH = 10;

const LINK_BUTTON_CLASS =
  'inline-flex min-h-[44px] items-center justify-center rounded-btn border border-line bg-white px-4 text-sm font-semibold text-ink transition-colors hover:border-ink';

interface AuthorRow {
  id: string;
  display_name: string;
  slug: string;
  short_bio: string | null;
  bio_content: string | null;
  avatar_image_url: string | null;
  display_order: number | null;
  is_active: boolean;
}

interface PostRow {
  id: string;
  author_id: string;
  title: string;
  status: PostStatus;
  published_at: string | null;
  updated_at: string | null;
  corner_authors?: { display_name?: string; slug?: string } | null;
}

interface CornerStats {
  totalAuthors: number;
  activeAuthors: number;
  totalPosts: number;
  publishedPosts: number;
  draftPosts: number;
}

interface CornerData {
  authors: AuthorRow[];
  posts: PostRow[];
  postsTotal: number;
  stats: CornerStats;
}

const EMPTY_DATA: CornerData = {
  authors: [],
  posts: [],
  postsTotal: 0,
  stats: { totalAuthors: 0, activeAuthors: 0, totalPosts: 0, publishedPosts: 0, draftPosts: 0 },
};

const initialAuthorForm = {
  displayName: '',
  slug: '',
  password: '',
  shortBio: '',
  bioContent: '',
  avatarImageUrl: '',
  displayOrder: '1000',
};

type AuthorForm = typeof initialAuthorForm;

function slugify(value: string) {
  return value
    .toLocaleLowerCase('tr-TR')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-');
}

function selectData(payload: unknown): CornerData {
  const value = (payload ?? {}) as Partial<Omit<CornerData, 'stats'>> & { stats?: Partial<CornerStats> };
  const stats: Partial<CornerStats> = value.stats ?? {};
  return {
    authors: Array.isArray(value.authors) ? value.authors : [],
    posts: Array.isArray(value.posts) ? value.posts : [],
    postsTotal: Number(value.postsTotal || 0),
    stats: {
      totalAuthors: Number(stats.totalAuthors || 0),
      activeAuthors: Number(stats.activeAuthors || 0),
      totalPosts: Number(stats.totalPosts || 0),
      publishedPosts: Number(stats.publishedPosts || 0),
      draftPosts: Number(stats.draftPosts || 0),
    },
  };
}

function authorToForm(author: AuthorRow): AuthorForm {
  return {
    displayName: author.display_name || '',
    slug: author.slug || '',
    password: '',
    shortBio: author.short_bio || '',
    bioContent: author.bio_content || '',
    avatarImageUrl: author.avatar_image_url || '',
    displayOrder: String(author.display_order ?? 1000),
  };
}

function normalizeTab(value: string | undefined, status: string | undefined): Tab {
  if (value === 'authors' || value === 'new' || value === 'posts') return value;
  return status ? 'posts' : 'authors';
}

function normalizeStatus(value: string | undefined): PostStatus | '' {
  return value === 'draft' || value === 'published' ? value : '';
}

interface CornerAdminClientProps {
  initialTab?: string;
  initialStatus?: string;
}

/** Blog / Köşe Yazıları yönetimi: yazarlar, yazar formu ve filtrelenebilir yazı listesi. */
export default function CornerAdminClient({ initialTab, initialStatus }: CornerAdminClientProps) {
  const toast = useAdminToast();
  const { confirm } = useConfirm();
  const { refresh: refreshSummary } = useAdminSummary();
  const mutation = useAdminMutation();

  const [tab, setTab] = useState<Tab>(() => normalizeTab(initialTab, initialStatus));
  const [statusFilter, setStatusFilter] = useState<PostStatus | ''>(() => normalizeStatus(initialStatus));
  const [authorFilter, setAuthorFilter] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [form, setForm] = useState<AuthorForm>(initialAuthorForm);
  const [formBase, setFormBase] = useState<AuthorForm>(initialAuthorForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formError, setFormError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [passwordAuthorId, setPasswordAuthorId] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const firstFieldRef = useRef<HTMLInputElement>(null);
  const passwordInputId = useId();
  const passwordHintId = useId();

  const resource = useAdminResource<CornerData>({
    url: LIST_URL,
    query: { status: statusFilter, author: authorFilter, q: search, page, limit: POSTS_PER_PAGE },
    initialData: EMPTY_DATA,
    select: selectData,
    errorLogLabel: 'corner-admin-list',
  });
  const { data, loading, loaded, error, reload } = resource;
  const authorById = useMemo(() => new Map(data.authors.map((author) => [author.id, author])), [data.authors]);

  const formDirty = useMemo(() => JSON.stringify(form) !== JSON.stringify(formBase), [form, formBase]);
  useUnsavedFlag('corner-author-form', formDirty);

  // Keep ?tab= and ?status= in the address bar so the view can be shared or reloaded.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    params.set('tab', tab);
    if (statusFilter) params.set('status', statusFilter);
    else params.delete('status');
    window.history.replaceState(window.history.state, '', `${window.location.pathname}?${params}`);
  }, [tab, statusFilter]);

  useEffect(() => {
    if (tab === 'new') firstFieldRef.current?.focus();
  }, [tab, editingId]);

  async function runAction(body: Record<string, unknown>) {
    return adminFetch<{ ok?: boolean }>(ACTION_URL, { method: 'POST', body });
  }

  async function afterChange() {
    await reload();
    void refreshSummary();
  }

  function resetForm() {
    setForm(initialAuthorForm);
    setFormBase(initialAuthorForm);
    setEditingId(null);
    setFormError('');
  }

  async function changeTab(next: string) {
    const target = next as Tab;
    if (tab === 'new' && target !== 'new' && formDirty) {
      const ok = await confirm({
        title: 'Değişiklikler kaydedilmedi',
        message: 'Yazar formunda kaydedilmemiş değişiklikler var. Sekmeden çıkarsan kaybolacak.',
        confirmLabel: 'Kaydetmeden çık',
        cancelLabel: 'Formda kal',
        tone: 'danger',
      });
      if (!ok) return;
      resetForm();
    }
    setTab(target);
  }

  async function handleUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setUploading(true);
    try {
      const body = new FormData();
      body.set('file', file);
      body.set('folder', 'profile');
      body.set('authorSlug', form.slug || 'yeni-yazar');
      const payload = await adminFetch<{ url?: string }>(UPLOAD_URL, { method: 'POST', body });
      setForm((prev) => ({ ...prev, avatarImageUrl: String(payload.url || '') }));
      toast.success('Profil görseli yüklendi.');
    } catch (uploadError) {
      toast.error(adminErrorMessage(uploadError, 'Görsel yüklenemedi.'));
    } finally {
      setUploading(false);
    }
  }

  async function submitAuthor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError('');
    if (!form.displayName.trim()) {
      setFormError('Yazar adı gerekli.');
      return;
    }
    if (!form.slug.trim()) {
      setFormError('Profil adresi (slug) gerekli.');
      return;
    }
    if (!editingId && form.password.trim().length < MIN_PASSWORD_LENGTH) {
      setFormError(`Yazar şifresi en az ${MIN_PASSWORD_LENGTH} karakter olmalı.`);
      return;
    }
    const result = await mutation.run(
      'author-form',
      () => runAction({ action: editingId ? 'update_author' : 'create_author', ...(editingId ? { id: editingId } : {}), ...form }),
      { success: editingId ? 'Yazar güncellendi.' : 'Yazar oluşturuldu.' },
    );
    if (!result) return;
    resetForm();
    setTab('authors');
    await afterChange();
  }

  function editAuthor(author: AuthorRow) {
    const next = authorToForm(author);
    setEditingId(author.id);
    setForm(next);
    setFormBase(next);
    setFormError('');
    setTab('new');
  }

  async function setAuthorActive(author: AuthorRow, isActive: boolean, { skipConfirm = false } = {}) {
    if (!isActive && !skipConfirm) {
      const ok = await confirm({
        title: `${author.display_name} pasifleştirilsin mi?`,
        message: 'Yazarın profil sayfası ve yazıları sitede görünmez, yazar paneline giriş yapamaz. Daha sonra tekrar aktifleştirebilirsin.',
        confirmLabel: 'Pasifleştir',
        tone: 'danger',
      });
      if (!ok) return;
    }
    const result = await mutation.run(`author-${author.id}`, () => runAction({ action: 'set_author_active', id: author.id, isActive }), {
      success: isActive ? `${author.display_name} aktifleştirildi.` : `${author.display_name} pasifleştirildi.`,
      successToast: {
        actionLabel: 'Geri al',
        onAction: () => setAuthorActive(author, !isActive, { skipConfirm: true }),
      },
    });
    if (result) await afterChange();
  }

  async function deleteAuthor(author: AuthorRow) {
    const ok = await confirm({
      title: `${author.display_name} silinsin mi?`,
      message: 'Yazar ve tüm yazıları kalıcı olarak silinir. Bu işlem geri alınamaz.',
      confirmLabel: 'Yazarı sil',
      tone: 'danger',
      typedConfirmation: author.slug,
    });
    if (!ok) return;
    const result = await mutation.run(`author-${author.id}`, () => runAction({ action: 'delete_author', id: author.id }), {
      success: `${author.display_name} silindi.`,
    });
    if (result) await afterChange();
  }

  async function resetPassword(event: FormEvent<HTMLFormElement>, author: AuthorRow) {
    event.preventDefault();
    if (newPassword.trim().length < MIN_PASSWORD_LENGTH) {
      setPasswordError(`Yeni şifre en az ${MIN_PASSWORD_LENGTH} karakter olmalı.`);
      return;
    }
    setPasswordError('');
    const result = await mutation.run(
      `password-${author.id}`,
      () => runAction({ action: 'reset_author_password', id: author.id, password: newPassword.trim() }),
      { success: `${author.display_name} için şifre değiştirildi.` },
    );
    if (!result) return;
    setNewPassword('');
    setPasswordAuthorId(null);
  }

  async function setPostStatus(post: PostRow, status: PostStatus, { skipConfirm = false } = {}) {
    if (!skipConfirm) {
      const publishing = status === 'published';
      const ok = await confirm({
        title: publishing ? 'Yazı yayınlansın mı?' : 'Yazı yayından kaldırılsın mı?',
        message: publishing
          ? `"${post.title}" blogda herkese açık olarak yayınlanacak.`
          : `"${post.title}" blogdan kaldırılıp taslağa alınacak.`,
        confirmLabel: publishing ? 'Yayınla' : 'Taslağa al',
        tone: publishing ? 'primary' : 'danger',
      });
      if (!ok) return;
    }
    const result = await mutation.run(`post-${post.id}`, () => runAction({ action: 'set_post_status', id: post.id, status }), {
      success: status === 'published' ? 'Yazı yayınlandı.' : 'Yazı taslağa alındı.',
      successToast: {
        actionLabel: 'Geri al',
        onAction: () => setPostStatus(post, post.status, { skipConfirm: true }),
      },
    });
    if (result) await afterChange();
  }

  async function deletePost(post: PostRow) {
    const ok = await confirm({
      title: 'Yazı silinsin mi?',
      message: `"${post.title}" kalıcı olarak silinir. Bu işlem geri alınamaz.`,
      confirmLabel: 'Sil',
      tone: 'danger',
    });
    if (!ok) return;
    const result = await mutation.run(`post-${post.id}`, () => runAction({ action: 'delete_post', id: post.id }), {
      success: 'Yazı silindi.',
    });
    if (result) await afterChange();
  }

  async function startNewAuthor() {
    if (formDirty) {
      const ok = await confirm({
        title: 'Değişiklikler kaydedilmedi',
        message: 'Yazar formunda kaydedilmemiş değişiklikler var. Yeni yazara geçersen kaybolacak.',
        confirmLabel: 'Kaydetmeden devam et',
        cancelLabel: 'Formda kal',
        tone: 'danger',
      });
      if (!ok) return;
    }
    resetForm();
    setTab('new');
  }

  const tabItems = [
    { key: 'authors', label: 'Yazarlar' },
    { key: 'new', label: editingId ? 'Yazarı Düzenle' : 'Yeni Yazar' },
    { key: 'posts', label: 'Yazılar' },
  ];
  const filtersActive = Boolean(statusFilter || authorFilter || search.trim());
  const formBusy = mutation.isBusy('author-form');

  return (
    <div className="min-h-screen bg-page text-ink">
      <AdminPageHeader
        eyebrow="İçerik"
        title="Blog / Köşe Yazıları"
        description="Yazar ekle, profil linklerini yönet ve yazıların yayın durumunu takip et."
        actions={
          <Button type="button" size="sm" onClick={() => void startNewAuthor()}>
            Yeni Yazar
          </Button>
        }
      />

      <div className="space-y-6 px-4 py-8 sm:px-6 lg:px-9">
        {error ? (
          <AdminNotice
            title="Kayıtlar yüklenemedi"
            action={
              <Button type="button" size="sm" variant="outline" onClick={() => void reload()}>
                Tekrar dene
              </Button>
            }
          >
            {error}
          </AdminNotice>
        ) : null}

        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
          <AdminStatCard label="Yazar" value={data.stats.totalAuthors} tone="blue" />
          <AdminStatCard label="Aktif yazar" value={data.stats.activeAuthors} tone="green" />
          <AdminStatCard label="Yazı" value={data.stats.totalPosts} tone="blue" />
          <AdminStatCard label="Yayında" value={data.stats.publishedPosts} tone="green" />
          <AdminStatCard label="Taslak" value={data.stats.draftPosts} tone="yellow" />
        </div>

        <AdminTabs idBase="corner" tabs={tabItems} active={tab} onChange={(key) => void changeTab(key)} ariaLabel="Blog yönetimi sekmeleri" />

        <AdminTabPanel idBase="corner" active={tab}>
          {tab === 'new' ? (
            <form onSubmit={submitAuthor} noValidate className="max-w-3xl space-y-5 rounded-card border border-line bg-white p-6">
              <h2 className="text-lg font-extrabold tracking-tight text-ink">{editingId ? 'Yazarı düzenle' : 'Yeni yazar'}</h2>
              <div className="grid gap-5 md:grid-cols-2">
                <AdminField label="Yazar adı">
                  <input
                    ref={firstFieldRef}
                    value={form.displayName}
                    onChange={(event) =>
                      setForm((prev) => ({
                        ...prev,
                        displayName: event.target.value,
                        slug: editingId || prev.slug ? prev.slug : slugify(event.target.value),
                      }))
                    }
                    className={ADMIN_CONTROL_CLASS}
                    required
                  />
                </AdminField>
                <AdminField label="Profil adresi (slug)" hint={`Profil: /blog/yazar/${form.slug || 'yazar-adi'}`}>
                  <input
                    value={form.slug}
                    onChange={(event) => setForm((prev) => ({ ...prev, slug: slugify(event.target.value) }))}
                    className={ADMIN_CONTROL_CLASS}
                    required
                  />
                </AdminField>
                <AdminField label="Listeleme sırası" hint="Küçük sayı önce gösterilir.">
                  <input
                    type="number"
                    min="1"
                    max="9999"
                    value={form.displayOrder}
                    onChange={(event) => setForm((prev) => ({ ...prev, displayOrder: event.target.value }))}
                    className={ADMIN_CONTROL_CLASS}
                  />
                </AdminField>
                {!editingId ? (
                  <AdminField label="Yazar şifresi" hint={`En az ${MIN_PASSWORD_LENGTH} karakter. Yazar paneline giriş için kullanılır.`}>
                    <input
                      type="password"
                      autoComplete="new-password"
                      minLength={MIN_PASSWORD_LENGTH}
                      value={form.password}
                      onChange={(event) => setForm((prev) => ({ ...prev, password: event.target.value }))}
                      className={ADMIN_CONTROL_CLASS}
                      required
                    />
                  </AdminField>
                ) : null}
                <AdminField
                  label="Profil görseli"
                  hint={uploading ? 'Yükleniyor...' : 'JPEG, PNG, WebP, AVIF veya GIF; en fazla 5 MB.'}
                  after={
                    form.avatarImageUrl ? (
                      <div className="relative mt-3 h-20 w-20 overflow-hidden rounded-full border border-line">
                        <Image src={form.avatarImageUrl} alt="Profil görseli önizlemesi" fill unoptimized className="object-cover" />
                      </div>
                    ) : null
                  }
                >
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                    disabled={uploading}
                    onChange={(event) => void handleUpload(event)}
                    className={cn(ADMIN_CONTROL_CLASS, 'py-2.5 text-sm')}
                  />
                </AdminField>
              </div>
              <AdminField label="Kısa bio" hint={`${form.shortBio.length} / ${CORNER_SHORT_BIO_MAX_LENGTH} karakter`}>
                <textarea
                  maxLength={CORNER_SHORT_BIO_MAX_LENGTH}
                  value={form.shortBio}
                  onChange={(event) => setForm((prev) => ({ ...prev, shortBio: event.target.value }))}
                  className={cn(ADMIN_CONTROL_CLASS, 'min-h-24 py-2')}
                />
              </AdminField>
              <AdminField label="Profil metni">
                <textarea
                  value={form.bioContent}
                  onChange={(event) => setForm((prev) => ({ ...prev, bioContent: event.target.value }))}
                  className={cn(ADMIN_CONTROL_CLASS, 'min-h-36 py-2')}
                />
              </AdminField>
              {formError ? <AdminNotice>{formError}</AdminNotice> : null}
              <div className="flex flex-wrap gap-3">
                <Button type="submit" disabled={formBusy || uploading}>
                  {formBusy ? 'Kaydediliyor...' : editingId ? 'Yazarı Güncelle' : 'Yazar Oluştur'}
                </Button>
                {editingId || formDirty ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      resetForm();
                      setTab('authors');
                    }}
                  >
                    Vazgeç
                  </Button>
                ) : null}
              </div>
            </form>
          ) : null}

          {tab === 'authors' ? (
            !loaded ? (
              <p className="text-sm text-muted" role="status">
                Yazarlar yükleniyor...
              </p>
            ) : data.authors.length === 0 ? (
              <AdminEmptyState
                title="Henüz yazar yok"
                description="İlk yazarı ekleyerek blog bölümünü başlat."
                action={
                  <Button type="button" size="sm" onClick={() => setTab('new')}>
                    Yeni Yazar
                  </Button>
                }
              />
            ) : (
              <ul className="divide-y divide-line rounded-card border border-line bg-white">
                {data.authors.map((author) => {
                  const busy = mutation.isBusy(`author-${author.id}`);
                  const passwordOpen = passwordAuthorId === author.id;
                  return (
                    <li key={author.id} className="p-4 sm:p-5">
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full border border-line bg-band">
                            {author.avatar_image_url ? (
                              <Image src={author.avatar_image_url} alt="" fill unoptimized className="object-cover" />
                            ) : null}
                          </div>
                          <div className="min-w-0">
                            <h2 className="truncate font-bold text-ink">{author.display_name}</h2>
                            <p className="flex flex-wrap items-center gap-2 text-xs text-muted">
                              <span>/blog/yazar/{author.slug}</span>
                              <span>Sıra {author.display_order ?? 1000}</span>
                              <AdminStatusBadge
                                status={author.is_active ? 'active' : 'inactive'}
                                label={author.is_active ? 'Aktif' : 'Pasif'}
                              />
                            </p>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Link href={`/blog/yazar/${author.slug}`} target="_blank" className={LINK_BUTTON_CLASS}>
                            Profili gör
                          </Link>
                          <Link href={`/authors/${author.slug}`} target="_blank" className={LINK_BUTTON_CLASS}>
                            Yazar girişi
                          </Link>
                          <Button size="md" variant="outline" onClick={() => editAuthor(author)}>
                            Düzenle
                          </Button>
                          <Button
                            size="md"
                            variant="outline"
                            disabled={busy}
                            onClick={() => void setAuthorActive(author, !author.is_active)}
                          >
                            {author.is_active ? 'Pasifleştir' : 'Aktifleştir'}
                          </Button>
                          <Button
                            size="md"
                            variant="outline"
                            aria-expanded={passwordOpen}
                            onClick={() => {
                              setPasswordAuthorId(passwordOpen ? null : author.id);
                              setNewPassword('');
                              setPasswordError('');
                            }}
                          >
                            Şifre değiştir
                          </Button>
                          <Button size="md" variant="danger" disabled={busy} onClick={() => void deleteAuthor(author)}>
                            Sil
                          </Button>
                        </div>
                      </div>
                      {passwordOpen ? (
                        <form
                          onSubmit={(event) => void resetPassword(event, author)}
                          noValidate
                          className="mt-4 flex flex-wrap items-end gap-3 border-t border-line pt-4"
                        >
                          <div className="min-w-[240px] flex-1 sm:max-w-sm">
                            <label htmlFor={passwordInputId} className="mb-2 block text-sm font-semibold text-ink">
                              Yeni şifre
                            </label>
                            <input
                              id={passwordInputId}
                              type="password"
                              autoComplete="new-password"
                              minLength={MIN_PASSWORD_LENGTH}
                              value={newPassword}
                              onChange={(event) => setNewPassword(event.target.value)}
                              aria-describedby={passwordHintId}
                              aria-invalid={passwordError ? true : undefined}
                              className={ADMIN_CONTROL_CLASS}
                              autoFocus
                            />
                            <p id={passwordHintId} className={cn('mt-2 text-xs', passwordError ? 'font-medium text-alm-red-ink' : 'text-muted')}>
                              {passwordError || `En az ${MIN_PASSWORD_LENGTH} karakter. Yazar bir sonraki girişte bu şifreyi kullanır.`}
                            </p>
                          </div>
                          <Button type="submit" disabled={mutation.isBusy(`password-${author.id}`)}>
                            Şifreyi kaydet
                          </Button>
                        </form>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )
          ) : null}

          {tab === 'posts' ? (
            <div className="space-y-4">
              <AdminFilterBar title="Yazıları filtrele">
                <div className="min-w-[200px] flex-1">
                  <label htmlFor="corner-post-search" className="mb-2 block text-sm font-semibold text-ink">
                    Ara
                  </label>
                  <input
                    id="corner-post-search"
                    type="search"
                    value={search}
                    onChange={(event) => {
                      setSearch(event.target.value);
                      setPage(1);
                    }}
                    placeholder="Başlık veya özet"
                    className={ADMIN_CONTROL_CLASS}
                  />
                </div>
                <div className="w-full sm:w-44">
                  <label htmlFor="corner-post-status" className="mb-2 block text-sm font-semibold text-ink">
                    Durum
                  </label>
                  <select
                    id="corner-post-status"
                    value={statusFilter}
                    onChange={(event) => {
                      setStatusFilter(normalizeStatus(event.target.value));
                      setPage(1);
                    }}
                    className={ADMIN_CONTROL_CLASS}
                  >
                    <option value="">Tümü</option>
                    <option value="draft">Taslak</option>
                    <option value="published">Yayında</option>
                  </select>
                </div>
                <div className="w-full sm:w-56">
                  <label htmlFor="corner-post-author" className="mb-2 block text-sm font-semibold text-ink">
                    Yazar
                  </label>
                  <select
                    id="corner-post-author"
                    value={authorFilter}
                    onChange={(event) => {
                      setAuthorFilter(event.target.value);
                      setPage(1);
                    }}
                    className={ADMIN_CONTROL_CLASS}
                  >
                    <option value="">Tüm yazarlar</option>
                    {data.authors.map((author) => (
                      <option key={author.id} value={author.id}>
                        {author.display_name}
                      </option>
                    ))}
                  </select>
                </div>
              </AdminFilterBar>

              {!loaded ? (
                <p className="text-sm text-muted" role="status">
                  Yazılar yükleniyor...
                </p>
              ) : data.posts.length === 0 ? (
                <AdminEmptyState
                  title={filtersActive ? 'Filtreye uyan yazı yok' : 'Henüz yazı yok'}
                  description={
                    filtersActive
                      ? 'Filtreleri değiştir veya temizle.'
                      : 'Yazarlar kendi panellerinden yazı eklediğinde burada listelenir.'
                  }
                  action={
                    filtersActive ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setSearch('');
                          setStatusFilter('');
                          setAuthorFilter('');
                          setPage(1);
                        }}
                      >
                        Filtreleri temizle
                      </Button>
                    ) : undefined
                  }
                />
              ) : (
                <ul className={cn('divide-y divide-line rounded-card border border-line bg-white', loading && 'opacity-70')}>
                  {data.posts.map((post) => {
                    const author = authorById.get(post.author_id);
                    const authorName = author?.display_name || post.corner_authors?.display_name || 'Yazar';
                    const busy = mutation.isBusy(`post-${post.id}`);
                    return (
                      <li key={post.id} className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
                        <div className="min-w-0">
                          <p className="text-xs text-muted">
                            {authorName} · Güncelleme {formatDateTime(post.updated_at)}
                          </p>
                          <h3 className="mt-1 font-bold text-ink">{post.title}</h3>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <AdminStatusBadge
                            status={post.status}
                            label={post.status === 'published' ? 'Yayında' : 'Taslak'}
                            tone={post.status === 'published' ? 'green' : 'yellow'}
                          />
                          <Button
                            size="md"
                            variant={post.status === 'published' ? 'outline' : 'primary'}
                            disabled={busy}
                            onClick={() => void setPostStatus(post, post.status === 'published' ? 'draft' : 'published')}
                          >
                            {post.status === 'published' ? 'Taslağa al' : 'Yayınla'}
                          </Button>
                          <Button size="md" variant="danger" disabled={busy} onClick={() => void deletePost(post)}>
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
                limit={POSTS_PER_PAGE}
                total={data.postsTotal}
                shown={data.posts.length}
                onPageChange={setPage}
                noun="yazı"
                disabled={loading}
              />
            </div>
          ) : null}
        </AdminTabPanel>
      </div>
    </div>
  );
}
