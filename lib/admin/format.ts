/** Date and number formatting shared by the admin pages (tr-TR, Europe/Berlin wall clock). */

const TIME_ZONE = 'Europe/Berlin';

function toDate(value: string | number | Date | null | undefined): Date | null {
  if (value === null || value === undefined || value === '') return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** `30.12.2026 14:05`; `fallback` for empty or invalid input. */
export function formatDateTime(value: string | number | Date | null | undefined, fallback = '-'): string {
  const date = toDate(value);
  if (!date) return fallback;
  return date.toLocaleString('tr-TR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: TIME_ZONE,
  });
}

/** `30.12.2026`; `fallback` for empty or invalid input. */
export function formatDate(value: string | number | Date | null | undefined, fallback = '-'): string {
  const date = toDate(value);
  if (!date) return fallback;
  return date.toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: TIME_ZONE });
}

/** Human duration between two instants: `850 ms`, `42 sn`, `3 dk 5 sn`, `1 sa 4 dk`. */
export function formatDuration(start: string | null | undefined, end: string | null | undefined): string {
  const from = toDate(start);
  const to = toDate(end);
  if (!from || !to) return '-';
  const ms = Math.max(0, to.getTime() - from.getTime());
  if (ms < 1000) return `${ms} ms`;
  const seconds = Math.round(ms / 1000);
  if (seconds < 60) return `${seconds} sn`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} dk ${seconds % 60} sn`;
  return `${Math.floor(minutes / 60)} sa ${minutes % 60} dk`;
}

/** `5 dakika önce`, `2 saat önce`, `3 gün önce`; older dates fall back to formatDateTime. */
export function formatRelative(value: string | number | Date | null | undefined, now = Date.now()): string {
  const date = toDate(value);
  if (!date) return '-';
  const diff = Math.round((now - date.getTime()) / 1000);
  if (diff < 0) return formatDateTime(date);
  if (diff < 60) return 'az önce';
  if (diff < 3600) return `${Math.floor(diff / 60)} dakika önce`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} saat önce`;
  if (diff < 7 * 86400) return `${Math.floor(diff / 86400)} gün önce`;
  return formatDateTime(date);
}

export function formatCount(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '-';
  return value.toLocaleString('tr-TR');
}
