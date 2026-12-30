'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { ServiceFinderCandidateRecord, ServiceFinderJobRecord } from '@/lib/serviceFinder/admin';
import { useAdminSummary } from '@/components/admin/AdminSessionContext';
import { useConfirm } from '@/components/admin/ui/AdminConfirm';
import { AdminEmptyState } from '@/components/admin/ui/AdminEmptyState';
import { ADMIN_CONTROL_CLASS, AdminField } from '@/components/admin/ui/AdminField';
import { AdminNotice } from '@/components/admin/ui/AdminNotice';
import { AdminStatusBadge, type AdminStatusTone } from '@/components/admin/ui/AdminStatusBadge';
import { Chip } from '@/components/site/Chip';
import { TONE_STYLES } from '@/components/site/tones';
import { Button } from '@/components/ui/Button';
import { useAdminMutation } from '@/hooks/useAdminMutation';
import { adminErrorMessage, adminFetch } from '@/lib/admin/adminFetch';
import { formatDateTime } from '@/lib/admin/format';
import { cn } from '@/lib/utils/cn';

interface Template {
  id: string;
  template_key: string;
  label: string;
  provider_type: string;
  category_group: string;
}

interface JobDetail {
  job: ServiceFinderJobRecord;
  candidates: ServiceFinderCandidateRecord[];
  events: Array<{ id: number; event_type: string; event_level: string; message: string; created_at: string }>;
  sources: Array<{ id: string; source_url: string; source_domain: string; fetch_status: string; crawl_allowed: boolean | null }>;
}

const emptyForm = {
  template_id: '',
  provider_type: '',
  city: '',
  location_label: '',
  max_candidates: 10,
  soft_cap_usd: 1,
  hard_cap_usd: 2,
};

const JOB_STATUS: Record<string, { label: string; tone: AdminStatusTone }> = {
  queued: { label: 'Sırada', tone: 'neutral' },
  running: { label: 'Çalışıyor', tone: 'blue' },
  review: { label: 'İncelemede', tone: 'yellow' },
  completed: { label: 'Tamamlandı', tone: 'green' },
  failed: { label: 'Başarısız', tone: 'red' },
  cancelled: { label: 'İptal edildi', tone: 'neutral' },
  budget_stopped: { label: 'Bütçe limiti', tone: 'orange' },
};

const CANDIDATE_STATUS: Record<string, { label: string; tone: AdminStatusTone }> = {
  pending: { label: 'Bekliyor', tone: 'yellow' },
  needs_edit: { label: 'Düzenleme gerekli', tone: 'orange' },
  approved: { label: 'Onaylandı', tone: 'green' },
  published: { label: 'Yayında', tone: 'green' },
  rejected: { label: 'Reddedildi', tone: 'red' },
};

function jobStatus(status: string) {
  return JOB_STATUS[status] ?? { label: status, tone: 'neutral' as const };
}

function candidateStatus(status: string) {
  return CANDIDATE_STATUS[status] ?? { label: status, tone: 'neutral' as const };
}

function usd(value: number | string | null | undefined, digits = 2) {
  return `$${Number(value || 0).toFixed(digits)}`;
}

/** "Otomatik Tarama" sekmesi: Service Finder tarama işleri, adaylar ve olay günlüğü. */
export function ServiceFinderAdminClient() {
  const { confirm } = useConfirm();
  const { refresh: refreshSummary } = useAdminSummary();
  const mutation = useAdminMutation();
  const [templates, setTemplates] = useState<Template[]>([]);
  const [jobs, setJobs] = useState<ServiceFinderJobRecord[]>([]);
  const [jobsLoaded, setJobsLoaded] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<JobDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [loadError, setLoadError] = useState('');

  const loadJobs = useCallback(async () => {
    try {
      const payload = await adminFetch<{ items?: ServiceFinderJobRecord[] }>('/api/admin/service-finder/jobs');
      setJobs(payload.items ?? []);
      setLoadError('');
    } catch (error) {
      setLoadError(adminErrorMessage(error, 'Tarama işleri yüklenemedi.'));
    } finally {
      setJobsLoaded(true);
    }
  }, []);

  const loadTemplates = useCallback(async () => {
    try {
      const payload = await adminFetch<{ items?: Template[] }>('/api/admin/service-finder/templates');
      setTemplates(payload.items ?? []);
    } catch (error) {
      setLoadError(adminErrorMessage(error, 'Meslek şablonları yüklenemedi.'));
    }
  }, []);

  const loadDetail = useCallback(async (id: string) => {
    setDetailLoading(true);
    try {
      setDetail(await adminFetch<JobDetail>(`/api/admin/service-finder/jobs/${id}`));
    } catch (error) {
      setLoadError(adminErrorMessage(error, 'İş detayı yüklenemedi.'));
    } finally {
      setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadJobs();
    void loadTemplates();
  }, [loadJobs, loadTemplates]);

  useEffect(() => {
    if (selectedId) void loadDetail(selectedId);
  }, [selectedId, loadDetail]);

  function applyTemplate(templateId: string) {
    const tpl = templates.find((t) => t.id === templateId);
    setForm((s) => ({ ...s, template_id: templateId, provider_type: tpl?.provider_type ?? s.provider_type }));
  }

  async function createJob(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form.provider_type.trim() || !form.city.trim()) {
      setFormError('Meslek türü ve şehir zorunlu.');
      return;
    }
    if (form.hard_cap_usd < form.soft_cap_usd) {
      setFormError('Kesin limit, uyarı limitinden küçük olamaz.');
      return;
    }
    setFormError('');
    const result = await mutation.run(
      'create-job',
      () =>
        adminFetch('/api/admin/service-finder/jobs', {
          method: 'POST',
          body: { ...form, location_label: form.location_label || form.city },
        }),
      { success: 'Tarama işi oluşturuldu.' },
    );
    if (result === undefined) return;
    setForm(emptyForm);
    await loadJobs();
  }

  async function runJob(job: ServiceFinderJobRecord) {
    const ok = await confirm({
      title: 'Tarama çalıştırılsın mı?',
      message: (
        <>
          <p>
            &quot;{job.title}&quot; için ücretli arama ve çıkarım istekleri yapılır. Bu iş şu ana kadar {usd(job.cost_total_usd, 3)} harcadı.
          </p>
          <p className="mt-2">
            Uyarı limiti {usd(job.soft_cap_usd)}, kesin limit {usd(job.hard_cap_usd)}. Kesin limite ulaşınca tarama durur.
          </p>
        </>
      ),
      confirmLabel: 'Taramayı çalıştır',
    });
    if (!ok) return;
    const result = await mutation.run(
      `run-${job.id}`,
      () => adminFetch<{ status?: string; candidates?: number }>(`/api/admin/service-finder/jobs/${job.id}/run`, { method: 'POST', body: {} }),
      {
        success: (res) =>
          `Tarama tamamlandı: ${jobStatus(res.status ?? 'completed').label}${res.candidates != null ? `, ${res.candidates} aday` : ''}.`,
      },
    );
    if (result === undefined) return;
    await loadJobs();
    if (selectedId === job.id) await loadDetail(job.id);
    void refreshSummary();
  }

  async function reviewCandidate(candidate: ServiceFinderCandidateRecord, action: 'approve' | 'reject') {
    if (action === 'reject') {
      const ok = await confirm({
        title: 'Aday reddedilsin mi?',
        message: `"${candidate.canonical_name}" rehbere eklenmez.`,
        confirmLabel: 'Reddet',
        tone: 'danger',
      });
      if (!ok) return;
    }
    const result = await mutation.run(
      `candidate-${candidate.id}`,
      () => adminFetch(`/api/admin/service-finder/candidates/${candidate.id}`, { method: 'PATCH', body: { action } }),
      { success: action === 'approve' ? `"${candidate.canonical_name}" onaylandı ve rehbere eklendi.` : 'Aday reddedildi.' },
    );
    if (result === undefined) return;
    if (selectedId) await loadDetail(selectedId);
    void refreshSummary();
  }

  const creating = mutation.isBusy('create-job');

  return (
    <div className="space-y-6">
      {loadError ? (
        <AdminNotice
          action={
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                setLoadError('');
                void loadJobs();
                void loadTemplates();
              }}
            >
              Tekrar dene
            </Button>
          }
        >
          {loadError}
        </AdminNotice>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[380px_minmax(0,1fr)]">
        <div className="space-y-6">
          <form onSubmit={createJob} noValidate className="space-y-4 rounded-card border border-line bg-white p-6">
            <h2 className="text-lg font-extrabold tracking-tight text-ink">Yeni tarama işi</h2>
            <AdminField label="Meslek şablonu" hint="Şablon seçince meslek türü otomatik dolar.">
              <select value={form.template_id} onChange={(e) => applyTemplate(e.target.value)} className={ADMIN_CONTROL_CLASS}>
                <option value="">Şablon seç</option>
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label} ({t.provider_type})
                  </option>
                ))}
              </select>
            </AdminField>
            <AdminField label="Meslek türü" hint="Örnek: doctor, lawyer">
              <input
                value={form.provider_type}
                onChange={(e) => setForm((s) => ({ ...s, provider_type: e.target.value }))}
                className={ADMIN_CONTROL_CLASS}
                required
              />
            </AdminField>
            <AdminField label="Şehir">
              <input
                value={form.city}
                onChange={(e) => setForm((s) => ({ ...s, city: e.target.value, location_label: e.target.value }))}
                placeholder="Dortmund"
                className={ADMIN_CONTROL_CLASS}
                required
              />
            </AdminField>
            <div className="grid grid-cols-3 gap-3">
              <AdminField label="Maks. aday">
                <input
                  type="number"
                  min="1"
                  max="50"
                  value={String(form.max_candidates)}
                  onChange={(e) => setForm((s) => ({ ...s, max_candidates: Number(e.target.value) || 10 }))}
                  className={ADMIN_CONTROL_CLASS}
                />
              </AdminField>
              <AdminField label="Uyarı $">
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={String(form.soft_cap_usd)}
                  onChange={(e) => setForm((s) => ({ ...s, soft_cap_usd: Number(e.target.value) || 1 }))}
                  className={ADMIN_CONTROL_CLASS}
                />
              </AdminField>
              <AdminField label="Kesin $">
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={String(form.hard_cap_usd)}
                  onChange={(e) => setForm((s) => ({ ...s, hard_cap_usd: Number(e.target.value) || 2 }))}
                  className={ADMIN_CONTROL_CLASS}
                />
              </AdminField>
            </div>
            {formError ? <AdminNotice>{formError}</AdminNotice> : null}
            <Button type="submit" disabled={creating} className="w-full">
              {creating ? 'Oluşturuluyor...' : 'İş Oluştur'}
            </Button>
          </form>

          <section aria-labelledby="sf-jobs-heading" className="rounded-card border border-line bg-white p-6">
            <h2 id="sf-jobs-heading" className="text-lg font-extrabold tracking-tight text-ink">
              İşler
            </h2>
            {!jobsLoaded ? (
              <p className="mt-3 text-sm text-muted" role="status">
                Yükleniyor...
              </p>
            ) : jobs.length === 0 ? (
              <p className="mt-3 text-sm text-muted">Henüz tarama işi yok. Soldaki formdan ilk işi oluştur.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {jobs.map((job) => {
                  const status = jobStatus(job.status);
                  const selected = selectedId === job.id;
                  return (
                    <li key={job.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedId(job.id)}
                        aria-pressed={selected}
                        className={cn(
                          'flex min-h-[44px] w-full flex-col gap-1 rounded-btn border px-3 py-2.5 text-left text-sm transition-colors',
                          selected ? 'border-brand-700 bg-brand-50 text-brand-800' : 'border-line bg-white hover:bg-band',
                        )}
                      >
                        <span className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-ink">{job.title}</span>
                          <AdminStatusBadge status={job.status} label={status.label} tone={status.tone} />
                        </span>
                        <span className="text-xs text-muted">
                          {usd(job.cost_total_usd, 3)} / {usd(job.hard_cap_usd)} · {formatDateTime(job.created_at)}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        <section aria-label="İş detayı" className="rounded-card border border-line bg-white p-6">
          {!detail ? (
            <p className="text-sm text-muted">{detailLoading ? 'İş detayı yükleniyor...' : 'Detay için bir iş seç.'}</p>
          ) : (
            <div className={cn('space-y-6', detailLoading && 'opacity-70')}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-extrabold tracking-tight text-ink">{detail.job.title}</h2>
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted">
                    <AdminStatusBadge
                      status={detail.job.status}
                      label={jobStatus(detail.job.status).label}
                      tone={jobStatus(detail.job.status).tone}
                    />
                    <span>
                      {detail.job.search_requests} arama, {detail.job.extract_requests} çıkarım, {detail.job.classify_requests} sınıflandırma
                    </span>
                    <span>Maliyet {usd(detail.job.cost_total_usd, 3)}</span>
                  </p>
                  {detail.job.last_error_message ? (
                    <p className={cn('mt-2 text-sm', TONE_STYLES.red.text)}>Son hata: {detail.job.last_error_message}</p>
                  ) : null}
                </div>
                <Button type="button" disabled={mutation.isBusy(`run-${detail.job.id}`)} onClick={() => void runJob(detail.job)}>
                  {mutation.isBusy(`run-${detail.job.id}`) ? 'Tarama çalışıyor...' : 'Taramayı Çalıştır'}
                </Button>
              </div>

              <div>
                <h3 className="mb-3 text-sm font-bold text-ink">Adaylar ({detail.candidates.length})</h3>
                {detail.candidates.length === 0 ? (
                  <AdminEmptyState title="Henüz aday yok" description="Taramayı çalıştırınca bulunan adaylar burada listelenir." />
                ) : (
                  <ul className="divide-y divide-line rounded-card border border-line">
                    {detail.candidates.map((c) => {
                      const status = candidateStatus(c.review_status);
                      const reviewable = c.review_status === 'pending' || c.review_status === 'needs_edit';
                      const busy = mutation.isBusy(`candidate-${c.id}`);
                      return (
                        <li key={c.id} className="flex flex-wrap items-start justify-between gap-3 p-4">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-ink">{c.canonical_name}</span>
                              <Chip>{c.provider_type}</Chip>
                              <Chip tone="brand">Güven %{Number(c.confidence_score).toFixed(0)}</Chip>
                              <AdminStatusBadge status={c.review_status} label={status.label} tone={status.tone} />
                            </div>
                            <p className="mt-1 break-all text-xs text-muted">
                              {[c.city, c.profession_label, c.website_url].filter(Boolean).join(' · ')}
                            </p>
                            {c.contacts?.length ? (
                              <p className="mt-1 break-all text-xs text-muted">
                                {c.contacts.map((ct) => `${ct.type}: ${ct.value}`).join(' · ')}
                              </p>
                            ) : null}
                          </div>
                          {reviewable ? (
                            <div className="flex gap-2">
                              <Button variant="success" onClick={() => void reviewCandidate(c, 'approve')} disabled={busy}>
                                Onayla
                              </Button>
                              <Button variant="outline" onClick={() => void reviewCandidate(c, 'reject')} disabled={busy}>
                                Reddet
                              </Button>
                            </div>
                          ) : null}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <div>
                <h3 className="mb-3 text-sm font-bold text-ink">Olay günlüğü</h3>
                {detail.events.length === 0 ? (
                  <p className="text-sm text-muted">Kayıtlı olay yok.</p>
                ) : (
                  <ol className="max-h-64 space-y-1 overflow-y-auto text-xs">
                    {detail.events.map((ev) => (
                      <li
                        key={ev.id}
                        className={cn(
                          'rounded-tile px-2 py-1.5',
                          ev.event_level === 'warn' || ev.event_level === 'error'
                            ? cn(TONE_STYLES.red.wash, TONE_STYLES.red.text)
                            : 'bg-band text-ink',
                        )}
                      >
                        <span className="font-mono text-muted">{ev.event_type}</span>: {ev.message}
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
