'use client';

import { useCallback, useId, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useAdminSummary } from '@/components/admin/AdminSessionContext';
import { LoadState } from '@/components/admin/softwareHub/SectionShell';
import { useConfirm } from '@/components/admin/ui/AdminConfirm';
import { AdminEmptyState } from '@/components/admin/ui/AdminEmptyState';
import { ADMIN_CONTROL_CLASS } from '@/components/admin/ui/AdminField';
import { AdminFilterBar } from '@/components/admin/ui/AdminFilterBar';
import { AdminPageHeader } from '@/components/admin/ui/AdminPageHeader';
import { AdminPagination } from '@/components/admin/ui/AdminPagination';
import { AdminStatCard } from '@/components/admin/ui/AdminStatCard';
import { AdminStatusBadge } from '@/components/admin/ui/AdminStatusBadge';
import type { AdminStatusTone } from '@/components/admin/ui/AdminStatusBadge';
import { AdminTable, AdminTd, AdminTh, AdminThead, AdminTr } from '@/components/admin/ui/AdminTable';
import { AdminTabPanel, AdminTabs } from '@/components/admin/ui/AdminTabs';
import { useAdminToast } from '@/components/admin/ui/AdminToast';
import { TONE_STYLES } from '@/components/site/tones';
import { Button } from '@/components/ui/Button';
import { useAdminMutation } from '@/hooks/useAdminMutation';
import { useAdminResource } from '@/hooks/useAdminResource';
import { adminDownload, adminErrorMessage, adminFetch } from '@/lib/admin/adminFetch';
import { buildAdminListUrl } from '@/lib/admin/adminResource';
import { formatDateTime } from '@/lib/admin/format';
import { cn } from '@/lib/utils/cn';

const MEMBERS_API_URL = '/api/members-admin-list';
const DEVUSER_UPDATE_API_URL = '/api/devuser-admin-update';
const PAGE_SIZE = 25;
const IDBASE = 'members';

interface AuthUser {
  id: string;
  email: string | null;
  created_at: string | null;
  last_sign_in_at: string | null;
  email_confirmed_at: string | null;
  provider: string | null;
  has_devuser_profile: boolean;
}

interface DevUser {
  id: string;
  user_id: string | null;
  login_email: string | null;
  ad_soyad: string | null;
  sehir: string | null;
  rol: string | null;
  approval_status: string;
  created_at: string | null;
}

interface MembersStats {
  totalAuthUsers: number;
  totalDevusers: number;
  pendingDevusers: number;
  withoutProfile: number;
  newThisWeek: number;
}

type TabKey = 'auth' | 'devuser';
type DevUserAction = 'approve' | 'reject' | 'pending' | 'delete';

interface MembersData {
  tab: TabKey;
  items: Array<AuthUser | DevUser>;
  total: number;
  stats: MembersStats | null;
}

const EMPTY: MembersData = { tab: 'auth', items: [], total: 0, stats: null };

const TABS: ReadonlyArray<{ key: TabKey; label: string }> = [
  { key: 'auth', label: 'Kayıtlı kullanıcılar' },
  { key: 'devuser', label: 'DevUser profilleri' },
];

const STATUS_OPTIONS: Record<TabKey, ReadonlyArray<{ value: string; label: string }>> = {
  auth: [
    { value: 'confirmed', label: 'E-postası doğrulanmış' },
    { value: 'unconfirmed', label: 'E-postası doğrulanmamış' },
    { value: 'without_profile', label: 'DevUser profili olmayan' },
  ],
  devuser: [
    { value: 'pending', label: 'Onay bekleyen' },
    { value: 'approved', label: 'Onaylı' },
    { value: 'rejected', label: 'Reddedilen' },
  ],
};

const ACTION_SUCCESS: Record<DevUserAction, string> = {
  approve: 'Profil onaylandı.',
  reject: 'Profil reddedildi.',
  pending: 'Profil beklemeye alındı.',
  delete: 'Profil silindi.',
};

function devUserBadge(status: string): { label: string; tone: AdminStatusTone } {
  const normalized = String(status || 'pending').toLowerCase();
  if (normalized === 'approved') return { label: 'Onaylı', tone: 'green' };
  if (normalized === 'rejected') return { label: 'Reddedildi', tone: 'red' };
  return { label: 'Bekliyor', tone: 'yellow' };
}

function statCount(stats: MembersStats | null, key: keyof MembersStats): number | string {
  return stats ? stats[key] : '-';
}

export default function MembersAdminClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const toast = useAdminToast();
  const { confirm } = useConfirm();
  const { refresh: refreshSummary } = useAdminSummary();
  const { run, isBusy } = useAdminMutation();
  const searchId = useId();
  const statusId = useId();

  const tab: TabKey = searchParams.get('tab') === 'devuser' ? 'devuser' : 'auth';
  const rawStatus = searchParams.get('status') || '';
  const status = STATUS_OPTIONS[tab].some((option) => option.value === rawStatus) ? rawStatus : '';
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [downloading, setDownloading] = useState(false);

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

  const resource = useAdminResource<MembersData>({
    url: MEMBERS_API_URL,
    query: { tab, status, q: search, page, limit: PAGE_SIZE },
    initialData: EMPTY,
    errorLogLabel: 'Load members error:',
    select: (payload) => {
      const data = payload as Partial<MembersData> & { tab?: string };
      return {
        tab: data.tab === 'devuser' ? 'devuser' : 'auth',
        items: Array.isArray(data.items) ? data.items : [],
        total: Number(data.total || 0),
        stats: data.stats ?? null,
      };
    },
  });
  const { stats } = resource.data;
  // Rows are typed by the tab the response belongs to, so a tab switch never mixes shapes.
  const authRows = resource.data.tab === 'auth' ? (resource.data.items as AuthUser[]) : [];
  const devRows = resource.data.tab === 'devuser' ? (resource.data.items as DevUser[]) : [];
  const rowsForTab = resource.data.tab === tab ? resource.data.items : [];

  async function sendDevUserAction(id: string, action: DevUserAction) {
    await adminFetch(DEVUSER_UPDATE_API_URL, { method: 'POST', body: { id, action } });
  }

  async function handleDevUserAction(user: DevUser, action: DevUserAction) {
    const name = user.ad_soyad || user.login_email || 'Bu profil';
    if (action === 'reject' || action === 'delete') {
      const ok = await confirm(
        action === 'delete'
          ? {
              title: 'DevUser profili silinsin mi?',
              message: `${name} profili kalıcı olarak silinir. Supabase hesabı silinmez. Bu işlem geri alınamaz.`,
              confirmLabel: 'Sil',
              tone: 'danger',
            }
          : {
              title: 'Profil reddedilsin mi?',
              message: `${name} profili reddedilir ve üye listesinde görünmez.`,
              confirmLabel: 'Reddet',
              tone: 'danger',
            },
      );
      if (!ok) return;
    }

    const canUndo = action === 'approve' || action === 'reject';
    const result = await run(
      user.id,
      async () => {
        await sendDevUserAction(user.id, action);
        return true;
      },
      {
        success: ACTION_SUCCESS[action],
        successToast: canUndo
          ? {
              actionLabel: 'Geri al',
              onAction: async () => {
                await run(`${user.id}:undo`, () => sendDevUserAction(user.id, 'pending'), {
                  success: 'Profil yeniden beklemede.',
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

  async function handleDownload() {
    setDownloading(true);
    try {
      const url = buildAdminListUrl(MEMBERS_API_URL, { tab, status, q: search.trim(), format: 'csv' });
      await adminDownload(url, tab === 'auth' ? 'uyeler.csv' : 'devuser.csv');
    } catch (error) {
      toast.error(adminErrorMessage(error, 'CSV indirilemedi.'));
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="min-h-screen bg-page text-ink">
      <AdminPageHeader
        eyebrow="Topluluk"
        title="Üyeler"
        description="Siteye kayıtlı Supabase kullanıcıları ve DevUser topluluk profilleri. DevUser profillerini buradan onaylayabilirsin."
        actions={
          <>
            <Button type="button" variant="outline" size="sm" onClick={() => void handleDownload()} disabled={downloading}>
              {downloading ? 'Hazırlanıyor...' : 'CSV indir'}
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => void resource.reload()} disabled={resource.loading}>
              {resource.loading ? 'Yenileniyor...' : 'Yenile'}
            </Button>
          </>
        }
      />

      <section className="space-y-6 px-4 py-8 sm:px-6 lg:px-9">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <AdminStatCard label="Kayıtlı kullanıcı" value={statCount(stats, 'totalAuthUsers')} tone="blue" />
          <AdminStatCard label="Bu hafta yeni" value={statCount(stats, 'newThisWeek')} tone="green" />
          <AdminStatCard label="DevUser profili" value={statCount(stats, 'totalDevusers')} tone="teal" />
          <AdminStatCard label="Onay bekleyen DevUser" value={statCount(stats, 'pendingDevusers')} tone="yellow" />
          <AdminStatCard label="Profili olmayan" value={statCount(stats, 'withoutProfile')} tone="orange" />
        </div>

        <AdminTabs
          idBase={IDBASE}
          ariaLabel="Üye türü"
          tabs={TABS.map((item) => ({
            ...item,
            count: item.key === 'devuser' && stats ? stats.pendingDevusers : undefined,
          }))}
          active={tab}
          onChange={(key) => {
            setPage(1);
            updateQuery({ tab: key === 'devuser' ? 'devuser' : null, status: null });
          }}
        />

        <AdminTabPanel idBase={IDBASE} active={tab} className="space-y-6">
          <AdminFilterBar>
            <div className="min-w-[220px] flex-1">
              <label htmlFor={searchId} className="mb-2 block text-sm font-semibold text-ink">
                Ara
              </label>
              <input
                id={searchId}
                type="search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder={tab === 'auth' ? 'E-posta' : 'İsim, e-posta, şehir veya rol'}
                className={ADMIN_CONTROL_CLASS}
              />
            </div>
            <div className="min-w-[200px]">
              <label htmlFor={statusId} className="mb-2 block text-sm font-semibold text-ink">
                Durum
              </label>
              <select
                id={statusId}
                value={status}
                onChange={(event) => {
                  setPage(1);
                  updateQuery({ status: event.target.value || null });
                }}
                className={ADMIN_CONTROL_CLASS}
              >
                <option value="">Tümü</option>
                {STATUS_OPTIONS[tab].map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </AdminFilterBar>

          <LoadState loaded={resource.loaded} loading={resource.loading} error={resource.error} onRetry={() => void resource.reload()}>
            {rowsForTab.length === 0 ? (
              resource.loading ? (
                <p role="status" className="py-10 text-center text-sm text-muted">
                  Yükleniyor...
                </p>
              ) : (
                <AdminEmptyState title="Kayıt bulunamadı." description="Aramayı veya durum filtresini değiştirmeyi dene." />
              )
            ) : tab === 'auth' ? (
              <AdminTable className="min-w-[760px]" caption="Kayıtlı kullanıcılar">
                <AdminThead>
                  <AdminTr>
                    <AdminTh>E-posta</AdminTh>
                    <AdminTh>Kayıt</AdminTh>
                    <AdminTh>Son giriş</AdminTh>
                    <AdminTh>Sağlayıcı</AdminTh>
                    <AdminTh>E-posta durumu</AdminTh>
                    <AdminTh>DevUser profili</AdminTh>
                  </AdminTr>
                </AdminThead>
                <tbody>
                  {authRows.map((user) => (
                    <AdminTr key={user.id}>
                      <AdminTd className="font-medium">{user.email || '-'}</AdminTd>
                      <AdminTd className="whitespace-nowrap text-muted">{formatDateTime(user.created_at)}</AdminTd>
                      <AdminTd className="whitespace-nowrap text-muted">{formatDateTime(user.last_sign_in_at)}</AdminTd>
                      <AdminTd className="text-muted">{user.provider || 'email'}</AdminTd>
                      <AdminTd>
                        {user.email_confirmed_at ? (
                          <AdminStatusBadge status="approved" label="Doğrulandı" />
                        ) : (
                          <AdminStatusBadge status="pending" label="Doğrulanmadı" />
                        )}
                      </AdminTd>
                      <AdminTd>
                        {user.has_devuser_profile ? (
                          <span className={cn('font-semibold', TONE_STYLES.green.text)}>Var</span>
                        ) : (
                          <span className="text-muted">Yok</span>
                        )}
                      </AdminTd>
                    </AdminTr>
                  ))}
                </tbody>
              </AdminTable>
            ) : (
              <AdminTable className="min-w-[880px]" caption="DevUser profilleri">
                <AdminThead>
                  <AdminTr>
                    <AdminTh>Ad soyad</AdminTh>
                    <AdminTh>E-posta</AdminTh>
                    <AdminTh>Şehir</AdminTh>
                    <AdminTh>Rol</AdminTh>
                    <AdminTh>Kayıt</AdminTh>
                    <AdminTh>Onay</AdminTh>
                    <AdminTh>İşlemler</AdminTh>
                  </AdminTr>
                </AdminThead>
                <tbody>
                  {devRows.map((user) => {
                    const badge = devUserBadge(user.approval_status);
                    const normalized = String(user.approval_status || 'pending').toLowerCase();
                    const busy = isBusy(user.id);
                    return (
                      <AdminTr key={user.id}>
                        <AdminTd className="font-medium">{user.ad_soyad || '-'}</AdminTd>
                        <AdminTd className="text-muted">{user.login_email || '-'}</AdminTd>
                        <AdminTd className="text-muted">{user.sehir || '-'}</AdminTd>
                        <AdminTd className="text-muted">{user.rol || '-'}</AdminTd>
                        <AdminTd className="whitespace-nowrap text-muted">{formatDateTime(user.created_at)}</AdminTd>
                        <AdminTd>
                          <AdminStatusBadge status={user.approval_status} label={badge.label} tone={badge.tone} />
                        </AdminTd>
                        <AdminTd>
                          <div className="flex flex-wrap gap-2">
                            {normalized !== 'approved' ? (
                              <Button type="button" variant="success" size="sm" disabled={busy} onClick={() => void handleDevUserAction(user, 'approve')}>
                                Onayla
                              </Button>
                            ) : null}
                            {normalized !== 'pending' ? (
                              <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => void handleDevUserAction(user, 'pending')}>
                                Beklemeye al
                              </Button>
                            ) : null}
                            {normalized !== 'rejected' ? (
                              <Button type="button" variant="danger" size="sm" disabled={busy} onClick={() => void handleDevUserAction(user, 'reject')}>
                                Reddet
                              </Button>
                            ) : null}
                            <Button type="button" variant="danger" size="sm" disabled={busy} onClick={() => void handleDevUserAction(user, 'delete')}>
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
            <AdminPagination
              className="mt-4"
              page={page}
              limit={PAGE_SIZE}
              total={resource.data.tab === tab ? resource.data.total : 0}
              shown={rowsForTab.length}
              noun={tab === 'auth' ? 'kullanıcı' : 'profil'}
              onPageChange={setPage}
              disabled={resource.loading}
            />
          </LoadState>
        </AdminTabPanel>
      </section>
    </div>
  );
}
