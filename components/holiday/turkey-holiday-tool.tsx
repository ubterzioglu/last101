'use client';

import { useMemo } from 'react';
import { ToolPanel } from '@/components/tools/ToolPanel';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { getHolidayCoverage, type HolidayYear } from '@/constants/holidays';
import { calculateTRRange, formatHolidayLabelTR, type HolidayHit } from '@/lib/utils/holiday-calculator';
import { HolidayRangeForm } from './holiday-range-form';
import { HolidayResults, type HolidayResultsCopy } from './holiday-results';
import { HolidayYearNav } from './holiday-year-nav';
import { useHolidayRange } from './use-holiday-range';

const TR_COPY: HolidayResultsCopy = {
  totalLabel: 'Toplam Tatil',
  leaveLabel: 'İzinden Giden',
  officialLabel: 'Resmî Tatil',
  officialHint: 'Arefeler 0.5 sayılır',
  weeklyTitle: 'Hafta Hafta Plan',
  weekLeaveLabel: 'Net izin',
  weekHolidaysLabel: 'Resmî tatiller:',
  bridgeHint: (
    <>
      <strong>Köprü</strong> ihtimali: hafta içinde tatil + yanına 1 gün eklenince uzuyor.
    </>
  ),
};

function renderTurkeyHoliday(hit: HolidayHit) {
  return (
    <>
      {formatHolidayLabelTR(hit.date)}: {hit.name}
      {hit.weight === 0.5 && <span className="text-alm-orange-ink"> (yarım)</span>}
    </>
  );
}

interface TurkeyHolidayToolProps {
  /** Year shown in the year switch (list and tips follow it; the calculation covers every year). */
  year: HolidayYear;
  /** Active years from the server page; they set the year switch and the date limits. */
  years: readonly HolidayYear[];
}

/** Interactive part of /tatil/turkiye: range form and results. */
export function TurkeyHolidayTool({ year, years }: TurkeyHolidayToolProps) {
  const coverage = useMemo(() => getHolidayCoverage(years), [years]);
  const range = useHolidayRange(calculateTRRange, coverage);

  return (
    <>
      <ToolPanel id="tatil-araligi">
        <HolidayRangeForm
          idPrefix="tatil-tr"
          startDate={range.startDate}
          endDate={range.endDate}
          onStartChange={range.handleStartChange}
          onEndChange={range.handleEndChange}
          onCalculate={range.handleCalculate}
          onReset={range.handleReset}
          minDate={coverage.start}
          maxDate={coverage.end}
          aside={<HolidayYearNav basePath="/tatil/turkiye" year={year} years={years} />}
        />
      </ToolPanel>

      <Container className="space-y-6 pb-12 md:pb-16">
        {range.result && <HolidayResults result={range.result} copy={TR_COPY} renderHoliday={renderTurkeyHoliday} />}
        <Button href="/" variant="outline">
          Ana Sayfaya Dön
        </Button>
      </Container>
    </>
  );
}
