import type { Metadata } from 'next';
import { createMetadata } from '@/lib/seo/metadata';
import {
  HolidayCalculator,
  turkeyHolidayDescription,
  turkeyHolidayTitle,
} from '@/components/holiday/holiday-calculator';
import { getActiveHolidayYears, resolveHolidayYear } from '@/constants/holidays';

interface PageProps {
  searchParams: Promise<{ yil?: string | string[] }>;
}

// Default year = current year in Europe/Berlin; `?yil=<yıl>` selects another active year
// (the current year or a later one with data). Rendered per request, so the years roll on 1 January.
export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const year = resolveHolidayYear((await searchParams).yil);
  return createMetadata({
    title: turkeyHolidayTitle(year),
    description: turkeyHolidayDescription(year),
    path: '/tatil/turkiye',
  });
}

export default async function TurkiyeTatilPage({ searchParams }: PageProps) {
  const now = new Date();
  const year = resolveHolidayYear((await searchParams).yil, now);
  return <HolidayCalculator year={year} years={getActiveHolidayYears(now)} />;
}
