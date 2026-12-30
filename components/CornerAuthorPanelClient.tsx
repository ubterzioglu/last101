'use client';

import { useCallback, useEffect, useId, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import MarkdownPreview from '@/components/MarkdownPreview';
import { AdminConfirmProvider, useConfirm } from '@/components/admin/ui/AdminConfirm';
import { AdminEmptyState } from '@/components/admin/ui/AdminEmptyState';
import { ADMIN_CONTROL_CLASS, AdminField } from '@/components/admin/ui/AdminField';
import { AdminNotice } from '@/components/admin/ui/AdminNotice';
import { AdminStatCard } from '@/components/admin/ui/AdminStatCard';
import { AdminStatusBadge } from '@/components/admin/ui/AdminStatusBadge';
import { AdminToastProvider, useAdminToast } from '@/components/admin/ui/AdminToast';
import { TONE_STYLES } from '@/components/site/tones';
import { Button } from '@/components/ui/Button';
import { CORNER_SHORT_BIO_MAX_LENGTH } from '@/constants/corner';
import {
  AdminFetchError,
  SESSION_EXPIRED_NOTICE,
  adminErrorMessage,
  adminFetch,
  formatRetryAfter,
  translateAdminError,
} from '@/lib/admin/adminFetch';
import { formatDate } from '@/lib/admin/format';
import { cn } from '@/lib/utils/cn';

interface Props {
  slug: string;
  mode: 'login' | 'panel';
}

interface PostRow {
  id: string;
  title: string;
  summary: string | null;
  content: string | null;
  cover_image_url: string | null;
  reading_minutes: number | null;
  status: 'draft' | 'published';
  published_at: string | null;
  created_at: string | null;
  updated_at: string | null;
}

interface PanelPayload {
  author?: { display_name?: string | null; short_bio?: string | null; avatar_image_url?: string | null } | null;
  posts?: PostRow[];
}

type SessionStatus = 'checking' | 'anonymous' | 'authed';

const emptyPostForm = {
  id: '',
  title: '',
  summary: '',
  content: '',
  coverImageUrl: '',
  readingMinutes: '3',
  status: 'draft' as 'draft' | 'published',
};

const emptyProfileForm = {
  displayName: '',
  shortBio: '',
  avatarImageUrl: '',
};

const LINK_BUTTON_CLASS =
  'inline-flex min-h-[44px] items-center justify-center rounded-btn border border-line bg-white px-4 text-sm font-semibold text-ink transition-colors hover:border-ink';

function withSlug(path: string, slug: string) {
  return `${path}?slug=${encodeURIComponent(slug)}`;
}

/* -------------------------------------------------------------------- login */

function AuthorLoginCard({
  slug,
  expired,
  onLoggedIn,
}: {
  slug: string;
  expired: boolean;
  onLoggedIn: () => void | Promise<void>;
}) {
  const passwordId = useId();
  const errorId = useId();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!password) {
      setError('Şifre gerekli.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const response = await fetch('/api/corner-author-verify', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ slug, password }),
      });
      const payload = (await response.json().catch(() => ({}))) as { error?: string };
      if (response.status === 429) {
        setError(formatRetryAfter(Number(response.headers.get('Retry-After')) || undefined));
        return;
      }
      if (!response.ok) {
        setError(translateAdminError(payload.error || 'Giriş başarısız.', response.status));
        return;
      }
      setPassword('');
      await onLoggedIn();
    } catch (loginError) {
      setError(adminErrorMessage(loginError, 'Giriş başarısız.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-page px-4 py-12">
      <div className="w-full max-w-[400px] rounded-card border border-line bg-white p-6 sm:p-8">
        <p className="text-[13px] font-bold uppercase tracking-[0.13em] text-brand-700">Blog / Köşe Yazıları</p>
        <h1 className="mt-2 text-2xl font-extrabold tracking-[-0.02em] text-ink">Yazar girişi</h1>
        <p className="mt-2 text-sm text-muted">
          <span className="font-semibold text-ink">/blog/yazar/{slug}</span> paneline giriş yap ve yazılarını yönet.
        </p>

        {expired && !error ? (
          <AdminNotice tone="warning" className="mt-6">
            {SESSION_EXPIRED_NOTICE}
          </AdminNotice>
        ) : null}

        <form className="mt-6 space-y-4" onSubmit={handleSubmit} noValidate>
          <div>
            <label htmlFor={passwordId} className="mb-2 block text-sm font-semibold text-ink">
              Şifre
            </label>
            <input
              id={passwordId}
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className={ADMIN_CONTROL_CLASS}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? errorId : undefined}
              autoFocus
            />
          </div>
          {error ? (
            <p id={errorId} role="alert" className={cn('text-sm font-medium', TONE_STYLES.red.text)}>
              {error}
            </p>
          ) : null}
          <Button type="submit" disabled={submitting} className="w-full">
            {submitting ? 'Giriş yapılıyor...' : 'Giriş Yap'}
          </Button>
        </form>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------- panel */

function AuthorPanel({ slug, onSessionLost, onLogout }: { slug: string; onSessionLost: () => void; onLogout: () => void }) {
  const toast = useAdminToast();
  const { confirm } = useConfirm();
  const [profileForm, setProfileForm] = useState(emptyProfileForm);
  const [postForm, setPostForm] = useState(emptyPostForm);
  const [posts, setPosts] = useState<PostRow[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPost, setSavingPost] = useState(false);
  const [busyPostId, setBusyPostId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const titleRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const editing = Boolean(postForm.id);
  const publishedCount = useMemo(() => posts.filter((post) => post.status === 'published').length, [posts]);

  /** Runs an author API call; a 401 sends the author back to the login card. */
  const call = useCallback(
    async <T,>(task: () => Promise<T>): Promise<T> => {
      try {
        return await task();
      } catch (error) {
        if (error instanceof AdminFetchError && error.status === 401) onSessionLost();
        throw error;
      }
    },
    [onSessionLost],
  );

  const loadPanel = useCallback(async () => {
    setLoadError('');
    try {
      const payload = await call(() =>
        adminFetch<PanelPayload>(withSlug('/api/corner-author-panel', slug), { skipAuthRedirect: true }),
      );
      setProfileForm({
        displayName: payload.author?.display_name || '',
        shortBio: payload.author?.short_bio || '',
        avatarImageUrl: payload.author?.avatar_image_url || '',
      });
      setPosts(Array.isArray(payload.posts) ? payload.posts : []);
    } catch (error) {
      setLoadError(adminErrorMessage(error, 'Panel yüklenemedi.'));
    } finally {
      setLoaded(true);
    }
  }, [call, slug]);

  useEffect(() => {
    void loadPanel();
  }, [loadPanel]);

  function runAction(body: Record<string, unknown>) {
    return call(() =>
      adminFetch(withSlug('/api/corner-author-action', slug), { method: 'POST', body, skipAuthRedirect: true }),
    );
  }

  async function handleUpload(event: ChangeEvent<HTMLInputElement>, folder: 'profile' | 'posts') {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setUploading(true);
    try {
      const body = new FormData();
      body.set('file', file);
      body.set('folder', folder);
      const payload = await call(() =>
        adminFetch<{ url?: string }>(withSlug('/api/corner-author-upload', slug), {
          method: 'POST',
          body,
          skipAuthRedirect: true,
        }),
      );
      const url = String(payload.url || '');
      if (folder === 'profile') setProfileForm((prev) => ({ ...prev, avatarImageUrl: url }));
      else setPostForm((prev) => ({ ...prev, coverImageUrl: url }));
      toast.success('Görsel yüklendi.');
    } catch (error) {
      toast.error(adminErrorMessage(error, 'Görsel yüklenemedi.'));
    } finally {
      setUploading(false);
    }
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavingProfile(true);
    try {
      await runAction({ action: 'update_profile', ...profileForm });
      toast.success('Profil kaydedildi.');
      await loadPanel();
    } catch (error) {
      toast.error(adminErrorMessage(error, 'Profil kaydedilemedi.'));
    } finally {
      setSavingProfile(false);
    }
  }

  async function savePost(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!postForm.title.trim()) {
      toast.error('Başlık gerekli.');
      titleRef.current?.focus();
      return;
    }
    setSavingPost(true);
    try {
      await runAction({
        action: editing ? 'update_post' : 'create_post',
        ...(editing ? { id: postForm.id } : {}),
        title: postForm.title,
        summary: postForm.summary,
        content: postForm.content,
        coverImageUrl: postForm.coverImageUrl,
        readingMinutes: postForm.readingMinutes,
        status: postForm.status,
      });
      toast.success(editing ? 'Yazı güncellendi.' : 'Yazı oluşturuldu.');
      setPostForm(emptyPostForm);
      await loadPanel();
    } catch (error) {
      toast.error(adminErrorMessage(error, 'Yazı kaydedilemedi.'));
    } finally {
      setSavingPost(false);
    }
  }

  function editPost(post: PostRow) {
    setPostForm({
      id: post.id,
      title: post.title || '',
      summary: post.summary || '',
      content: post.content || '',
      coverImageUrl: post.cover_image_url || '',
      readingMinutes: String(post.reading_minutes ?? 3),
      status: post.status || 'draft',
    });
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.setTimeout(() => titleRef.current?.focus({ preventScroll: true }), 300);
  }

  async function deletePost(post: PostRow) {
    const ok = await confirm({
      title: 'Yazı silinsin mi?',
      message: `"${post.title}" kalıcı olarak silinir. Bu işlem geri alınamaz.`,
      confirmLabel: 'Sil',
      tone: 'danger',
    });
    if (!ok) return;
    setBusyPostId(post.id);
    try {
      await runAction({ action: 'delete_post', id: post.id });
      if (postForm.id === post.id) setPostForm(emptyPostForm);
      toast.success('Yazı silindi.');
      await loadPanel();
    } catch (error) {
      toast.error(adminErrorMessage(error, 'Yazı silinemedi.'));
    } finally {
      setBusyPostId(null);
    }
  }

  return (
    <div className="bg-page text-ink">
      <div className="border-b border-line">
        <div className="container flex flex-wrap items-end justify-between gap-4 py-8">
          <div>
            <p className="text-[13px] font-bold uppercase tracking-[0.13em] text-brand-700">Blog / Köşe Yazıları</p>
            <h1 className="mt-2 text-[28px] font-extrabold leading-tight tracking-[-0.03em] text-ink sm:text-[32px]">Yazar paneli</h1>
            <p className="mt-2 text-sm text-muted">/blog/yazar/{slug} sayfan ve yazıların.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href={`/blog/yazar/${slug}`} target="_blank" className={LINK_BUTTON_CLASS}>
              Profilimi aç
            </Link>
            <Button type="button" variant="outline" onClick={onLogout}>
              Çıkış Yap
            </Button>
          </div>
        </div>
      </div>

      <div className="container space-y-8 py-8">
        {loadError ? (
          <AdminNotice
            title="Panel yüklenemedi"
            action={
              <Button type="button" size="sm" variant="outline" onClick={() => void loadPanel()}>
                Tekrar dene
              </Button>
            }
          >
            {loadError}
          </AdminNotice>
        ) : null}

        <div className="grid grid-cols-3 gap-4">
          <AdminStatCard label="Toplam yazı" value={posts.length} tone="blue" />
          <AdminStatCard label="Yayında" value={publishedCount} tone="green" />
          <AdminStatCard label="Taslak" value={posts.length - publishedCount} tone="yellow" />
        </div>

        <form onSubmit={saveProfile} className="space-y-5 rounded-card border border-line bg-white p-6">
          <h2 className="text-lg font-extrabold tracking-tight text-ink">Profil</h2>
          <div className="grid gap-5 md:grid-cols-2">
            <AdminField label="Profil adı">
              <input
                value={profileForm.displayName}
                onChange={(event) => setProfileForm((prev) => ({ ...prev, displayName: event.target.value }))}
                className={ADMIN_CONTROL_CLASS}
              />
            </AdminField>
            <AdminField
              label="Profil görseli"
              hint={uploading ? 'Yükleniyor...' : 'JPEG, PNG, WebP, AVIF veya GIF; en fazla 5 MB.'}
              after={
                profileForm.avatarImageUrl ? (
                  <div className="relative mt-3 h-14 w-14 overflow-hidden rounded-full border border-line">
                    <Image src={profileForm.avatarImageUrl} alt="Profil görseli önizlemesi" fill unoptimized className="object-cover" />
                  </div>
                ) : null
              }
            >
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                disabled={uploading}
                onChange={(event) => void handleUpload(event, 'profile')}
                className={cn(ADMIN_CONTROL_CLASS, 'py-2.5 text-sm')}
              />
            </AdminField>
          </div>
          <AdminField label="Kısa profil metni" hint={`${profileForm.shortBio.length} / ${CORNER_SHORT_BIO_MAX_LENGTH} karakter`}>
            <textarea
              maxLength={CORNER_SHORT_BIO_MAX_LENGTH}
              value={profileForm.shortBio}
              onChange={(event) => setProfileForm((prev) => ({ ...prev, shortBio: event.target.value }))}
              className={cn(ADMIN_CONTROL_CLASS, 'min-h-20 py-2')}
            />
          </AdminField>
          <Button type="submit" disabled={savingProfile || uploading}>
            {savingProfile ? 'Kaydediliyor...' : 'Profili Kaydet'}
          </Button>
        </form>

        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
          <form ref={formRef} onSubmit={savePost} noValidate className="scroll-mt-6 space-y-5 rounded-card border border-line bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-extrabold tracking-tight text-ink">{editing ? 'Yazıyı düzenle' : 'Yeni yazı'}</h2>
              {editing ? (
                <Button type="button" size="sm" variant="outline" onClick={() => setPostForm(emptyPostForm)}>
                  Yeni yazıya geç
                </Button>
              ) : null}
            </div>
            <div className="grid gap-5 md:grid-cols-[1fr_160px_120px]">
              <AdminField label="Başlık">
                <input
                  ref={titleRef}
                  value={postForm.title}
                  onChange={(event) => setPostForm((prev) => ({ ...prev, title: event.target.value }))}
                  className={ADMIN_CONTROL_CLASS}
                  required
                />
              </AdminField>
              <AdminField label="Durum">
                <select
                  value={postForm.status}
                  onChange={(event) =>
                    setPostForm((prev) => ({ ...prev, status: event.target.value === 'published' ? 'published' : 'draft' }))
                  }
                  className={ADMIN_CONTROL_CLASS}
                >
                  <option value="draft">Taslak</option>
                  <option value="published">Yayında</option>
                </select>
              </AdminField>
              <AdminField label="Okuma (dk)">
                <input
                  type="number"
                  min="1"
                  max="120"
                  value={postForm.readingMinutes}
                  onChange={(event) => setPostForm((prev) => ({ ...prev, readingMinutes: event.target.value }))}
                  className={ADMIN_CONTROL_CLASS}
                />
              </AdminField>
            </div>
            <AdminField label="Kısa özet">
              <textarea
                value={postForm.summary}
                onChange={(event) => setPostForm((prev) => ({ ...prev, summary: event.target.value }))}
                className={cn(ADMIN_CONTROL_CLASS, 'min-h-20 py-2')}
              />
            </AdminField>
            <AdminField
              label="Kapak görseli"
              hint={uploading ? 'Yükleniyor...' : 'JPEG, PNG, WebP, AVIF veya GIF; en fazla 5 MB.'}
              after={
                postForm.coverImageUrl ? (
                  <div className="relative mt-3 aspect-[16/8] overflow-hidden rounded-card border border-line">
                    <Image src={postForm.coverImageUrl} alt="Kapak görseli önizlemesi" fill unoptimized className="object-cover" />
                  </div>
                ) : null
              }
            >
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                disabled={uploading}
                onChange={(event) => void handleUpload(event, 'posts')}
                className={cn(ADMIN_CONTROL_CLASS, 'py-2.5 text-sm')}
              />
            </AdminField>
            <div className="grid gap-4 xl:grid-cols-2">
              <AdminField label="Yazı (Markdown)">
                <textarea
                  value={postForm.content}
                  onChange={(event) => setPostForm((prev) => ({ ...prev, content: event.target.value }))}
                  className={cn(ADMIN_CONTROL_CLASS, 'min-h-96 py-2 font-mono text-sm')}
                />
              </AdminField>
              <div>
                <p className="mb-2 text-sm font-semibold text-ink">Önizleme</p>
                <div className="min-h-96 rounded-btn border border-line bg-page p-4 text-ink">
                  {postForm.content ? (
                    <MarkdownPreview content={postForm.content} tone="light" />
                  ) : (
                    <p className="text-sm text-muted">Yazdıkça önizleme burada görünür.</p>
                  )}
                </div>
              </div>
            </div>
            <Button type="submit" disabled={savingPost || uploading} className="w-full">
              {savingPost ? 'Kaydediliyor...' : editing ? 'Yazıyı Güncelle' : 'Yazıyı Oluştur'}
            </Button>
          </form>

          <section aria-labelledby="author-posts-heading" className="rounded-card border border-line bg-white p-6">
            <h2 id="author-posts-heading" className="text-lg font-extrabold tracking-tight text-ink">
              Yazılarım
            </h2>
            {!loaded ? (
              <p className="mt-4 text-sm text-muted" role="status">
                Yükleniyor...
              </p>
            ) : posts.length === 0 ? (
              <AdminEmptyState className="mt-4" title="Henüz yazı yok" description="İlk yazını soldaki formdan oluştur." />
            ) : (
              <ul className="mt-4 divide-y divide-line">
                {posts.map((post) => (
                  <li key={post.id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs text-muted">{formatDate(post.published_at || post.created_at)}</p>
                        <h3 className="mt-1 font-bold leading-snug text-ink">{post.title}</h3>
                      </div>
                      <AdminStatusBadge
                        status={post.status}
                        label={post.status === 'published' ? 'Yayında' : 'Taslak'}
                        tone={post.status === 'published' ? 'green' : 'yellow'}
                      />
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button type="button" size="md" variant="outline" onClick={() => editPost(post)}>
                        Düzenle
                      </Button>
                      <Button
                        type="button"
                        size="md"
                        variant="danger"
                        disabled={busyPostId === post.id}
                        onClick={() => void deletePost(post)}
                      >
                        Sil
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

/* --------------------------------------------------------------------- root */

function CornerAuthorPanelInner({ slug, mode }: Props) {
  const router = useRouter();
  const toast = useAdminToast();
  const [status, setStatus] = useState<SessionStatus>('checking');
  const [expired, setExpired] = useState(false);
  const panelPath = `/authors/${slug}/panel`;

  useEffect(() => {
    let cancelled = false;
    adminFetch<{ authenticated?: boolean }>(withSlug('/api/corner-author-verify', slug), { skipAuthRedirect: true })
      .then((payload) => {
        if (cancelled) return;
        if (payload.authenticated && mode === 'login') {
          router.replace(panelPath);
          return;
        }
        setStatus(payload.authenticated ? 'authed' : 'anonymous');
      })
      .catch(() => {
        if (!cancelled) setStatus('anonymous');
      });
    return () => {
      cancelled = true;
    };
  }, [mode, panelPath, router, slug]);

  const handleSessionLost = useCallback(() => {
    setExpired(true);
    setStatus('anonymous');
  }, []);

  async function handleLogout() {
    try {
      await adminFetch('/api/corner-author-verify', { method: 'DELETE', skipAuthRedirect: true });
    } catch {
      // The cookie is HttpOnly; the UI forgets the session either way.
    }
    setExpired(false);
    setStatus('anonymous');
    toast.info('Çıkış yapıldı.');
  }

  if (status === 'checking') {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-page text-sm text-muted" role="status">
        Oturum kontrol ediliyor...
      </div>
    );
  }

  if (status === 'anonymous' || mode === 'login') {
    return (
      <AuthorLoginCard
        slug={slug}
        expired={expired}
        onLoggedIn={() => {
          setExpired(false);
          if (mode === 'login') router.push(panelPath);
          else setStatus('authed');
        }}
      />
    );
  }

  return <AuthorPanel slug={slug} onSessionLost={handleSessionLost} onLogout={() => void handleLogout()} />;
}

/** Blog yazarı girişi (`mode="login"`) ve paneli (`mode="panel"`); oturum HttpOnly `a101_author` çerezidir. */
export default function CornerAuthorPanelClient(props: Props) {
  return (
    <AdminToastProvider>
      <AdminConfirmProvider>
        <CornerAuthorPanelInner {...props} />
      </AdminConfirmProvider>
    </AdminToastProvider>
  );
}
