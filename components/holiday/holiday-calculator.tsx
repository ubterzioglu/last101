import { ToolHero } from '@/components/tools/ToolHero';
import { ToolInfoBand } from '@/components/tools/ToolInfoBand';
import {
  formatHolidayYears,
  getActiveHolidayYears,
  TR_HOLIDAYS_BY_YEAR,
  TR_HOLIDAY_REVIEW,
  TR_TIPS_BY_YEAR,
  type HolidayYear,
} from '@/constants/holidays';
import { HolidayReference } from './holiday-reference';
import { TurkeyHolidayTool } from './turkey-holiday-tool';

interface HolidayCalculatorProps {
  year: HolidayYear;
  /** Active years (current Berlin year onward); the page passes them so server and client agree. */
  years?: readonly HolidayYear[];
}

/** "Nasıl çalışır?" steps; the last one names the years the calculator accepts. */
function howItWorks(years: readonly HolidayYear[]): string[] {
  return [
    'Hafta sonları ve resmî tatiller otomatik düşülür.',
    'Arefeler yarım gün sayılır.',
    `Takvimde ${formatHolidayYears(years)} resmî tatilleri bulunur; aralık yılbaşını aşabilir.`,
  ];
}

const WHY_TEXT =
  "Türkiye'nin resmi tatil takvimine göre yıllık izin planlamanı optimize etmek artık çok daha kolay. Hangi tatil günlerinin pazartesi ya da cumaya denk geldiğini, kaç gün izin ekleyerek kaç günlük kesintisiz tatil yapabileceğini tek bakışta görürsün. Bu araç, seçtiğin tarih aralığındaki tüm resmi tatilleri listeler, hafta sonu ve iş günü dağılımını hesaplar ve gerçekte kaç gün izin kullanman gerektiğini net biçimde ortaya koyar. Hem yakınlarınla tatil planlarken hem de şirkete izin bildirimi hazırlarken işe yarar.";

/** Page title for a year; shared with the page metadata. */
export function turkeyHolidayTitle(year: HolidayYear): string {
  return `Türkiye ${year} Tatil Hesaplayıcı`;
}

/** Meta description for a year. */
export function turkeyHolidayDescription(year: HolidayYear): string {
  return `Türkiye ${year} tatillerine göre seçtiğin tarih aralığında toplam tatil gününü, izinden giden günleri, hafta sonunu ve iş gününe denk gelen resmî tatilleri hesapla.`;
}

/** Turkey holiday planner page body: hero, calculator, holiday list and tips, info band. */
export function HolidayCalculator({ year, years = getActiveHolidayYears() }: HolidayCalculatorProps) {
  const holidays = TR_HOLIDAYS_BY_YEAR[year];
  const tips = TR_TIPS_BY_YEAR[year];

  return (
    <>
      <ToolHero
        title={turkeyHolidayTitle(year)}
        intro="Tarih aralığını seç, sistem toplam tatili ve izinden giden günleri hesaplasın."
        stats={[
          { value: String(holidays.length), label: 'resmî tatil' },
          { value: String(tips.length), label: 'tatil tüyosu' },
          { value: 'Ücretsiz', label: 'kayıt gerekmez' },
        ]}
        howItWorksTitle="Nasıl Çalışır?"
        howItWorks={howItWorks(years)}
      />
      <TurkeyHolidayTool year={year} years={years} />
      <HolidayReference year={year} holidays={holidays} tips={tips} review={TR_HOLIDAY_REVIEW[year]} />
      <ToolInfoBand why={WHY_TEXT} />
    </>
  );
}
