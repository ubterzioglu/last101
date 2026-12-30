import type { AdminStatusTone } from '@/components/admin/ui/AdminStatusBadge';
import type { NewsIngestRunRecord, NewsSourceRecord, NewsStatus } from '@/types/news';

/** Badge tone per news post status. */
export const NEWS_STATUS_TONES: Readonly<Record<NewsStatus, AdminStatusTone>> = {
  published: 'green',
  pending_review: 'yellow',
  rejected: 'red',
  draft: 'neutral',
  archived: 'neutral',
};

export const RUN_STATUS_LABELS: Readonly<Record<NewsIngestRunRecord['status'], string>> = {
  running: 'Çalışıyor',
  success: 'Başarılı',
  partial: 'Kısmen başarılı',
  failed: 'Başarısız',
};

export const RUN_STATUS_TONES: Readonly<Record<NewsIngestRunRecord['status'], AdminStatusTone>> = {
  running: 'blue',
  success: 'green',
  partial: 'yellow',
  failed: 'red',
};

export const TRIGGER_TYPE_LABELS: Readonly<Record<NewsIngestRunRecord['trigger_type'], string>> = {
  cron: 'Zamanlanmış',
  manual: 'Elle',
  retry: 'Yeniden deneme',
  source_test: 'Kaynak testi',
};

export const USAGE_MODE_LABELS: Readonly<Record<NewsSourceRecord['usage_mode'], string>> = {
  signal_only: 'Yalnız sinyal',
  short_excerpt_allowed: 'Kısa alıntı serbest',
  licensed: 'Lisanslı',
  manual_only: 'Yalnız elle',
};

export function runStatusLabel(status: string): string {
  return RUN_STATUS_LABELS[status as NewsIngestRunRecord['status']] ?? status;
}

export function triggerTypeLabel(trigger: string): string {
  return TRIGGER_TYPE_LABELS[trigger as NewsIngestRunRecord['trigger_type']] ?? trigger;
}
