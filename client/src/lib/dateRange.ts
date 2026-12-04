import { addDays, daysBetweenInclusive } from '@shared/dates';
import type { ReportingPeriod, UsageRecord } from '@shared/types';

/** Presets count back from the last day in the data (not from today), because the dataset is historical. */
export type DateRangePreset = '7d' | '14d' | 'all' | 'custom';

export interface DateRange {
  start: string;
  end: string;
}

export const PRESET_DAYS: Record<Exclude<DateRangePreset, 'all' | 'custom'>, number> = { '7d': 7, '14d': 14 };

/** The last `days` days of the period, never starting before the period does. */
export function lastDays(period: ReportingPeriod, days: number): DateRange {
  const start = addDays(period.end, -(days - 1));
  return { start: start < period.start ? period.start : start, end: period.end };
}

/** Keeps a (possibly user-typed) range inside the period and in the right order. */
export function clampRange(range: DateRange, period: ReportingPeriod): DateRange {
  const clamp = (d: string) => (d < period.start ? period.start : d > period.end ? period.end : d);
  const start = clamp(range.start || period.start);
  const end = clamp(range.end || period.end);
  return start <= end ? { start, end } : { start: end, end: start };
}

export function rangeToPeriod(range: DateRange): ReportingPeriod {
  return { ...range, days: daysBetweenInclusive(range.start, range.end) };
}

export function filterByDateRange(records: UsageRecord[], range: DateRange): UsageRecord[] {
  return records.filter((r) => r.date >= range.start && r.date <= range.end);
}
