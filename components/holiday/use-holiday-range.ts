'use client';

import { useCallback, useState } from 'react';
import type { ChangeEvent } from 'react';
import { parseISODate, type CalculationResult } from '@/lib/utils/holiday-calculator';

type RangeCalculator = (start: Date, end: Date) => CalculationResult;

interface Coverage {
  start: string;
  end: string;
}

/**
 * Date-range state shared by the Turkey and Germany calculators. With `coverage`
 * a range outside the years with holiday data is refused instead of silently
 * counting those days as work days.
 */
export function useHolidayRange(calculate: RangeCalculator, coverage?: Coverage) {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [result, setResult] = useState<CalculationResult | null>(null);

  const handleCalculate = useCallback(() => {
    if (!startDate || !endDate) return;

    const start = parseISODate(startDate);
    const end = parseISODate(endDate);

    if (start > end) {
      alert('Başlangıç tarihi bitiş tarihinden sonra olamaz!');
      return;
    }

    if (coverage && (startDate < coverage.start || endDate > coverage.end)) {
      alert(`Tatil verileri ${coverage.start.slice(0, 4)}–${coverage.end.slice(0, 4)} yıllarını kapsar; lütfen bu aralıkta tarih seç.`);
      return;
    }

    setResult(calculate(start, end));
  }, [startDate, endDate, calculate, coverage]);

  const handleReset = useCallback(() => {
    setStartDate('');
    setEndDate('');
    setResult(null);
  }, []);

  const handleStartChange = (e: ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setStartDate(value);
    if (value && endDate && value > endDate) {
      setEndDate('');
    }
  };

  const handleEndChange = (e: ChangeEvent<HTMLInputElement>) => {
    setEndDate(e.target.value);
  };

  return { startDate, endDate, result, handleCalculate, handleReset, handleStartChange, handleEndChange };
}
