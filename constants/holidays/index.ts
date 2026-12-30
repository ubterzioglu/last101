/**
 * Year registry for the holiday planners (/tatil/almanya, /tatil/turkiye).
 *
 * Every year has its own data file (de-<yıl>.ts, tr-<yıl>.ts). The calculators use
 * the merged maps below, so a range may cross the turn of the year (e.g. Noel 2026
 * to early January 2027). Add a new year by adding its files and one entry per map.
 */

import type { DataReview } from '@/lib/data-review';
import { defaultDatasetYear } from '@/lib/data-review';
import { DE_2026_ALL, DE_HOLIDAY_TIPS, type GermanHoliday, type GermanStateCode } from './de-2026';
import { DE_2027_ALL, DE_2027_HOLIDAY_TIPS } from './de-2027';
import { TR_2026_HOLIDAYS, TR_HOLIDAY_TIPS, type Holiday } from './tr-2026';
import { TR_2027_HOLIDAYS, TR_2027_HOLIDAY_TIPS } from './tr-2027';

export const HOLIDAY_YEARS = [2026, 2027] as const;
export type HolidayYear = (typeof HOLIDAY_YEARS)[number];

export interface HolidayTip {
  title: string;
  description: string;
  dates: string[];
  efficiency: string;
}

/** First and last day with holiday data; date inputs are limited to this range. */
export const HOLIDAY_COVERAGE = {
  start: `${HOLIDAY_YEARS[0]}-01-01`,
  end: `${HOLIDAY_YEARS[HOLIDAY_YEARS.length - 1]}-12-31`,
} as const;

export const DE_HOLIDAYS_BY_YEAR: Record<HolidayYear, GermanHoliday[]> = {
  2026: DE_2026_ALL,
  2027: DE_2027_ALL,
};

export const DE_TIPS_BY_YEAR: Record<HolidayYear, HolidayTip[]> = {
  2026: DE_HOLIDAY_TIPS,
  2027: DE_2027_HOLIDAY_TIPS,
};

export const TR_HOLIDAYS_BY_YEAR: Record<HolidayYear, Holiday[]> = {
  2026: TR_2026_HOLIDAYS,
  2027: TR_2027_HOLIDAYS,
};

export const TR_TIPS_BY_YEAR: Record<HolidayYear, HolidayTip[]> = {
  2026: TR_HOLIDAY_TIPS,
  2027: TR_2027_HOLIDAY_TIPS,
};

const REVIEWED_AT = '2026-12-30';

/** Source line under the German planner, per year. */
export const DE_HOLIDAY_REVIEW: Record<HolidayYear, DataReview> = {
  2026: {
    reviewedAt: REVIEWED_AT,
    sources: [{ label: 'ADAC Feiertage 2026', url: 'https://www.adac.de/news/reise-feiertage-brueckentage-2026/' }],
  },
  2027: {
    reviewedAt: REVIEWED_AT,
    sources: [{ label: 'ADAC Feiertage 2027', url: 'https://www.adac.de/news/reise-feiertage-brueckentage-2027/' }],
  },
};

/** Source line under the Turkish planner, per year. */
export const TR_HOLIDAY_REVIEW: Record<HolidayYear, DataReview> = {
  2026: {
    reviewedAt: REVIEWED_AT,
    sources: [
      { label: 'Diyanet: 2026 resmî tatil günleri', url: 'https://vakithesaplama.diyanet.gov.tr/icerik.php?icerik=158' },
      { label: '2429 sayılı Kanun', url: 'https://vakithesaplama.diyanet.gov.tr/2429_kanun.php' },
    ],
  },
  2027: {
    reviewedAt: REVIEWED_AT,
    sources: [
      { label: 'Diyanet: 2027 resmî tatil günleri', url: 'https://vakithesaplama.diyanet.gov.tr/icerik.php?icerik=159' },
      { label: 'Diyanet: 2027 dinî günler', url: 'https://vakithesaplama.diyanet.gov.tr/icerik.php?icerik=154' },
      { label: '2429 sayılı Kanun', url: 'https://vakithesaplama.diyanet.gov.tr/2429_kanun.php' },
    ],
  },
};

export function isHolidayYear(value: unknown): value is HolidayYear {
  return HOLIDAY_YEARS.includes(value as HolidayYear);
}

/** Current year in Europe/Berlin, clamped to the years with data. */
export function getDefaultHolidayYear(now: Date = new Date()): HolidayYear {
  return defaultDatasetYear(HOLIDAY_YEARS, now);
}

/** Year from the `?yil=` URL parameter; unknown or missing values fall back to the default year. */
export function resolveHolidayYear(param: string | string[] | undefined, now: Date = new Date()): HolidayYear {
  const raw = Array.isArray(param) ? param[0] : param;
  const year = raw && /^\d{4}$/.test(raw) ? Number(raw) : NaN;
  return isHolidayYear(year) ? year : getDefaultHolidayYear(now);
}

const ALL_TR_HOLIDAYS: Holiday[] = HOLIDAY_YEARS.flatMap((year) => TR_HOLIDAYS_BY_YEAR[year]);
const ALL_DE_HOLIDAYS: GermanHoliday[] = HOLIDAY_YEARS.flatMap((year) => DE_HOLIDAYS_BY_YEAR[year]);

/**
 * All Turkish holidays of every year, keyed by date. Two holidays on one date
 * (19 Mayıs 2027) are merged into one entry so the day is counted once.
 */
export const TR_HOLIDAY_MAP_ALL: ReadonlyMap<string, Holiday> = (() => {
  const map = new Map<string, Holiday>();
  for (const holiday of ALL_TR_HOLIDAYS) {
    const existing = map.get(holiday.date);
    map.set(
      holiday.date,
      existing
        ? { ...existing, name: `${existing.name} ve ${holiday.name}`, weight: Math.max(existing.weight, holiday.weight) }
        : holiday,
    );
  }
  return map;
})();

/** German holidays valid in one Bundesland; one year or all years. */
export function getGermanHolidays(state: GermanStateCode, year?: HolidayYear): GermanHoliday[] {
  const list = year ? DE_HOLIDAYS_BY_YEAR[year] : ALL_DE_HOLIDAYS;
  return list.filter((h) => h.states === 'ALL' || h.states.includes(state));
}

/** Date-keyed map of every year's holidays for one Bundesland (used by the calculator). */
export function createGermanHolidayMap(state: GermanStateCode): Map<string, GermanHoliday> {
  return new Map(getGermanHolidays(state).map((h) => [h.date, h]));
}
