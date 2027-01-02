import Link from 'next/link';
import {
  FIELD_LABEL_CLASS,
  OPTION_BUTTON_CLASS,
  OPTION_IDLE_CLASS,
  OPTION_SELECTED_CLASS,
} from '@/components/calc/field-styles';
import type { HolidayYear } from '@/constants/holidays';
import { cn } from '@/lib/utils/cn';

interface HolidayYearNavProps {
  /** Planner path without query, e.g. `/tatil/almanya`. */
  basePath: string;
  year: HolidayYear;
  /** Active years (current Berlin year onward), computed on the server. */
  years: readonly HolidayYear[];
  className?: string;
}

/**
 * Year switch for the holiday planners. Plain links (`?yil=2027`) so every year
 * has its own shareable URL and the page title follows the selected year.
 */
export function HolidayYearNav({ basePath, year, years, className }: HolidayYearNavProps) {
  return (
    <nav aria-labelledby="tatil-yili-label" className={cn('min-w-0', className)} data-pw="holiday-year-nav">
      <span id="tatil-yili-label" className={FIELD_LABEL_CLASS}>
        Takvim yılı
      </span>
      <ul className="flex flex-wrap gap-2">
        {years.map((option) => {
          const selected = option === year;
          return (
            <li key={option}>
              <Link
                href={`${basePath}?yil=${option}`}
                scroll={false}
                aria-current={selected ? 'page' : undefined}
                className={cn(
                  OPTION_BUTTON_CLASS,
                  'inline-flex min-w-[88px] items-center justify-center tabular-nums',
                  selected ? OPTION_SELECTED_CLASS : OPTION_IDLE_CLASS,
                )}
              >
                {option}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
