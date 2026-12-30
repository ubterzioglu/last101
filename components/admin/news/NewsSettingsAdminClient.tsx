'use client';

import { useCallback, useEffect, useState } from 'react';
import { adminJsonFetch } from '@/components/admin/news/api';
import { useUnsavedFlag } from '@/components/admin/AdminSessionContext';
import { AdminEmptyState } from '@/components/admin/ui/AdminEmptyState';
import { ADMIN_CONTROL_CLASS, AdminField } from '@/components/admin/ui/AdminField';
import { AdminNotice } from '@/components/admin/ui/AdminNotice';
import { Button } from '@/components/ui/Button';
import { useAdminMutation } from '@/hooks/useAdminMutation';
import { adminErrorMessage } from '@/lib/admin/adminFetch';
import { cn } from '@/lib/utils/cn';
import { DEFAULT_ALLOWED_NEWS_LANGUAGES, PUBLISHABLE_NEWS_LANGUAGES, getNewsLanguageLabel } from '@/lib/news/shared';
import type { NewsLanguage, NewsPipelineSettingsRecord } from '@/types/news';

function toggleLanguage(current: readonly NewsLanguage[], language: NewsLanguage, enabled: boolean): NewsLanguage[] {
  const next = enabled ? [...current, language] : current.filter((item) => item !== language);
  return PUBLISHABLE_NEWS_LANGUAGES.filter((item) => next.includes(item));
}

export function NewsSettingsAdminClient() {
  const mutation = useAdminMutation();
  const [settings, setSettings] = useState<NewsPipelineSettingsRecord | null>(null);
  const [baseline, setBaseline] = useState('');
  const [error, setError] = useState('');
  const [validationError, setValidationError] = useState('');
  const [loading, setLoading] = useState(true);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const payload = await adminJsonFetch<{ item: NewsPipelineSettingsRecord | null }>('/api/admin/news/settings');
      setSettings(payload.item);
      setBaseline(JSON.stringify(payload.item));
    } catch (loadError) {
      setError(adminErrorMessage(loadError, 'Ayarlar yüklenemedi.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  const dirty = settings !== null && JSON.stringify(settings) !== baseline;
  useUnsavedFlag('news-settings', dirty);

  const allowedLanguages = settings?.allowed_languages ?? DEFAULT_ALLOWED_NEWS_LANGUAGES;

  async function saveSettings() {
    if (!settings) return;
    if (allowedLanguages.length === 0) {
      setValidationError('En az bir dil seçilmelidir.');
      return;
    }
    setValidationError('');
    const payload = await mutation.run(
      'save',
      () =>
        adminJsonFetch<{ item: NewsPipelineSettingsRecord }>('/api/admin/news/settings', {
          method: 'PATCH',
          body: { ...settings, allowed_languages: allowedLanguages },
        }),
      { success: 'Ayarlar kaydedildi.', errorFallback: 'Ayarlar kaydedilemedi.' },
    );
    if (!payload) return;
    setSettings(payload.item);
    setBaseline(JSON.stringify(payload.item));
  }

  if (loading) {
    return (
      <p className="py-16 text-center text-sm text-muted" role="status">
        Ayarlar yükleniyor...
      </p>
    );
  }

  if (error) {
    return (
      <AdminNotice
        title="Ayarlar yüklenemedi"
        action={
          <Button type="button" variant="outline" size="sm" onClick={() => void loadSettings()}>
            Tekrar dene
          </Button>
        }
      >
        {error}
      </AdminNotice>
    );
  }

  if (!settings) {
    return <AdminEmptyState title="Ayar kaydı bulunamadı" description="news_pipeline_settings tablosunda kayıt yok." />;
  }

  const set = (patch: Partial<NewsPipelineSettingsRecord>) => setSettings((current) => (current ? { ...current, ...patch } : current));

  return (
    <form
      className="rounded-card border border-line bg-white p-6"
      onSubmit={(event) => {
        event.preventDefault();
        void saveSettings();
      }}
    >
      {!settings.pipeline_enabled ? (
        <AdminNotice tone="warning" title="Pipeline kapalı" className="mb-5">
          Pipeline kapalıyken zamanlanmış ve elle başlatılan çalışmalar aday üretmez. Açmak için aşağıdaki kutuyu işaretleyip kaydet.
        </AdminNotice>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        <Switch label="Pipeline aktif" checked={settings.pipeline_enabled} onChange={(checked) => set({ pipeline_enabled: checked })} />
        <Switch label="Yapay zeka aktif" checked={settings.ai_enabled} onChange={(checked) => set({ ai_enabled: checked })} />
        <NumberField label="Yapay zeka günlük limiti" value={settings.ai_daily_limit} onChange={(value) => set({ ai_daily_limit: value })} />
        <NumberField label="Kaynak başına en fazla aday" value={settings.max_items_per_source} onChange={(value) => set({ max_items_per_source: value })} />
        <NumberField label="Ham veri saklama (gün)" value={settings.raw_retention_days} onChange={(value) => set({ raw_retention_days: value })} />
        <NumberField label="Çalışma kaydı saklama (gün)" value={settings.ingest_run_retention_days} onChange={(value) => set({ ingest_run_retention_days: value })} />
        <NumberField label="Reddedilen haber saklama (gün)" value={settings.rejected_posts_retention_days} onChange={(value) => set({ rejected_posts_retention_days: value })} />
        <Switch label="Adayları otomatik incelemeye al" checked={settings.auto_create_pending_review} onChange={(checked) => set({ auto_create_pending_review: checked })} />
      </div>

      <fieldset className="mt-4 rounded-card border border-line bg-band px-4 py-3" aria-describedby="news-languages-hint">
        <legend className="px-1 text-sm font-semibold text-ink">İzin verilen diller</legend>
        <p id="news-languages-hint" className="text-xs text-muted">
          Bu diller dışındaki haberler çekilirken elenir ve kuyruğa düşmez. Site Türkçe olduğu için İngilizce seçilemez.
        </p>
        <div className="mt-3 flex flex-wrap gap-4">
          {PUBLISHABLE_NEWS_LANGUAGES.map((language) => (
            <label key={language} className="flex min-h-[44px] items-center gap-2 text-sm text-ink">
              <input
                type="checkbox"
                className="h-4 w-4 accent-brand-700"
                checked={allowedLanguages.includes(language)}
                onChange={(e) => set({ allowed_languages: toggleLanguage(allowedLanguages, language, e.target.checked) })}
              />
              {getNewsLanguageLabel(language)}
            </label>
          ))}
        </div>
        {validationError ? (
          <p role="alert" className="mt-2 text-sm font-medium text-alm-red-ink">
            {validationError}
          </p>
        ) : null}
      </fieldset>

      <KeywordField
        key={`excluded-${baseline}`}
        label="Hariç kelimeler"
        initial={settings.excluded_keywords}
        onChange={(value) => set({ excluded_keywords: value })}
      />
      <KeywordField
        key={`priority-${baseline}`}
        label="Yüksek öncelikli kelimeler"
        initial={settings.high_priority_keywords}
        onChange={(value) => set({ high_priority_keywords: value })}
      />

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={mutation.isBusy('save') || !dirty}>
          {mutation.isBusy('save') ? 'Kaydediliyor...' : 'Ayarları kaydet'}
        </Button>
        {dirty ? <span className="text-sm text-muted">Kaydedilmemiş değişiklikler var.</span> : null}
      </div>
    </form>
  );
}

/** One keyword per line; keeps the raw text so Enter and blank lines work while typing. */
function KeywordField({ label, initial, onChange }: { label: string; initial: string[]; onChange: (value: string[]) => void }) {
  const [text, setText] = useState(() => initial.join('\n'));
  return (
    <AdminField label={label} hint="Her satıra bir kelime." className="mt-4">
      <textarea
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          onChange(e.target.value.split('\n').map((item) => item.trim()).filter(Boolean));
        }}
        className={cn(ADMIN_CONTROL_CLASS, 'min-h-32 py-3')}
      />
    </AdminField>
  );
}

function Switch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="flex min-h-[44px] items-center justify-between gap-4 rounded-card border border-line bg-band px-4 py-3 text-sm font-semibold text-ink">
      <span>{label}</span>
      <input type="checkbox" className="h-4 w-4 accent-brand-700" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

function NumberField({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <AdminField label={label}>
      <input type="number" value={value} onChange={(e) => onChange(Number(e.target.value) || 0)} className={ADMIN_CONTROL_CLASS} />
    </AdminField>
  );
}
