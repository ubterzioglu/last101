'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { adminJsonFetch } from '@/components/admin/news/api';
import { useAdminSummary } from '@/components/admin/AdminSessionContext';
import { ADMIN_CONTROL_CLASS } from '@/components/admin/ui/AdminField';
import { AdminNotice } from '@/components/admin/ui/AdminNotice';
import { AdminStatusBadge } from '@/components/admin/ui/AdminStatusBadge';
import { AdminTable, AdminTd, AdminTh, AdminThead, AdminTr } from '@/components/admin/ui/AdminTable';
import { Button } from '@/components/ui/Button';
import { useAdminMutation } from '@/hooks/useAdminMutation';
import { adminErrorMessage } from '@/lib/admin/adminFetch';
import { formatDateTime, formatDuration } from '@/lib/admin/format';
import { cn } from '@/lib/utils/cn';
import type { NewsIngestRunRecord, NewsPipelineSettingsRecord, NewsSourceRecord } from '@/types/news';
import { RUN_STATUS_TONES, runStatusLabel, triggerTypeLabel } from './newsLabels';

function isFailed(run: NewsIngestRunRecord): boolean {
  return run.status === 'failed' || run.status === 'partial';
}

function hasLog(log: NewsIngestRunRecord['log_json']): boolean {
  return Boolean(log && typeof log === 'object' && Object.keys(log).length > 0);
}

export function NewsPipelineAdminClient() {
  const { refresh: refreshSummary } = useAdminSummary();
  const mutation = useAdminMutation();
  const [runs, setRuns] = useState<NewsIngestRunRecord[]>([]);
  const [sources, setSources] = useState<NewsSourceRecord[]>([]);
  const [settings, setSettings] = useState<NewsPipelineSettingsRecord | null>(null);
  const [selectedSourceId, setSelectedSourceId] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [runsPayload, sourcesPayload, settingsPayload] = await Promise.all([
        adminJsonFetch<{ items: NewsIngestRunRecord[] }>('/api/admin/news/pipeline/runs'),
        adminJsonFetch<{ items: NewsSourceRecord[] }>('/api/admin/news/sources'),
        adminJsonFetch<{ item: NewsPipelineSettingsRecord | null }>('/api/admin/news/settings').catch(() => ({ item: null })),
      ]);
      setRuns(runsPayload.items || []);
      setSources(sourcesPayload.items || []);
      setSettings(settingsPayload.item);
    } catch (loadError) {
      setError(adminErrorMessage(loadError, 'Pipeline verisi yüklenemedi.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function runPipeline() {
    const result = await mutation.run(
      'run',
      () => adminJsonFetch('/api/admin/news/pipeline/run', { method: 'POST', body: { sourceId: selectedSourceId || null } }),
      { success: 'Pipeline tetiklendi. Sonuç birkaç dakika içinde listede görünür.', errorFallback: 'Pipeline tetiklenemedi.' },
    );
    if (result === undefined) return;
    void refreshSummary();
    await loadData();
  }

  const failedCount = runs.filter(isFailed).length;

  return (
    <div className="space-y-6">
      {settings && !settings.pipeline_enabled ? (
        <AdminNotice
          tone="warning"
          title="Pipeline kapalı"
          action={
            <Link href="/admin/haberler?tab=ayarlar" className="text-sm font-semibold text-brand-700 underline underline-offset-4">
              Ayarlara git
            </Link>
          }
        >
          Ayarlarda pipeline kapalı olduğu için zamanlanmış ve elle başlatılan çalışmalar aday üretmez.
        </AdminNotice>
      ) : null}

      <section aria-labelledby="pipeline-run-heading" className="rounded-card border border-line bg-white p-6">
        <h2 id="pipeline-run-heading" className="text-lg font-extrabold tracking-tight text-ink">
          Elle çalıştır
        </h2>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <select
            value={selectedSourceId}
            onChange={(e) => setSelectedSourceId(e.target.value)}
            aria-label="Çalıştırılacak kaynak"
            className={cn(ADMIN_CONTROL_CLASS, 'w-auto min-w-[240px]')}
          >
            <option value="">Tüm aktif kaynaklar</option>
            {sources.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
                {item.is_active ? '' : ' (pasif)'}
              </option>
            ))}
          </select>
          <Button type="button" onClick={() => void runPipeline()} disabled={mutation.isBusy('run')}>
            {mutation.isBusy('run') ? 'Çalıştırılıyor...' : 'Pipeline’ı şimdi çalıştır'}
          </Button>
          <Button type="button" variant="outline" onClick={() => void loadData()} disabled={loading}>
            {loading ? 'Yükleniyor...' : 'Yenile'}
          </Button>
        </div>
      </section>

      {error ? (
        <AdminNotice
          action={
            <Button type="button" variant="outline" size="sm" onClick={() => void loadData()}>
              Tekrar dene
            </Button>
          }
        >
          {error}
        </AdminNotice>
      ) : null}

      <section aria-labelledby="pipeline-runs-heading" className="rounded-card border border-line bg-white p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="pipeline-runs-heading" className="text-lg font-extrabold tracking-tight text-ink">
            Son çalışmalar
          </h2>
          {failedCount > 0 ? (
            <p className="text-sm font-semibold text-alm-red-ink">
              Son {runs.length} çalışmadan {failedCount} tanesi hatalı.
            </p>
          ) : null}
        </div>
        <div className="mt-5">
          {loading && runs.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted" role="status">
              Yükleniyor...
            </p>
          ) : runs.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted">Henüz pipeline çalışması yok.</p>
          ) : (
            <AdminTable caption="Son pipeline çalışmaları">
              <AdminThead>
                <AdminTr className="hover:bg-transparent">
                  <AdminTh>Başlangıç</AdminTh>
                  <AdminTh>Tetikleyici</AdminTh>
                  <AdminTh>Durum</AdminTh>
                  <AdminTh>Süre</AdminTh>
                  <AdminTh>Kaynak</AdminTh>
                  <AdminTh>Yeni aday</AdminTh>
                  <AdminTh>Tekrar</AdminTh>
                  <AdminTh>Hata</AdminTh>
                  <AdminTh>Günlük</AdminTh>
                </AdminTr>
              </AdminThead>
              <tbody>
                {runs.map((run) => {
                  const failed = isFailed(run);
                  return (
                    <AdminTr key={run.id} className={cn(failed && 'bg-alm-red/5 hover:bg-alm-red/10')}>
                      <AdminTd className="whitespace-nowrap text-ink">{formatDateTime(run.started_at)}</AdminTd>
                      <AdminTd className="text-muted">{triggerTypeLabel(run.trigger_type)}</AdminTd>
                      <AdminTd>
                        <AdminStatusBadge
                          status={run.status}
                          label={runStatusLabel(run.status)}
                          tone={RUN_STATUS_TONES[run.status] ?? 'neutral'}
                        />
                      </AdminTd>
                      <AdminTd className="whitespace-nowrap text-muted">
                        {run.finished_at ? formatDuration(run.started_at, run.finished_at) : run.status === 'running' ? 'Sürüyor' : '-'}
                      </AdminTd>
                      <AdminTd className="text-muted">{run.source_count}</AdminTd>
                      <AdminTd className="text-muted">{run.inserted_count}</AdminTd>
                      <AdminTd className="text-muted">{run.duplicate_count}</AdminTd>
                      <AdminTd className={cn(run.error_count > 0 ? 'font-semibold text-alm-red-ink' : 'text-muted')}>
                        {run.error_count}
                      </AdminTd>
                      <AdminTd>
                        {hasLog(run.log_json) ? (
                          <details className="max-w-[28rem]">
                            <summary className="cursor-pointer py-3 text-sm font-semibold text-brand-700">
                              Göster
                            </summary>
                            <pre className="mt-2 max-h-72 overflow-auto rounded-tile border border-line bg-band p-3 text-xs leading-5 text-ink">
                              {JSON.stringify(run.log_json, null, 2)}
                            </pre>
                          </details>
                        ) : (
                          <span className="text-muted">-</span>
                        )}
                      </AdminTd>
                    </AdminTr>
                  );
                })}
              </tbody>
            </AdminTable>
          )}
        </div>
      </section>
    </div>
  );
}
