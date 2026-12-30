import type { Metadata } from 'next';
import { createMetadata } from '@/lib/seo/metadata';
import {
  GermanHolidayCalculator,
  germanHolidayIntro,
  germanHolidayTitle,
} from '@/components/holiday/german-holiday-calculator';
import { resolveHolidayYear } from '@/constants/holidays';

interface PageProps {
  searchParams: Promise<{ yil?: string | string[] }>;
}

// Default year = current year in Europe/Berlin; `?yil=2026` / `?yil=2027` select a year.
export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const year = resolveHolidayYear((await searchParams).yil);
  return createMetadata({
    title: germanHolidayTitle(year),
    description: germanHolidayIntro(year),
    path: '/tatil/almanya',
  });
}

export default async function AlmanyaTatilPage({ searchParams }: PageProps) {
  const year = resolveHolidayYear((await searchParams).yil);
  return <GermanHolidayCalculator year={year} />;
}
