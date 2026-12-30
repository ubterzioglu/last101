import type { Metadata } from 'next';
import { createMetadata } from '@/lib/seo/metadata';
import {
  HolidayCalculator,
  turkeyHolidayDescription,
  turkeyHolidayTitle,
} from '@/components/holiday/holiday-calculator';
import { resolveHolidayYear } from '@/constants/holidays';

interface PageProps {
  searchParams: Promise<{ yil?: string | string[] }>;
}

// Default year = current year in Europe/Berlin; `?yil=2026` / `?yil=2027` select a year.
export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const year = resolveHolidayYear((await searchParams).yil);
  return createMetadata({
    title: turkeyHolidayTitle(year),
    description: turkeyHolidayDescription(year),
    path: '/tatil/turkiye',
  });
}

export default async function TurkiyeTatilPage({ searchParams }: PageProps) {
  const year = resolveHolidayYear((await searchParams).yil);
  return <HolidayCalculator year={year} />;
}
