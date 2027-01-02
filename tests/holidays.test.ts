import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { load } from 'cheerio';
import { describe, expect, it } from 'vitest';

import { GermanHolidayCalculator } from '@/components/holiday/german-holiday-calculator';
import { HolidayCalculator } from '@/components/holiday/holiday-calculator';
import {
  DE_HOLIDAYS_BY_YEAR,
  DE_TIPS_BY_YEAR,
  HOLIDAY_YEARS,
  TR_HOLIDAYS_BY_YEAR,
  TR_HOLIDAY_MAP_ALL,
  TR_TIPS_BY_YEAR,
  formatHolidayYears,
  getActiveHolidayYears,
  getDefaultHolidayYear,
  getHolidayCoverage,
  getGermanHolidays,
  resolveHolidayYear,
  type HolidayYear,
} from '@/constants/holidays';
import { DE_2026_NATIONAL } from '@/constants/holidays/de-2026';
import { DE_2027_NATIONAL } from '@/constants/holidays/de-2027';
import { DE_2028_NATIONAL } from '@/constants/holidays/de-2028';
import { calculateDERange, calculateTRRange, parseISODate } from '@/lib/utils/holiday-calculator';

/** Gregorian Easter Sunday (anonymous Gregorian algorithm), independent of the data files. */
function easterSunday(year: number): string {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function shift(iso: string, days: number): string {
  const d = parseISODate(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function weekday(iso: string): number {
  return parseISODate(iso).getUTCDay();
}

function dateOf(year: HolidayYear, name: string, state: 'BY' | 'BB' | 'BE' = 'BY'): string | undefined {
  return getGermanHolidays(state, year).find((h) => h.name === name)?.date;
}

describe('holiday datasets', () => {
  it('has the same number of holidays every year', () => {
    expect(DE_2026_NATIONAL).toHaveLength(9);
    expect(DE_2027_NATIONAL).toHaveLength(9);
    expect(DE_2028_NATIONAL).toHaveLength(9);
    expect(DE_HOLIDAYS_BY_YEAR[2026]).toHaveLength(19);
    expect(DE_HOLIDAYS_BY_YEAR[2027]).toHaveLength(19);
    // 2028 adds Berlin's one-off holiday on 17 June.
    expect(DE_HOLIDAYS_BY_YEAR[2028]).toHaveLength(20);
    expect(TR_HOLIDAYS_BY_YEAR[2026]).toHaveLength(17);
    // 19 Mayıs 2027 is Kurban Bayramı (4. gün) and Gençlik ve Spor Bayramı: two rows, one date.
    expect(TR_HOLIDAYS_BY_YEAR[2027]).toHaveLength(17);
    expect(new Set(TR_HOLIDAYS_BY_YEAR[2027].map((h) => h.date)).size).toBe(16);
    expect(TR_HOLIDAYS_BY_YEAR[2028]).toHaveLength(17);
    expect(new Set(TR_HOLIDAYS_BY_YEAR[2028].map((h) => h.date)).size).toBe(17);
  });

  it('keeps every date inside its own year and the coverage range', () => {
    for (const year of HOLIDAY_YEARS) {
      for (const h of [...DE_HOLIDAYS_BY_YEAR[year], ...TR_HOLIDAYS_BY_YEAR[year]]) {
        expect(h.date).toMatch(new RegExp(`^${year}-\\d{2}-\\d{2}$`));
        expect(parseISODate(h.date).toISOString().slice(0, 10)).toBe(h.date);
      }
    }
    expect(getHolidayCoverage(HOLIDAY_YEARS)).toEqual({ start: '2026-01-01', end: '2028-12-31' });
    expect(getHolidayCoverage([2027, 2028])).toEqual({ start: '2027-01-01', end: '2028-12-31' });
  });

  it.each(HOLIDAY_YEARS)('derives the moveable German holidays of %i from Easter', (year) => {
    const easter = easterSunday(year);
    expect(dateOf(year, 'Kutsal Cuma')).toBe(shift(easter, -2));
    expect(dateOf(year, 'Paskalya Pazar', 'BB')).toBe(easter);
    expect(dateOf(year, 'Paskalya Pazartesi')).toBe(shift(easter, 1));
    expect(dateOf(year, 'Hz. İsa\'nın Göğe Yükselişi')).toBe(shift(easter, 39));
    expect(dateOf(year, 'Pentekost Pazar', 'BB')).toBe(shift(easter, 49));
    expect(dateOf(year, 'Pentekost Pazartesi')).toBe(shift(easter, 50));
    expect(dateOf(year, 'Fronleichnam (Kutsal Beden Bayramı)')).toBe(shift(easter, 60));
  });

  it('matches the published Easter dates and the Buß- und Bettag rule', () => {
    expect(easterSunday(2026)).toBe('2026-04-05');
    expect(easterSunday(2027)).toBe('2027-03-28');
    expect(easterSunday(2028)).toBe('2028-04-16');
    // Buß- und Bettag: the Wednesday before 23 November (Sachsen only).
    expect(getGermanHolidays('SN', 2026).find((h) => h.name.startsWith('Günah'))?.date).toBe('2026-11-18');
    expect(getGermanHolidays('SN', 2027).find((h) => h.name.startsWith('Günah'))?.date).toBe('2027-11-17');
    expect(getGermanHolidays('SN', 2028).find((h) => h.name.startsWith('Günah'))?.date).toBe('2028-11-22');
    expect(weekday('2027-11-17')).toBe(3);
    expect(weekday('2028-11-22')).toBe(3);
  });

  it('has the one-off Berlin holiday on 17 June 2028 only in Berlin', () => {
    const oneOff = getGermanHolidays('BE', 2028).find((h) => h.date === '2028-06-17');
    expect(oneOff?.name).toBe('1953 Halk Ayaklanmasının 75. Yılı (bir defaya mahsus)');
    expect(oneOff?.states).toEqual(['BE']);
    expect(getGermanHolidays('BB', 2028).some((h) => h.date === '2028-06-17')).toBe(false);
    expect(getGermanHolidays('BE', 2027).some((h) => h.date.endsWith('-06-17'))).toBe(false);
  });

  it('uses the Bayram dates published by Diyanet', () => {
    const tr = (year: HolidayYear) => TR_HOLIDAYS_BY_YEAR[year].map((h) => `${h.date} ${h.name} ${h.weight}`);
    expect(tr(2026)).toEqual(
      expect.arrayContaining([
        '2026-03-19 Ramazan Bayramı Arefesi 0.5',
        '2026-03-20 Ramazan Bayramı (1. Gün) 1',
        '2026-03-22 Ramazan Bayramı (3. Gün) 1',
        '2026-05-26 Kurban Bayramı Arefesi 0.5',
        '2026-05-27 Kurban Bayramı (1. Gün) 1',
        '2026-05-30 Kurban Bayramı (4. Gün) 1',
      ]),
    );
    expect(tr(2027)).toEqual(
      expect.arrayContaining([
        '2027-03-08 Ramazan Bayramı Arefesi 0.5',
        '2027-03-09 Ramazan Bayramı (1. Gün) 1',
        '2027-03-10 Ramazan Bayramı (2. Gün) 1',
        '2027-03-11 Ramazan Bayramı (3. Gün) 1',
        '2027-05-15 Kurban Bayramı Arefesi 0.5',
        '2027-05-16 Kurban Bayramı (1. Gün) 1',
        '2027-05-17 Kurban Bayramı (2. Gün) 1',
        '2027-05-18 Kurban Bayramı (3. Gün) 1',
        '2027-05-19 Kurban Bayramı (4. Gün) 1',
        '2027-05-19 Atatürk\'ü Anma, Gençlik ve Spor Bayramı 1',
        '2027-10-28 Cumhuriyet Bayramı Arefesi 0.5',
        '2027-10-29 Cumhuriyet Bayramı 1',
      ]),
    );
    // Weekdays as printed in the Diyanet 2027 table.
    expect(weekday('2027-03-08')).toBe(1);
    expect(weekday('2027-05-15')).toBe(6);
    expect(weekday('2027-10-29')).toBe(5);

    expect(tr(2028)).toEqual(
      expect.arrayContaining([
        '2028-02-25 Ramazan Bayramı Arefesi 0.5',
        '2028-02-26 Ramazan Bayramı (1. Gün) 1',
        '2028-02-27 Ramazan Bayramı (2. Gün) 1',
        '2028-02-28 Ramazan Bayramı (3. Gün) 1',
        '2028-05-04 Kurban Bayramı Arefesi 0.5',
        '2028-05-05 Kurban Bayramı (1. Gün) 1',
        '2028-05-06 Kurban Bayramı (2. Gün) 1',
        '2028-05-07 Kurban Bayramı (3. Gün) 1',
        '2028-05-08 Kurban Bayramı (4. Gün) 1',
        '2028-05-19 Atatürk\'ü Anma, Gençlik ve Spor Bayramı 1',
        '2028-10-28 Cumhuriyet Bayramı Arefesi 0.5',
        '2028-10-29 Cumhuriyet Bayramı 1',
      ]),
    );
    // Weekdays as printed in the Diyanet 2028 table.
    expect(weekday('2028-02-25')).toBe(5);
    expect(weekday('2028-05-04')).toBe(4);
    expect(weekday('2028-10-29')).toBe(0);
  });

  it('merges two holidays on one date so the day counts once', () => {
    const merged = TR_HOLIDAY_MAP_ALL.get('2027-05-19');
    expect(merged?.weight).toBe(1);
    expect(merged?.name).toBe('Kurban Bayramı (4. Gün) ve Atatürk\'ü Anma, Gençlik ve Spor Bayramı');
  });

  it('has tips for every year without emoji or em-dash', () => {
    for (const year of HOLIDAY_YEARS) {
      for (const tip of [...DE_TIPS_BY_YEAR[year], ...TR_TIPS_BY_YEAR[year]]) {
        const text = `${tip.title} ${tip.description} ${tip.efficiency}`;
        expect(text).not.toMatch(/\p{Extended_Pictographic}/u);
        expect(text).not.toContain('\u2014');
        for (const date of tip.dates) expect(date.startsWith(String(year))).toBe(true);
      }
    }
  });
});

describe('holiday year resolution', () => {
  const lateDec = new Date('2026-12-30T12:00:00Z');
  const newYear = new Date('2026-12-31T23:30:00Z'); // already 1 Jan 2027 in Berlin

  const later = new Date('2030-06-01T00:00:00Z');

  it('defaults to the current Berlin year within the covered years', () => {
    expect(getDefaultHolidayYear(lateDec)).toBe(2026);
    expect(getDefaultHolidayYear(newYear)).toBe(2027);
    expect(getDefaultHolidayYear(later)).toBe(2028);
  });

  it('offers only the current Berlin year and later years', () => {
    expect(getActiveHolidayYears(lateDec)).toEqual([2026, 2027, 2028]);
    expect(getActiveHolidayYears(newYear)).toEqual([2027, 2028]);
    // After the last data year the planner keeps that year instead of going empty.
    expect(getActiveHolidayYears(later)).toEqual([2028]);
    for (const now of [lateDec, newYear, later]) {
      expect(getActiveHolidayYears(now)).toContain(getDefaultHolidayYear(now));
    }
  });

  it('reads ?yil= and ignores unknown or past years', () => {
    expect(resolveHolidayYear('2027', lateDec)).toBe(2027);
    expect(resolveHolidayYear('2026', lateDec)).toBe(2026);
    expect(resolveHolidayYear('2028', newYear)).toBe(2028);
    // An old ?yil=2026 link opens the current year once 2026 is over.
    expect(resolveHolidayYear('2026', newYear)).toBe(2027);
    expect(resolveHolidayYear(['2027', '2026'], lateDec)).toBe(2027);
    expect(resolveHolidayYear('2031', newYear)).toBe(2027);
    expect(resolveHolidayYear('2027abc', lateDec)).toBe(2026);
    expect(resolveHolidayYear(undefined, newYear)).toBe(2027);
  });

  it('writes the active years as Turkish copy', () => {
    expect(formatHolidayYears([2028])).toBe('2028');
    expect(formatHolidayYears([2027, 2028])).toBe('2027 ve 2028');
    expect(formatHolidayYears([2026, 2027, 2028])).toBe('2026, 2027 ve 2028');
  });
});

describe('holiday range calculation across years', () => {
  const range = (from: string, to: string) => [parseISODate(from), parseISODate(to)] as const;

  it('counts a Turkish range across the turn of the year', () => {
    const result = calculateTRRange(...range('2026-12-28', '2027-01-03'));
    expect(result.totalDays).toBe(7);
    expect(result.holidayHits.map((h) => h.date)).toEqual(['2027-01-01']);
    expect(result.leaveDays).toBe(4);
  });

  it('matches the 2027 Turkish tips', () => {
    const ramazan = calculateTRRange(...range('2027-03-06', '2027-03-14'));
    expect(ramazan.totalDays).toBe(9);
    expect(ramazan.leaveDays).toBe(1.5);

    const kurban = calculateTRRange(...range('2027-05-15', '2027-05-23'));
    expect(kurban.totalDays).toBe(9);
    expect(kurban.officialHolidayDays).toBe(3);
    expect(kurban.leaveDays).toBe(2);
  });

  it('matches the 2027 German tips per Bundesland', () => {
    const ostern = calculateDERange(...range('2027-03-26', '2027-04-04'), 'BE');
    expect(ostern.totalDays).toBe(10);
    expect(ostern.leaveDays).toBe(4);

    const frauentag = calculateDERange(...range('2027-03-06', '2027-03-08'), 'BE');
    expect(frauentag.leaveDays).toBe(0);
    expect(calculateDERange(...range('2027-03-06', '2027-03-08'), 'BY').leaveDays).toBe(1);

    const pfingstenFronleichnam = calculateDERange(...range('2027-05-15', '2027-05-30'), 'BY');
    expect(pfingstenFronleichnam.totalDays).toBe(16);
    expect(pfingstenFronleichnam.leaveDays).toBe(8);

    const weihnachten = calculateDERange(...range('2027-12-25', '2027-12-31'), 'NW');
    expect(weihnachten.leaveDays).toBe(5);
  });

  it('counts German holidays of both years in one range', () => {
    const result = calculateDERange(...range('2026-12-24', '2027-01-06'), 'BY');
    expect(result.holidayHits.map((h) => h.date)).toEqual(['2026-12-25', '2026-12-26', '2027-01-01', '2027-01-06']);

    const next = calculateDERange(...range('2027-12-24', '2028-01-09'), 'BY');
    expect(next.holidayHits.map((h) => h.date)).toEqual(['2027-12-25', '2027-12-26', '2028-01-01', '2028-01-06']);
  });

  it('counts a Turkish range from 2027 into 2028', () => {
    const result = calculateTRRange(...range('2027-12-27', '2028-01-02'));
    expect(result.totalDays).toBe(7);
    expect(result.holidayHits.map((h) => h.date)).toEqual(['2028-01-01']);
    // 1 Ocak 2028 is a Saturday, so Monday to Friday stay leave days.
    expect(result.leaveDays).toBe(5);
  });

  it('matches the 2028 Turkish tips', () => {
    const ramazan = calculateTRRange(...range('2028-02-25', '2028-03-05'));
    expect(ramazan.totalDays).toBe(10);
    expect(ramazan.leaveDays).toBe(4.5);

    const mayis = calculateTRRange(...range('2028-04-29', '2028-05-08'));
    expect(mayis.totalDays).toBe(10);
    expect(mayis.leaveDays).toBe(2.5);

    expect(calculateTRRange(...range('2028-05-04', '2028-05-08')).leaveDays).toBe(0.5);
    expect(calculateTRRange(...range('2028-05-19', '2028-05-21')).leaveDays).toBe(0);

    const zafer = calculateTRRange(...range('2028-08-30', '2028-09-03'));
    expect(zafer.totalDays).toBe(5);
    expect(zafer.leaveDays).toBe(2);
  });

  it('matches the 2028 German tips per Bundesland', () => {
    const de = (from: string, to: string, state: 'BE' | 'BY' | 'NI') => calculateDERange(...range(from, to), state);
    expect(de('2028-01-06', '2028-01-09', 'BY').leaveDays).toBe(1);
    expect(de('2028-01-06', '2028-01-09', 'BE').leaveDays).toBe(2);
    expect(de('2028-03-08', '2028-03-12', 'BE').leaveDays).toBe(2);

    const ostern = de('2028-04-14', '2028-04-23', 'BE');
    expect(ostern.totalDays).toBe(10);
    expect(ostern.leaveDays).toBe(4);

    expect(de('2028-04-29', '2028-05-01', 'BE').leaveDays).toBe(0);
    expect(de('2028-05-25', '2028-05-28', 'BE').leaveDays).toBe(1);

    const pfingsten = de('2028-06-03', '2028-06-11', 'BE');
    expect(pfingsten.totalDays).toBe(9);
    expect(pfingsten.leaveDays).toBe(4);

    expect(de('2028-06-15', '2028-06-18', 'BY').leaveDays).toBe(1);
    expect(de('2028-09-30', '2028-10-03', 'BE').leaveDays).toBe(1);
    expect(de('2028-10-28', '2028-10-31', 'NI').leaveDays).toBe(1);

    const weihnachten = de('2028-12-23', '2028-12-31', 'BE');
    expect(weihnachten.totalDays).toBe(9);
    expect(weihnachten.leaveDays).toBe(3);
  });
});

describe('holiday planner pages', () => {
  it('renders the selected year in the Turkey planner', () => {
    const $ = load(renderToStaticMarkup(createElement(HolidayCalculator, { year: 2027, years: [2027, 2028] })));
    expect($('h1').text()).toBe('Türkiye 2027 Tatil Hesaplayıcı');
    expect($('h2').text()).toContain('2027 Resmî Tatiller');
    expect($('a[aria-current="page"]').attr('href')).toBe('/tatil/turkiye?yil=2027');
    expect($('a[href="/tatil/turkiye?yil=2028"]').length).toBe(1);
    // The past year is no longer offered.
    expect($('a[href="/tatil/turkiye?yil=2026"]').length).toBe(0);
    expect($('body').text()).toContain('Takvimde 2027 ve 2028 resmî tatilleri bulunur');
    const review = $('[data-pw="tool-data-review"]').text();
    expect(review).toContain('2027 tatil verileri');
    expect(review).toContain('Son kontrol: Aralık 2026');
    expect($('a[href="https://vakithesaplama.diyanet.gov.tr/icerik.php?icerik=159"]').length).toBe(1);
    expect($('#tatil-tr-baslangic').attr('min')).toBe('2027-01-01');
    expect($('#tatil-tr-baslangic').attr('max')).toBe('2028-12-31');
  });

  it('renders 2028 in the Turkey planner with the Diyanet 2028 sources', () => {
    const $ = load(renderToStaticMarkup(createElement(HolidayCalculator, { year: 2028, years: [2027, 2028] })));
    expect($('h1').text()).toBe('Türkiye 2028 Tatil Hesaplayıcı');
    expect($('a[aria-current="page"]').attr('href')).toBe('/tatil/turkiye?yil=2028');
    const review = $('[data-pw="tool-data-review"]').text();
    expect(review).toContain('2028 tatil verileri');
    expect(review).toContain('Son kontrol: Ocak 2027');
    expect($('a[href="https://vakithesaplama.diyanet.gov.tr/icerik.php?icerik=193"]').length).toBe(1);
    expect($('a[href="https://vakithesaplama.diyanet.gov.tr/icerik.php?icerik=185"]').length).toBe(1);
  });

  it('renders the selected year in the Germany planner with the Bundesländer of regional days', () => {
    const $ = load(renderToStaticMarkup(createElement(GermanHolidayCalculator, { year: 2026, years: [2026, 2027, 2028] })));
    expect($('h1').text()).toBe('Almanya 2026 Tatil Planlayıcı');
    expect($('a[aria-current="page"]').attr('href')).toBe('/tatil/almanya?yil=2026');
    expect($('body').text()).toContain('Fronleichnam (Kutsal Beden Bayramı)');
    expect($('body').text()).toContain('BW, BY, HE, NW, RP, SL');
    expect($('a[href="https://www.adac.de/news/reise-feiertage-brueckentage-2026/"]').length).toBe(1);
    expect($('#tatil-de-baslangic').attr('min')).toBe('2026-01-01');
  });

  it('renders 2028 in the Germany planner with the Berlin one-off holiday', () => {
    const $ = load(renderToStaticMarkup(createElement(GermanHolidayCalculator, { year: 2028, years: [2027, 2028] })));
    expect($('h1').text()).toBe('Almanya 2028 Tatil Planlayıcı');
    expect($('a[aria-current="page"]').attr('href')).toBe('/tatil/almanya?yil=2028');
    expect($('a[href="/tatil/almanya?yil=2026"]').length).toBe(0);
    expect($('body').text()).toContain('1953 Halk Ayaklanmasının 75. Yılı (bir defaya mahsus)');
    expect($('a[href="https://www.feiertage-deutschland.de/2028/"]').length).toBe(1);
    expect($('#tatil-de-baslangic').attr('max')).toBe('2028-12-31');
  });
});
