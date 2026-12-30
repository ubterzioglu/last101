'use client';

import { useEffect, useId, useState, type FormEvent } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAdminSession, useAdminSummary } from '@/components/admin/AdminSessionContext';
import { ADMIN_CONTROL_CLASS } from '@/components/admin/ui/AdminField';
import { AdminNotice } from '@/components/admin/ui/AdminNotice';
import { AdminPageHeader } from '@/components/admin/ui/AdminPageHeader';
import { AdminStatCard } from '@/components/admin/ui/AdminStatCard';
import { TONE_STYLES } from '@/components/site/tones';
import { Button } from '@/components/ui/Button';
import { SESSION_EXPIRED_NOTICE, adminErrorMessage, adminFetch } from '@/lib/admin/adminFetch';
import type { AdminAuditRow } from '@/lib/admin/audit';
import { auditActionLabel, auditEntityLabel } from '@/lib/admin/auditLabels';
import { formatDateTime, formatDuration, formatRelative } from '@/lib/admin/format';
import { buildPendingTasks, isFailedRun, type AdminSummary, type SummaryCount } from '@/lib/admin/summary';
import { cn } from '@/lib/utils/cn';

function isSafeNext(next: string | null): next is string {
  return Boolean(next) && next!.startsWith('/admin') && !next!.startsWith('//');
}

/* -------------------------------------------------------------------- login */

function AdminLoginCard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextParam = searchParams.get('next');
  const { login, mode, expired } = useAdminSession();
  const usernameId = useId();
  const passwordId = useId();
  const errorId = useId();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const showExpired = !error && (expired || searchParams.get('expired') === '1');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!password) {
      setError('Şifre gerekli.');
      return;
    }
    setSubmitting(true);
    setError('');
    const result = await login(password, mode === 'database' ? username.trim() : undefined);
    setSubmitting(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setPassword('');
    router.replace(isSafeNext(nextParam) ? nextParam : '/admin');
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-page px-4 py-12">
      <div className="w-full max-w-[400px]">
        <Image src="/almanya101header.png" alt="almanya101" width={150} height={35} priority className="mx-auto h-8 w-auto" />
        <div className="mt-8 rounded-card border border-line bg-white p-6 sm:p-8">
          <h1 className="text-2xl font-extrabold tracking-[-0.02em] text-ink">Admin Paneli</h1>
          <p className="mt-2 text-sm text-muted">Yönetim bölümlerine giriş yap.</p>

          {showExpired ? (
            <AdminNotice tone="warning" className="mt-6">
              {SESSION_EXPIRED_NOTICE}
            </AdminNotice>
          ) : null}

          <form className="mt-6 space-y-4" onSubmit={handleSubmit} noValidate>
            {mode === 'database' ? (
              <div>
                <label htmlFor={usernameId} className="mb-2 block text-sm font-semibold text-ink">
                  Kullanıcı adı
                </label>
                <input
                  id={usernameId}
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  className={ADMIN_CONTROL_CLASS}
                />
              </div>
            ) : null}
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
        <p className="mt-6 text-center text-sm">
          <Link href="/" className="font-semibold text-brand-700 hover:text-brand-800">
            Siteye dön
          </Link>
        </p>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- dashboard */

function countText(value: SummaryCount): string {
  return value === null ? 'Yüklenemedi' : value.toLocaleString('tr-TR');
}

const RUN_STATUS_LABELS: Record<string, string> = {
  running: 'Çalışıyor',
  success: 'Başarılı',
  partial: 'Kısmen başarılı',
  failed: 'Başarısız',
};

function PipelineStatus({ summary }: { summary: AdminSummary }) {
  const { lastRun, pipelineEnabled, lastRunError } = summary.news;
  const failed = isFailedRun(lastRun);

  return (
    <div className="space-y-3">
      {pipelineEnabled === false ? (
        <AdminNotice
          tone="warning"
          title="Haber pipeline kapalı"
          action={
            <Link href="/admin/haberler?tab=ayarlar" className="text-sm font-semibold text-brand-700 underline underline-offset-4">
              Ayarlar
            </Link>
          }
        >
          Otomatik haber çekimi çalışmıyor. Yeniden açmak için haber ayarlarına git.
        </AdminNotice>
      ) : null}
      <p className="text-sm text-muted">
        {lastRunError ? (
          'Son pipeline çalışması yüklenemedi.'
        ) : lastRun ? (
          <>
            Son pipeline çalışması{' '}
            <span className={cn('font-semibold', failed ? TONE_STYLES.red.text : 'text-ink')}>
              {RUN_STATUS_LABELS[lastRun.status] ?? lastRun.status}
            </span>
            , {formatRelative(lastRun.started_at)} ({formatDateTime(lastRun.started_at)}
            {lastRun.finished_at ? `, süre ${formatDuration(lastRun.started_at, lastRun.finished_at)}` : ''}).{' '}
            <Link href="/admin/haberler?tab=pipeline" className="font-semibold text-brand-700 underline underline-offset-4">
              Pipeline geçmişi
            </Link>
          </>
        ) : (
          'Henüz pipeline çalışması yok.'
        )}
      </p>
    </div>
  );
}

function PendingTaskList({ summary }: { summary: AdminSummary }) {
  const tasks = buildPendingTasks(summary);
  const waiting = tasks.filter((task) => task.count !== 0);
  const done = tasks.filter((task) => task.count === 0);

  return (
    <section aria-labelledby="pending-heading">
      <h2 id="pending-heading" className="text-lg font-extrabold tracking-tight text-ink">
        Bekleyen işler
      </h2>
      {waiting.length === 0 ? (
        <p className="mt-3 text-sm text-muted">Bekleyen iş yok. Tüm kuyruklar boş.</p>
      ) : (
        <ul className="mt-3 divide-y divide-line rounded-card border border-line bg-white">
          {waiting.map((task) => (
            <li key={task.key}>
              <Link
                href={task.href}
                className="flex min-h-[56px] items-center gap-4 px-4 py-3 transition-colors hover:bg-band sm:px-5"
              >
                <span className={cn('h-2 w-2 shrink-0 rounded-full', TONE_STYLES[task.tone].solid)} aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-ink">{task.label}</span>
                  <span className="block text-xs text-muted">{task.detail}</span>
                </span>
                <span
                  className={cn(
                    'shrink-0 text-right text-lg font-extrabold tabular-nums',
                    task.count === null ? cn('text-sm', TONE_STYLES.red.text) : TONE_STYLES[task.tone].text,
                  )}
                >
                  {countText(task.count)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {done.length > 0 ? (
        <p className="mt-3 text-xs text-muted">Boş kuyruklar: {done.map((task) => task.label).join(', ')}.</p>
      ) : null}
    </section>
  );
}

function RecentActions() {
  const [items, setItems] = useState<AdminAuditRow[] | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    adminFetch<{ items?: AdminAuditRow[]; unavailable?: boolean }>('/api/admin/audit?limit=12', { signal: controller.signal })
      .then((payload) => {
        setUnavailable(Boolean(payload.unavailable));
        setItems(payload.items ?? []);
      })
      .catch((loadError) => {
        if (!controller.signal.aborted) setError(adminErrorMessage(loadError, 'Son işlemler yüklenemedi.'));
      });
    return () => controller.abort();
  }, []);

  return (
    <section aria-labelledby="recent-heading">
      <h2 id="recent-heading" className="text-lg font-extrabold tracking-tight text-ink">
        Son işlemler
      </h2>
      {error ? (
        <AdminNotice className="mt-3">{error}</AdminNotice>
      ) : items === null ? (
        <p className="mt-3 text-sm text-muted" role="status">
          Yükleniyor...
        </p>
      ) : unavailable ? (
        <p className="mt-3 text-sm text-muted">
          İşlem kaydı henüz etkin değil. Veritabanı güncellemesi uygulanınca admin işlemleri burada listelenir.
        </p>
      ) : items.length === 0 ? (
        <p className="mt-3 text-sm text-muted">Henüz kayıtlı işlem yok.</p>
      ) : (
        <ol className="mt-3 divide-y divide-line rounded-card border border-line bg-white">
          {items.map((item) => (
            <li key={item.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 px-4 py-3 text-sm sm:px-5">
              <span className="font-semibold text-ink">{auditActionLabel(item.action)}</span>
              <span className="text-ink">{auditEntityLabel(item.entity_type)}</span>
              {item.entity_id ? <span className="max-w-[14ch] truncate font-mono text-xs text-muted">{item.entity_id}</span> : null}
              <span className="ml-auto text-xs text-muted">
                {item.actor} · <time dateTime={item.created_at} title={formatDateTime(item.created_at)}>{formatRelative(item.created_at)}</time>
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function AdminDashboard() {
  const { summary, error, loading, refresh } = useAdminSummary();

  return (
    <div className="min-h-screen bg-page text-ink">
      <AdminPageHeader
        eyebrow="Yönetim"
        title="Genel Bakış"
        description="Bekleyen işler önem sırasına göre listelenir. Sayılar her dakika ve pencereye dönünce yenilenir."
        actions={
          <Button type="button" variant="outline" size="sm" onClick={() => void refresh()} disabled={loading}>
            {loading ? 'Yenileniyor...' : 'Yenile'}
          </Button>
        }
      />

      <div className="space-y-10 px-4 py-8 sm:px-6 lg:px-9">
        {error ? (
          <AdminNotice
            title="Özet yüklenemedi"
            action={
              <Button type="button" variant="outline" size="sm" onClick={() => void refresh()}>
                Tekrar dene
              </Button>
            }
          >
            {error}
          </AdminNotice>
        ) : null}

        {summary ? (
          <>
            {summary.failed.length > 0 ? (
              <AdminNotice tone="warning">
                Bazı sayılar yüklenemedi. Bunlar listede &quot;Yüklenemedi&quot; olarak görünür.
              </AdminNotice>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <AdminStatCard
                label="Onay bekleyen haber"
                value={countText(summary.news.pendingReview)}
                tone="yellow"
                href="/admin/haberler?tab=kuyruk&status=pending_review"
              />
              <AdminStatCard
                label="Bekleyen DevUser"
                value={countText(summary.members.pendingDevusers)}
                tone="blue"
                href="/admin/uyeler?tab=devuser&status=pending"
              />
              <AdminStatCard
                label="Bu hafta yeni üye"
                value={countText(summary.members.newThisWeek)}
                tone="green"
                href="/admin/uyeler"
              />
              <AdminStatCard
                label="Açık güvenlik notu"
                value={countText(summary.security.open)}
                tone="red"
                href="/admin/guvenlik-notlari?status=open"
              />
            </div>

            <PipelineStatus summary={summary} />

            <div className="grid gap-10 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
              <PendingTaskList summary={summary} />
              <RecentActions />
            </div>
          </>
        ) : !error ? (
          <p className="text-sm text-muted" role="status">
            Özet yükleniyor...
          </p>
        ) : null}
      </div>
    </div>
  );
}

/** `/admin`: the login card without a session, the dashboard with one. */
export function AdminHomeClient() {
  const { status } = useAdminSession();
  if (status !== 'authed') return <AdminLoginCard />;
  return <AdminDashboard />;
}
