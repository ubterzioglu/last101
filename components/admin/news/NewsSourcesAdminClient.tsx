'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { adminJsonFetch } from '@/components/admin/news/api';
import { useUnsavedFlag } from '@/components/admin/AdminSessionContext';
import { AdminEmptyState } from '@/components/admin/ui/AdminEmptyState';
import { ADMIN_CONTROL_CLASS, AdminField } from '@/components/admin/ui/AdminField';
import { AdminNotice } from '@/components/admin/ui/AdminNotice';
import { AdminTable, AdminTd, AdminTh, AdminThead, AdminTr } from '@/components/admin/ui/AdminTable';
import { Button } from '@/components/ui/Button';
import { useAdminMutation } from '@/hooks/useAdminMutation';
import { adminErrorMessage } from '@/lib/admin/adminFetch';
import { formatDateTime } from '@/lib/admin/format';
import { cn } from '@/lib/utils/cn';
import { USAGE_MODE_LABELS } from './newsLabels';
import {
  NEWS_CATEGORIES,
  NEWS_LANGUAGES,
  NEWS_LANGUAGE_LABELS,
  NEWS_SOURCE_TYPES,
  getNewsCategoryLabel,
  getNewsLanguageLabel,
} from '@/lib/news/shared';
import type { NewsCategory, NewsLanguage, NewsSourceRecord, NewsSourceType } from '@/types/news';

interface SourcesResponse {
  items: NewsSourceRecord[];
}

interface SourceForm {
  name: string;
  source_type: NewsSourceType;
  feed_url: string;
  homepage_url: string;
  default_category: NewsCategory;
  /** '' = karışık/bilinmiyor: dil yalnızca içerikten tespit edilir. */
  language_code: NewsLanguage | '';
  usage_mode: NewsSourceRecord['usage_mode'];
  priority: number;
  fetch_limit: number;
  is_active: boolean;
  config: Record<string, unknown>;
}

const USAGE_MODES: NewsSourceRecord['usage_mode'][] = ['signal_only', 'short_excerpt_allowed', 'licensed', 'manual_only'];
const SOURCE_LANGUAGE_OPTIONS: SourceForm['language_code'][] = [...NEWS_LANGUAGES, ''];
const SOURCE_LANGUAGE_LABELS: Record<string, string> = { ...NEWS_LANGUAGE_LABELS, '': 'Karışık / Bilinmiyor' };

const emptyForm: SourceForm = {
  name: '',
  source_type: 'rss',
  feed_url: '',
  homepage_url: '',
  default_category: 'almanya',
  language_code: 'tr',
  usage_mode: 'signal_only',
  priority: 50,
  fetch_limit: 10,
  is_active: true,
  config: {},
};

function toSourceForm(item: NewsSourceRecord): SourceForm {
  return {
    name: item.name,
    source_type: item.source_type,
    feed_url: item.feed_url || '',
    homepage_url: item.homepage_url || '',
    default_category: item.default_category,
    language_code: item.language_code ?? '',
    usage_mode: item.usage_mode,
    priority: item.priority,
    fetch_limit: item.fetch_limit,
    is_active: item.is_active,
    config: item.config || {},
  };
}

const GDELT_CONFIG_PLACEHOLDER = `{
  "query": "Turkish diaspora Germany",
  "timespan": "1d",
  "maxrecords": 100,
  "allowedLanguages": "Turkish,German"
}`;

export function NewsSourcesAdminClient() {
  const mutation = useAdminMutation();
  const [items, setItems] = useState<NewsSourceRecord[]>([]);
  const [form, setForm] = useState<SourceForm>(emptyForm);
  const [baseline, setBaseline] = useState(() => JSON.stringify(emptyForm));
  const [editingId, setEditingId] = useState<string | null>(null);
  const [configError, setConfigError] = useState('');
  const [formError, setFormError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(true);
  const formRef = useRef<HTMLFormElement>(null);

  const dirty = JSON.stringify(form) !== baseline;
  useUnsavedFlag('news-source-form', dirty);

  const loadSources = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const payload = await adminJsonFetch<SourcesResponse>('/api/admin/news/sources');
      setItems(payload.items || []);
    } catch (error) {
      setLoadError(adminErrorMessage(error, 'Kaynaklar yüklenemedi.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSources();
  }, [loadSources]);

  function resetForm(next: SourceForm = emptyForm, id: string | null = null) {
    setForm(next);
    setBaseline(JSON.stringify(next));
    setEditingId(id);
    setConfigError('');
    setFormError('');
  }

  function startEdit(item: NewsSourceRecord) {
    resetForm(toSourceForm(item), item.id);
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    formRef.current?.querySelector<HTMLInputElement>('input')?.focus({ preventScroll: true });
  }

  async function handleSubmit() {
    if (!form.name.trim()) {
      setFormError('Kaynak adı gerekli.');
      return;
    }
    if (form.source_type === 'gdelt' && configError) {
      setFormError('GDELT ayarı geçerli bir JSON nesnesi olmalı. Düzeltmeden kaydedilemez.');
      return;
    }
    setFormError('');
    const result = await mutation.run(
      'save',
      () =>
        editingId
          ? adminJsonFetch(`/api/admin/news/sources/${editingId}`, { method: 'PATCH', body: form })
          : adminJsonFetch('/api/admin/news/sources', { method: 'POST', body: form }),
      { success: editingId ? 'Kaynak güncellendi.' : 'Kaynak oluşturuldu.', errorFallback: 'Kaynak kaydedilemedi.' },
    );
    if (result === undefined) return;
    resetForm();
    await loadSources();
  }

  async function testSource(item: NewsSourceRecord) {
    await mutation.run(
      `test:${item.id}`,
      () =>
        adminJsonFetch<{ ok: boolean; status: number; preview: Array<{ title: string }> }>(`/api/admin/news/sources/${item.id}/test`, {
          method: 'POST',
          body: {},
        }),
      {
        success: (payload) =>
          `${item.name} test edildi (HTTP ${payload.status}). İlk kayıt: ${payload.preview?.[0]?.title || 'bulunamadı'}`,
        errorFallback: 'Kaynak test edilemedi.',
      },
    );
  }

  async function runSource(item: NewsSourceRecord) {
    const result = await mutation.run(
      `run:${item.id}`,
      () => adminJsonFetch(`/api/admin/news/sources/${item.id}/run`, { method: 'POST', body: {} }),
      { success: `${item.name} için çekim başlatıldı.`, errorFallback: 'Kaynak çalıştırılamadı.' },
    );
    if (result === undefined) return;
    await loadSources();
  }

  const failing = items.filter((item) => item.is_active && item.last_error).length;
  const saving = mutation.isBusy('save');

  return (
    <div className="grid gap-6 xl:grid-cols-[420px_minmax(0,1fr)]">
      <form
        ref={formRef}
        aria-labelledby="news-source-form-heading"
        className="scroll-mt-6 self-start rounded-card border border-line bg-white p-6"
        onSubmit={(event) => {
          event.preventDefault();
          void handleSubmit();
        }}
      >
        <h2 id="news-source-form-heading" className="text-2xl font-extrabold tracking-tight text-ink">
          {editingId ? 'Kaynağı düzenle' : 'Yeni kaynak'}
        </h2>
        <p className="mt-2 text-sm text-muted">Feed adresi, kategori ve öncelik alanlarını doldur.</p>

        <div className="mt-5 space-y-4">
          <Input label="Kaynak adı" value={form.name} onChange={(value) => setForm((s) => ({ ...s, name: value }))} />
          <Input label="Feed URL" type="url" value={form.feed_url} onChange={(value) => setForm((s) => ({ ...s, feed_url: value }))} />
          <Input label="Ana sayfa URL" type="url" value={form.homepage_url} onChange={(value) => setForm((s) => ({ ...s, homepage_url: value }))} />
          <Select label="Tür" value={form.source_type} onChange={(value) => setForm((s) => ({ ...s, source_type: value as NewsSourceType }))} options={NEWS_SOURCE_TYPES} />
          <Select label="Dil" value={form.language_code} onChange={(value) => setForm((s) => ({ ...s, language_code: value as SourceForm['language_code'] }))} options={SOURCE_LANGUAGE_OPTIONS} labels={SOURCE_LANGUAGE_LABELS} />
          {form.language_code === 'en' ? (
            <AdminNotice tone="warning">
              İngilizce kaynaklardan haber alınmaz; içerikten açıkça Türkçe veya Almanca olduğu anlaşılan öğeler hariç.
            </AdminNotice>
          ) : null}
          {form.source_type === 'gdelt' ? (
            <ConfigTextarea
              key={editingId ?? 'new'}
              label="GDELT ayarı (JSON)"
              value={form.config}
              placeholder={GDELT_CONFIG_PLACEHOLDER}
              onChange={(value) => setForm((s) => ({ ...s, config: value }))}
              onValidityChange={setConfigError}
            />
          ) : null}
          <Select label="Kategori" value={form.default_category} onChange={(value) => setForm((s) => ({ ...s, default_category: value as NewsCategory }))} options={NEWS_CATEGORIES} labels={Object.fromEntries(NEWS_CATEGORIES.map((item) => [item, getNewsCategoryLabel(item)]))} />
          <Select label="Kullanım modu" value={form.usage_mode} onChange={(value) => setForm((s) => ({ ...s, usage_mode: value as SourceForm['usage_mode'] }))} options={USAGE_MODES} labels={USAGE_MODE_LABELS} />
          <Input label="Öncelik" type="number" value={String(form.priority)} onChange={(value) => setForm((s) => ({ ...s, priority: Number(value) || 50 }))} />
          <Input label="Çekim limiti" type="number" value={String(form.fetch_limit)} onChange={(value) => setForm((s) => ({ ...s, fetch_limit: Number(value) || 10 }))} />
          <label className="flex min-h-[44px] items-center gap-3 text-sm font-semibold text-ink">
            <input type="checkbox" className="h-4 w-4 accent-brand-700" checked={form.is_active} onChange={(e) => setForm((s) => ({ ...s, is_active: e.target.checked }))} />
            Aktif
          </label>
        </div>

        {formError ? (
          <AdminNotice className="mt-4">{formError}</AdminNotice>
        ) : null}

        <div className="mt-6 flex flex-wrap gap-2">
          <Button type="submit" disabled={saving || (form.source_type === 'gdelt' && Boolean(configError))}>
            {saving ? 'Kaydediliyor...' : editingId ? 'Kaynağı güncelle' : 'Kaynağı oluştur'}
          </Button>
          {editingId || dirty ? (
            <Button type="button" variant="outline" disabled={saving} onClick={() => resetForm()}>
              {editingId ? 'İptal' : 'Temizle'}
            </Button>
          ) : null}
        </div>
      </form>

      <section aria-labelledby="news-sources-heading" className="rounded-card border border-line bg-white p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="news-sources-heading" className="text-2xl font-extrabold tracking-tight text-ink">
            Kaynaklar
          </h2>
          <p className="text-sm text-muted">
            {items.length} kaynak, {items.filter((item) => item.is_active).length} aktif
            {failing > 0 ? <span className="font-semibold text-alm-red-ink">, {failing} hatalı</span> : null}
          </p>
        </div>

        {loadError ? (
          <AdminNotice
            className="mt-4"
            action={
              <Button type="button" variant="outline" size="sm" onClick={() => void loadSources()}>
                Tekrar dene
              </Button>
            }
          >
            {loadError}
          </AdminNotice>
        ) : null}

        <div className="mt-5">
          {loading && items.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted" role="status">
              Kaynaklar yükleniyor...
            </p>
          ) : items.length === 0 && !loadError ? (
            <AdminEmptyState title="Henüz kaynak yok" description="Soldaki formdan ilk kaynağı ekle." />
          ) : items.length > 0 ? (
            <AdminTable caption="Haber kaynakları">
              <AdminThead>
                <AdminTr className="hover:bg-transparent">
                  <AdminTh>Kaynak</AdminTh>
                  <AdminTh>Tür</AdminTh>
                  <AdminTh>Dil</AdminTh>
                  <AdminTh>Kategori</AdminTh>
                  <AdminTh>Kullanım</AdminTh>
                  <AdminTh>Son başarı</AdminTh>
                  <AdminTh>Son hata</AdminTh>
                  <AdminTh>İşlemler</AdminTh>
                </AdminTr>
              </AdminThead>
              <tbody>
                {items.map((item) => {
                  const rowBusy = mutation.isBusy(`test:${item.id}`) || mutation.isBusy(`run:${item.id}`);
                  const failed = item.is_active && Boolean(item.last_error);
                  return (
                    <AdminTr key={item.id} className={cn(failed && 'bg-alm-red/5 hover:bg-alm-red/10', !item.is_active && 'text-muted')}>
                      <AdminTd>
                        <div className="font-semibold text-ink">
                          {item.name}
                          {!item.is_active ? <span className="ml-2 text-xs font-normal text-muted">(pasif)</span> : null}
                        </div>
                        <div className="mt-1 max-w-sm break-all text-xs text-muted">{item.feed_url || '-'}</div>
                      </AdminTd>
                      <AdminTd className="text-muted">{item.source_type}</AdminTd>
                      <AdminTd className="text-muted">{getNewsLanguageLabel(item.language_code)}</AdminTd>
                      <AdminTd className="text-muted">{getNewsCategoryLabel(item.default_category)}</AdminTd>
                      <AdminTd className="text-muted">{USAGE_MODE_LABELS[item.usage_mode] ?? item.usage_mode}</AdminTd>
                      <AdminTd className="whitespace-nowrap text-muted">{formatDateTime(item.last_success_at)}</AdminTd>
                      <AdminTd className={cn('max-w-xs break-words text-xs', failed ? 'font-medium text-alm-red-ink' : 'text-muted')}>
                        {item.last_error || '-'}
                      </AdminTd>
                      <AdminTd>
                        <div className="flex flex-wrap gap-2">
                          <Button type="button" variant="outline" size="sm" onClick={() => startEdit(item)}>
                            Düzenle
                          </Button>
                          <Button type="button" variant="outline" size="sm" onClick={() => void testSource(item)} disabled={rowBusy}>
                            {mutation.isBusy(`test:${item.id}`) ? 'Test ediliyor...' : 'Test et'}
                          </Button>
                          <Button type="button" size="sm" onClick={() => void runSource(item)} disabled={rowBusy}>
                            {mutation.isBusy(`run:${item.id}`) ? 'Çekiliyor...' : 'Şimdi çek'}
                          </Button>
                        </div>
                      </AdminTd>
                    </AdminTr>
                  );
                })}
              </tbody>
            </AdminTable>
          ) : null}
        </div>
      </section>
    </div>
  );
}

function Input({ label, value, onChange, type = 'text' }: { label: string; value: string; onChange: (value: string) => void; type?: string }) {
  return (
    <AdminField label={label}>
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)} className={ADMIN_CONTROL_CLASS} />
    </AdminField>
  );
}

function ConfigTextarea({
  label,
  value,
  placeholder,
  onChange,
  onValidityChange,
}: {
  label: string;
  value: Record<string, unknown>;
  placeholder?: string;
  onChange: (value: Record<string, unknown>) => void;
  /** Receives the parse error ('' when valid) so the form can block saving. */
  onValidityChange: (error: string) => void;
}) {
  const [text, setText] = useState(() => {
    const hasValue = value && Object.keys(value).length > 0;
    return hasValue ? JSON.stringify(value, null, 2) : '';
  });
  const [parseError, setParseErrorState] = useState('');

  const setParseError = (message: string) => {
    setParseErrorState(message);
    onValidityChange(message);
  };

  // A remount (other source, new form) starts valid.
  useEffect(() => {
    onValidityChange('');
    return () => onValidityChange('');
  }, [onValidityChange]);

  function handleChange(next: string) {
    setText(next);
    const trimmed = next.trim();
    if (!trimmed) {
      setParseError('');
      onChange({});
      return;
    }
    try {
      const parsed = JSON.parse(trimmed);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        setParseError('');
        onChange(parsed as Record<string, unknown>);
      } else {
        setParseError('JSON bir nesne olmalı, ör. { "query": "..." }.');
      }
    } catch {
      setParseError('Geçersiz JSON. Kaydetmeden önce düzelt.');
    }
  }

  return (
    <AdminField label={label} error={parseError || undefined}>
      <textarea
        value={text}
        placeholder={placeholder}
        onChange={(e) => handleChange(e.target.value)}
        rows={6}
        className={cn(ADMIN_CONTROL_CLASS, 'py-3 font-mono text-xs')}
      />
    </AdminField>
  );
}

function Select({
  label,
  value,
  onChange,
  options,
  labels,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly string[];
  labels?: Record<string, string>;
}) {
  return (
    <AdminField label={label}>
      <select value={value} onChange={(e) => onChange(e.target.value)} className={ADMIN_CONTROL_CLASS}>
        {options.map((option) => (
          <option key={option} value={option}>
            {labels?.[option] || option}
          </option>
        ))}
      </select>
    </AdminField>
  );
}
