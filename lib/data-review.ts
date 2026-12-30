// Shared metadata for time-sensitive datasets (salary parameters, holiday lists):
// when the figures were last checked and against which official sources.

export interface DataSource {
  label: string;
  url: string;
}

export interface DataReview {
  /** ISO date (YYYY-MM-DD) of the last check against the sources. */
  reviewedAt: string;
  sources: DataSource[];
  /** true when part of the dataset is not officially published yet. */
  provisional?: boolean;
  /** Visible Turkish note shown when `provisional` is true. */
  provisionalNote?: string;
}

const MONTHS_TR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

/** `2026-12-30` -> `Aralık 2026` (no Intl, so server and client render the same text). */
export function formatReviewMonth(isoDate: string): string {
  const [year, month] = isoDate.split('-').map(Number);
  const name = MONTHS_TR[(month || 1) - 1] ?? MONTHS_TR[0];
  return `${name} ${year}`;
}
