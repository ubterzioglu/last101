'use client';

import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import BrokenLinkReportsAdminClient, { type BrokenLinkReport } from '@/components/BrokenLinkReportsAdminClient';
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
import { AdminTable, AdminTd, AdminTh, AdminThead, AdminTr } from '@/components/admin/ui/AdminTable';
import { AdminTabPanel, AdminTabs } from '@/components/admin/ui/AdminTabs';
import { useAdminToast } from '@/components/admin/ui/AdminToast';
import { Chip } from '@/components/site/Chip';
import { Button } from '@/components/ui/Button';
import { useAdminMutation } from '@/hooks/useAdminMutation';
import { useAdminResource } from '@/hooks/useAdminResource';
import { adminErrorMessage, adminFetch } from '@/lib/admin/adminFetch';
import { buildAdminListUrl } from '@/lib/admin/adminResource';
import { formatDateTime } from '@/lib/admin/format';
import { cn } from '@/lib/utils/cn';

type AgencyStatusFilter = 'all' | 'active' | 'inactive';
type AgencyCategory = 'İş Bulma Ajansları' | 'İngilizce İşe Alan Şirketler' | 'İş ve Kariyer Platformları';
type PageTab = 'ajanslar' | 'bildirimler';

interface AgencyRow {
  id: string;
  name: string;
  url: string;
  description: string;
  category: string | null;
  status: 'active' | 'inactive';
  created_at: string | null;
  updated_at: string | null;
}

interface AgencyData {
  agencies: AgencyRow[];
  total: number;
  stats: { total: number; active: number; inactive: number };
}

const AGENCIES_API_URL = '/api/recruitment-agencies-admin-list';
const AGENCIES_ACTION_API_URL = '/api/recruitment-agencies-admin-action';
const PAGE_SIZE = 25;
const CATEGORIES: AgencyCategory[] = ['İş Bulma Ajansları', 'İngilizce İşe Alan Şirketler', 'İş ve Kariyer Platformları'];

const EMPTY_DATA: AgencyData = { agencies: [], total: 0, stats: { total: 0, active: 0, inactive: 0 } };

const initialForm = {
  name: '',
  url: '',
  description: '',
  category: 'İş Bulma Ajansları' as AgencyCategory,
  status: 'active' as 'active' | 'inactive',
};

type AgencyForm = typeof initialForm;

function selectData(payload: unknown): AgencyData {
  const value = (payload ?? {}) as Partial<AgencyData> & { stats?: Partial<AgencyData['stats']> };
  return {
    agencies: Array.isArray(value.agencies) ? value.agencies : [],
    total: Number(value.total || 0),
    stats: {
      total: Number(value.stats?.total || 0),
      active: Number(value.stats?.active || 0),
      inactive: Number(value.stats?.inactive || 0),
    },
  };
}

function agencyToForm(agency: AgencyRow): AgencyForm {
  return {
    name: agency.name,
    url: agency.url,
    description: agency.description,
    category: (CATEGORIES as string[]).includes(agency.category || '') ? (agency.category as AgencyCategory) : 'İş Bulma Ajansları',
    status: agency.status,
  };
}

function normalizeTab(value: string | undefined): PageTab {
  return value === 'bildirimler' ? 'bildirimler' : 'ajanslar';
}

interface RecruitmentAgenciesAdminClientProps {
  initialTab?: string;
}

/** İşe Alım Ajansları: ajans listesi ve kullanıcıların gönderdiği kırık link bildirimleri. */
export default function RecruitmentAgenciesAdminClient({ initialTab }: RecruitmentAgenciesAdminClientProps) {
  const toast = useAdminToast();
  const { confirm } = useConfirm();
  const { summary } = useAdminSummary();
  const mutation = useAdminMutation();

  const [tab, setTab] = useState<PageTab>(() => normalizeTab(initialTab));
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<AgencyStatusFilter>('all');
  const [page, setPage] = useState(1);
  const [form, setForm] = useState<AgencyForm>(initialForm);
  const [formBase, setFormBase] = useState<AgencyForm>(initialForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formError, setFormError] = useState('');
  const formRef = useRef<HTMLFormElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);

  const { data, loading, loaded, error, reload } = useAdminResource<AgencyData>({
    url: AGENCIES_API_URL,
    query: { status: statusFilter === 'all' ? '' : statusFilter, search, page, limit: PAGE_SIZE },
    initialData: EMPTY_DATA,
    select: selectData,
    errorLogLabel: 'recruitment-agencies-admin-list',
    searchKeys: ['search'],
  });

  const formDirty = useMemo(() => JSON.stringify(form) !== JSON.stringify(formBase), [form, formBase]);
  useUnsavedFlag('agency-form', formDirty);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (tab === 'bildirimler') params.set('tab', 'bildirimler');
    else params.delete('tab');
    const query = params.toString();
    window.history.replaceState(window.history.state, '', query ? `${window.location.pathname}?${query}` : window.location.pathname);
  }, [tab]);

  function focusForm() {
    // Wait for the tab panel to render the form before scrolling to it.
    window.setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      nameRef.current?.focus({ preventScroll: true });
    }, 50);
  }

  function startEdit(agency: AgencyRow) {
    const next = agencyToForm(agency);
    setForm(next);
    setFormBase(next);
    setEditingId(agency.id);
    setFormError('');
    focusForm();
  }

  // "Ajansı düzenle" from a report: look the agency up by name, then open it in the form.
  async function editFromReport(report: BrokenLinkReport) {
    setSearch(report.agency_name);
    setStatusFilter('all');
    setPage(1);
    setTab('ajanslar');
    if (!report.agency_id) {
      toast.info('Bildirimde ajans kimliği yok; ajans adına göre arandı.');
      return;
    }
    try {
      const payload = await adminFetch(buildAdminListUrl(AGENCIES_API_URL, { search: report.agency_name, limit: 50 }));
      const match = selectData(payload).agencies.find((agency) => agency.id === report.agency_id);
      if (match) startEdit(match);
      else toast.error(`"${report.agency_name}" listede bulunamadı. Ajans silinmiş veya adı değişmiş olabilir.`);
    } catch (lookupError) {
      toast.error(adminErrorMessage(lookupError, 'Ajans bulunamadı.'));
    }
  }

  function resetForm() {
    setForm(initialForm);
    setFormBase(initialForm);
    setEditingId(null);
    setFormError('');
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form.name.trim() || !form.url.trim() || !form.description.trim()) {
      setFormError('Ajans adı, web adresi ve açıklama zorunlu.');
      return;
    }
    if (!/^https?:\/\//i.test(form.url.trim())) {
      setFormError('Web adresi http:// veya https:// ile başlamalı.');
      return;
    }
    setFormError('');
    const result = await mutation.run(
      'agency-form',
      () =>
        adminFetch(AGENCIES_ACTION_API_URL, {
          method: 'POST',
          body: {
            action: editingId ? 'update' : 'create',
            id: editingId || undefined,
            name: form.name.trim(),
            url: form.url.trim(),
            description: form.description.trim(),
            category: form.category,
            status: form.status,
          },
        }),
      { success: editingId ? 'Ajans güncellendi.' : 'Ajans eklendi.' },
    );
    if (result === undefined) return;
    resetForm();
    await reload();
  }

  async function handleDelete(agency: AgencyRow) {
    const ok = await confirm({
      title: 'Ajans silinsin mi?',
      message: `"${agency.name}" listeden kalıcı olarak silinir. Bu işlem geri alınamaz.`,
      confirmLabel: 'Sil',
      tone: 'danger',
    });
    if (!ok) return;
    const result = await mutation.run(
      `agency-${agency.id}`,
      () => adminFetch(AGENCIES_ACTION_API_URL, { method: 'POST', body: { action: 'delete', id: agency.id } }),
      { success: `"${agency.name}" silindi.` },
    );
    if (result === undefined) return;
    if (editingId === agency.id) resetForm();
    await reload();
  }

  async function changeTab(next: string) {
    const target = normalizeTab(next);
    if (target === 'bildirimler' && formDirty) {
      const ok = await confirm({
        title: 'Değişiklikler kaydedilmedi',
        message: 'Ajans formunda kaydedilmemiş değişiklikler var. Sekmeden çıkarsan kaybolacak.',
        confirmLabel: 'Kaydetmeden çık',
        cancelLabel: 'Formda kal',
        tone: 'danger',
      });
      if (!ok) return;
      resetForm();
    }
    setTab(target);
  }

  const openReports = summary?.directories.openBrokenLinks ?? undefined;
  const tabs = [
    { key: 'ajanslar', label: 'Ajanslar', count: undefined },
    { key: 'bildirimler', label: 'Bildirimler', count: openReports },
  ];
  const filtersActive = statusFilter !== 'all' || Boolean(search.trim());
  const saving = mutation.isBusy('agency-form');

  return (
    <div className="min-h-screen bg-page text-ink">
      <AdminPageHeader
        eyebrow="Dizinler"
        title="İşe Alım Ajansları"
        description="Sitede listelenen ajansları ve kariyer platformlarını yönet; kullanıcıların bildirdiği kırık linkleri çöz."
      />

      <div className="space-y-6 px-4 py-8 sm:px-6 lg:px-9">
        <AdminTabs idBase="agencies" tabs={tabs} active={tab} onChange={(key) => void changeTab(key)} ariaLabel="İşe alım ajansları sekmeleri" />

        <AdminTabPanel idBase="agencies" active={tab}>
          {tab === 'bildirimler' ? (
            <BrokenLinkReportsAdminClient onEditAgency={(report) => void editFromReport(report)} />
          ) : (
            <div className="space-y-8">
              <div className="grid grid-cols-3 gap-4">
                <AdminStatCard label="Toplam ajans" value={data.stats.total} tone="blue" />
                <AdminStatCard label="Aktif" value={data.stats.active} tone="green" />
                <AdminStatCard label="Pasif" value={data.stats.inactive} tone="red" />
              </div>

              <form
                ref={formRef}
                onSubmit={handleSubmit}
                noValidate
                className="scroll-mt-20 space-y-5 rounded-card border border-line bg-white p-6"
                aria-labelledby="agency-form-heading"
              >
                <h2 id="agency-form-heading" className="text-lg font-extrabold tracking-tight text-ink">
                  {editingId ? `Ajansı düzenle: ${formBase.name}` : 'Yeni ajans ekle'}
                </h2>
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <AdminField label="Ajans adı">
                    <input
                      ref={nameRef}
                      type="text"
                      value={form.name}
                      onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                      className={ADMIN_CONTROL_CLASS}
                      disabled={saving}
                      required
                    />
                  </AdminField>
                  <AdminField label="Web adresi" hint="https:// ile başlayan tam adres.">
                    <input
                      type="url"
                      value={form.url}
                      onChange={(e) => setForm((prev) => ({ ...prev, url: e.target.value }))}
                      className={ADMIN_CONTROL_CLASS}
                      disabled={saving}
                      required
                    />
                  </AdminField>
                  <AdminField label="Kategori">
                    <select
                      value={form.category}
                      onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value as AgencyCategory }))}
                      className={ADMIN_CONTROL_CLASS}
                      disabled={saving}
                    >
                      {CATEGORIES.map((category) => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                    </select>
                  </AdminField>
                  <AdminField label="Durum" hint="Pasif ajanslar sitede gösterilmez.">
                    <select
                      value={form.status}
                      onChange={(e) => setForm((prev) => ({ ...prev, status: e.target.value === 'active' ? 'active' : 'inactive' }))}
                      className={ADMIN_CONTROL_CLASS}
                      disabled={saving}
                    >
                      <option value="active">Aktif</option>
                      <option value="inactive">Pasif</option>
                    </select>
                  </AdminField>
                </div>
                <AdminField label="Açıklama">
                  <textarea
                    value={form.description}
                    onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                    rows={3}
                    className={cn(ADMIN_CONTROL_CLASS, 'resize-y py-2')}
                    disabled={saving}
                    required
                  />
                </AdminField>
                {formError ? <AdminNotice>{formError}</AdminNotice> : null}
                <div className="flex flex-wrap gap-3">
                  <Button type="submit" disabled={saving}>
                    {saving ? 'Kaydediliyor...' : editingId ? 'Güncelle' : 'Ekle'}
                  </Button>
                  {editingId || formDirty ? (
                    <Button type="button" variant="outline" onClick={resetForm}>
                      Vazgeç
                    </Button>
                  ) : null}
                </div>
              </form>

              <section aria-labelledby="agency-list-heading" className="space-y-4">
                <h2 id="agency-list-heading" className="text-lg font-extrabold tracking-tight text-ink">
                  Ajans listesi
                </h2>
                <AdminFilterBar>
                  <div className="min-w-[220px] flex-1">
                    <label htmlFor="agency-search" className="mb-2 block text-sm font-semibold text-ink">
                      Ara
                    </label>
                    <input
                      id="agency-search"
                      type="search"
                      placeholder="Ad, açıklama veya adres"
                      value={search}
                      onChange={(e) => {
                        setSearch(e.target.value);
                        setPage(1);
                      }}
                      className={ADMIN_CONTROL_CLASS}
                    />
                  </div>
                  <div className="w-full sm:w-44">
                    <label htmlFor="agency-status" className="mb-2 block text-sm font-semibold text-ink">
                      Durum
                    </label>
                    <select
                      id="agency-status"
                      value={statusFilter}
                      onChange={(e) => {
                        setStatusFilter(e.target.value as AgencyStatusFilter);
                        setPage(1);
                      }}
                      className={ADMIN_CONTROL_CLASS}
                    >
                      <option value="all">Tüm durumlar</option>
                      <option value="active">Aktif</option>
                      <option value="inactive">Pasif</option>
                    </select>
                  </div>
                </AdminFilterBar>

                {error ? (
                  <AdminNotice
                    title="Ajanslar yüklenemedi"
                    action={
                      <Button type="button" size="sm" variant="outline" onClick={() => void reload()}>
                        Tekrar dene
                      </Button>
                    }
                  >
                    {error}
                  </AdminNotice>
                ) : null}

                {!loaded ? (
                  <p className="text-sm text-muted" role="status">
                    Ajanslar yükleniyor...
                  </p>
                ) : data.agencies.length === 0 ? (
                  <AdminEmptyState
                    title={filtersActive ? 'Filtreye uyan ajans yok' : 'Henüz ajans yok'}
                    description={filtersActive ? 'Aramayı veya durum filtresini değiştir.' : 'Yukarıdaki formdan ilk ajansı ekle.'}
                  />
                ) : (
                  <div className={cn(loading && 'opacity-70')}>
                    <AdminTable caption="Ajans listesi">
                      <AdminThead>
                        <AdminTr className="hover:bg-transparent">
                          <AdminTh>Ajans</AdminTh>
                          <AdminTh>Web adresi</AdminTh>
                          <AdminTh>Kategori</AdminTh>
                          <AdminTh>Durum</AdminTh>
                          <AdminTh>Eklenme</AdminTh>
                          <AdminTh>İşlemler</AdminTh>
                        </AdminTr>
                      </AdminThead>
                      <tbody>
                        {data.agencies.map((agency) => {
                          const busy = mutation.isBusy(`agency-${agency.id}`);
                          return (
                            <AdminTr key={agency.id} className={cn(editingId === agency.id && 'bg-brand-50')}>
                              <AdminTd>
                                <div className="font-semibold">{agency.name}</div>
                                <div className="line-clamp-2 text-sm text-muted">{agency.description}</div>
                              </AdminTd>
                              <AdminTd>
                                <a
                                  href={agency.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="break-all text-sm text-brand-700 hover:underline"
                                >
                                  {agency.url.replace(/^https?:\/\//, '')}
                                </a>
                              </AdminTd>
                              <AdminTd>
                                <Chip tone="brand">{agency.category || '-'}</Chip>
                              </AdminTd>
                              <AdminTd>
                                <AdminStatusBadge
                                  status={agency.status}
                                  tone={agency.status === 'active' ? 'green' : 'neutral'}
                                  label={agency.status === 'active' ? 'Aktif' : 'Pasif'}
                                />
                              </AdminTd>
                              <AdminTd className="whitespace-nowrap text-muted">{formatDateTime(agency.created_at)}</AdminTd>
                              <AdminTd>
                                <div className="flex gap-2">
                                  <Button size="md" variant="outline" onClick={() => startEdit(agency)}>
                                    Düzenle
                                  </Button>
                                  <Button size="md" variant="danger" disabled={busy} onClick={() => void handleDelete(agency)}>
                                    Sil
                                  </Button>
                                </div>
                              </AdminTd>
                            </AdminTr>
                          );
                        })}
                      </tbody>
                    </AdminTable>
                  </div>
                )}

                <AdminPagination
                  page={page}
                  limit={PAGE_SIZE}
                  total={data.total}
                  shown={data.agencies.length}
                  onPageChange={setPage}
                  noun="ajans"
                  disabled={loading}
                />
              </section>
            </div>
          )}
        </AdminTabPanel>
      </div>
    </div>
  );
}
