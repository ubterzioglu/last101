import { ToolHero } from '@/components/tools/ToolHero';
import { ToolInfoBand } from '@/components/tools/ToolInfoBand';
import {
  DE_HOLIDAYS_BY_YEAR,
  DE_HOLIDAY_REVIEW,
  DE_TIPS_BY_YEAR,
  formatHolidayYears,
  getActiveHolidayYears,
  type HolidayYear,
} from '@/constants/holidays';
import { GERMAN_STATES } from '@/constants/holidays/de-2026';
import { GermanHolidayTool } from './german-holiday-tool';
import { HolidayReference, type HolidayReferenceItem } from './holiday-reference';

/** "Nasıl çalışır?" steps; the last one names the years the calculator accepts. */
function howItWorks(years: readonly HolidayYear[]): string[] {
  return [
    'Eyalete göre farklı tatil günleri otomatik hesaplanır.',
    'Hafta sonları (Cumartesi, Pazar) otomatik düşülür.',
    `Takvimde ${formatHolidayYears(years)} resmî tatilleri bulunur; aralık yılbaşını aşabilir.`,
  ];
}

const WHY_TEXT =
  "Almanya'da çalışıyorsan izin planlamak biraz hesap işi gerektirir; üstelik her eyaletin kendine özgü resmi tatil listesi var. Bavyera'da tatil olan bir günün Berlin'de iş günü sayılması gibi durumlar sürpriz yaratabilir. Bu araç, seçtiğin eyaleti ve tarih aralığını baz alarak kaç resmi tatilin haftaiçine denk geldiğini, gerçekte kaç günlük izin harcaman gerektiğini ve hafta sonu/iş günü dağılımını otomatik hesaplar. Yıllık izni optimize etmek ve uzun tatil köprüleri bulmak için pratik bir yardımcı.";

const HOLIDAYS_NOTE =
  'Altında eyalet kısaltması olan günler yalnızca o eyaletlerde, diğerleri tüm Almanya’da resmî tatildir.';

/** Page title for a year; shared with the page metadata. */
export function germanHolidayTitle(year: HolidayYear): string {
  return `Almanya ${year} Tatil Planlayıcı`;
}

/** Hero intro and meta description for a year. */
export function germanHolidayIntro(year: HolidayYear): string {
  return `Almanya ${year}: Bundesland ve tarih aralığı seç – sistem toplam tatil, gerekli izin günleri, hafta sonları ve resmi tatilleri hesaplasın.`;
}

function referenceItems(year: HolidayYear): HolidayReferenceItem[] {
  return DE_HOLIDAYS_BY_YEAR[year].map((holiday) => ({
    date: holiday.date,
    name: holiday.name,
    weight: 1,
    detail: holiday.states === 'ALL' ? undefined : holiday.states.join(', '),
  }));
}

interface GermanHolidayCalculatorProps {
  year: HolidayYear;
  /** Active years (current Berlin year onward); the page passes them so server and client agree. */
  years?: readonly HolidayYear[];
}

/** Germany holiday planner page body: hero, calculator, holiday list, tips, info band. */
export function GermanHolidayCalculator({ year, years = getActiveHolidayYears() }: GermanHolidayCalculatorProps) {
  const tips = DE_TIPS_BY_YEAR[year];

  return (
    <>
      <ToolHero
        title={germanHolidayTitle(year)}
        intro={germanHolidayIntro(year)}
        stats={[
          { value: String(GERMAN_STATES.length), label: 'eyalet' },
          { value: String(tips.length), label: 'tatil tüyosu' },
          { value: 'Ücretsiz', label: 'kayıt gerekmez' },
        ]}
        howItWorksTitle="Nasıl Çalışır?"
        howItWorks={howItWorks(years)}
      />
      <GermanHolidayTool year={year} years={years} />
      <HolidayReference
        year={year}
        holidays={referenceItems(year)}
        holidaysNote={HOLIDAYS_NOTE}
        tips={tips}
        review={DE_HOLIDAY_REVIEW[year]}
      />
      <ToolInfoBand why={WHY_TEXT} />
    </>
  );
}
