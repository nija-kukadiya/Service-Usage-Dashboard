import { describe, expect, it } from 'vitest';
import type { UsageRecord } from '@shared/types';
import { clampRange, filterByDateRange, lastDays, rangeToPeriod } from './dateRange';

const period = { start: '2026-10-01', end: '2026-10-30', days: 30 };

describe('date range helpers', () => {
  it('counts presets back from the last day in the data, not before the period start', () => {
    expect(lastDays(period, 7)).toEqual({ start: '2026-10-24', end: '2026-10-30' });
    expect(lastDays(period, 90)).toEqual({ start: '2026-10-01', end: '2026-10-30' });
  });

  it('clamps custom ranges into the period and fixes reversed or empty dates', () => {
    expect(clampRange({ start: '2026-09-01', end: '2026-12-01' }, period)).toEqual({ start: '2026-10-01', end: '2026-10-30' });
    expect(clampRange({ start: '2026-10-20', end: '2026-10-10' }, period)).toEqual({ start: '2026-10-10', end: '2026-10-20' });
    expect(clampRange({ start: '', end: '' }, period)).toEqual({ start: '2026-10-01', end: '2026-10-30' });
  });

  it('filters records inclusively and reports the range length', () => {
    const rec = (date: string) => ({ date, service: 's', region: 'r', requests: 1, errors: 0, p95_ms: 1, cost_usd: 1 }) as UsageRecord;
    const records = ['2026-10-09', '2026-10-10', '2026-10-15', '2026-10-16'].map(rec);
    const range = { start: '2026-10-10', end: '2026-10-15' };
    expect(filterByDateRange(records, range).map((r) => r.date)).toEqual(['2026-10-10', '2026-10-15']);
    expect(rangeToPeriod(range)).toEqual({ ...range, days: 6 });
  });
});
