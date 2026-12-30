import { Accordion } from '@/components/site/Accordion';
import { ToolDataReview } from '@/components/tools/ToolDataReview';
import { Container } from '@/components/ui/Container';
import type { DataReview } from '@/lib/data-review';
import { cn } from '@/lib/utils/cn';
import { formatHolidayLabelTR } from '@/lib/utils/holiday-calculator';

interface HolidayTip {
  title: string;
  description: string;
  efficiency: string;
}

/** One row of the official holiday list. */
export interface HolidayReferenceItem {
  date: string;
  name: string;
  /** 0.5 = half day (arefe). */
  weight: number;
  /** Small muted text after the name, e.g. the Bundesländer of a regional holiday. */
  detail?: string;
}

interface HolidayReferenceProps {
  year: number;
  holidays?: readonly HolidayReferenceItem[];
  /** Sentence under the list heading (e.g. how regional holidays are marked). */
  holidaysNote?: string;
  tips: readonly HolidayTip[];
  /** Last check and sources of the year's data. */
  review: DataReview;
}

const TITLE = 'text-[clamp(1.5rem,2.6vw,2rem)] font-extrabold leading-tight tracking-[-0.03em] text-ink';

/** "<yıl> Resmî Tatiller" hairline list, "Tatil Tüyoları" accordion and source line below the calculator. */
export function HolidayReference({ year, holidays, holidaysNote, tips, review }: HolidayReferenceProps) {
  const sorted = holidays ? holidays.slice().sort((a, b) => a.date.localeCompare(b.date)) : [];

  return (
    <section className="border-t border-line py-12 md:py-16">
      <Container className={cn('grid gap-12', sorted.length > 0 && 'lg:grid-cols-2')}>
        {sorted.length > 0 && (
          <div>
            <h2 className={TITLE}>{year} Resmî Tatiller</h2>
            {holidaysNote && <p className="mt-3 text-sm leading-relaxed text-muted">{holidaysNote}</p>}
            <ul className="mt-5 divide-y divide-line border-y border-line">
              {sorted.map((holiday) => (
                <li key={`${holiday.date}-${holiday.name}`} className="flex items-baseline justify-between gap-4 py-3 text-sm">
                  <span className="shrink-0 tabular-nums text-muted">{formatHolidayLabelTR(holiday.date)}</span>
                  <span className="text-right text-ink">
                    {holiday.name}
                    {holiday.weight === 0.5 && <span className="ml-1 text-alm-orange-ink">(yarım)</span>}
                    {holiday.detail && <span className="block text-xs text-muted">{holiday.detail}</span>}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div>
          <h2 className={TITLE}>{year} Tatil Tüyoları</h2>
          <Accordion
            name="tatil-tuyolari"
            toneCycle
            className="mt-5"
            items={tips.map((tip, index) => ({
              id: `tatil-tuyosu-${index + 1}`,
              title: tip.title,
              content: (
                <>
                  <p>{tip.description}</p>
                  <p className="mt-2 text-sm font-semibold text-alm-green-ink">Verimlilik: {tip.efficiency}</p>
                </>
              ),
            }))}
          />
        </div>

        <ToolDataReview
          review={review}
          lead={`${year} tatil verileri`}
          className={cn('border-t border-line pt-6', sorted.length > 0 && 'lg:col-span-2')}
        />
      </Container>
    </section>
  );
}
