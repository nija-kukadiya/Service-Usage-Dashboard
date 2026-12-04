import { describe, expect, it } from 'vitest';
import type { UsageRecord } from '@shared/types';
import { assignServiceColors } from './colors';
import {
  ALL_SERVICES,
  computeKpis,
  dailyByService,
  dailyTotals,
  filterByService,
  findWorseningServices,
  searchServices,
  summariseByService,
} from './metrics';

const rec = (date: string, service: string, requests: number | null, errors: number | null, extra: Partial<UsageRecord> = {}): UsageRecord => ({
  date,
  service,
  region: 'r1',
  requests,
  errors,
  p95_ms: 100,
  cost_usd: 10,
  ...extra,
});

const records = [
  rec('2026-10-01', 'auth', 1000, 10),
  rec('2026-10-01', 'search', 3000, 90, { cost_usd: null, p95_ms: null }),
  rec('2026-10-02', 'auth', 2000, 20),
  rec('2026-10-02', 'search', null, 5),
];
const period = { start: '2026-10-01', end: '2026-10-03', days: 3 };

describe('filterByService', () => {
  it('returns one service, or everything for All Services', () => {
    expect(filterByService(records, 'auth').map((r) => r.service)).toEqual(['auth', 'auth']);
    expect(filterByService(records, ALL_SERVICES)).toBe(records);
    expect(filterByService(records, 'unknown')).toEqual([]);
  });
});

describe('computeKpis', () => {
  it('sums known values, skips nulls and computes error rate only where both counts exist', () => {
    expect(computeKpis(records)).toEqual({
      totalRequests: 6000,
      requestsMissing: 1,
      dailyAverage: 3000, // 6000 requests over the 2 days that have request data
      daysWithData: 2,
      errorRate: 120 / 6000, // the search row with unknown requests is excluded from the rate
      totalCost: 30,
      costMissing: 1,
    });
  });

  it('returns zero totals and a null rate for no records', () => {
    expect(computeKpis([])).toEqual({
      totalRequests: 0,
      requestsMissing: 0,
      dailyAverage: null,
      daysWithData: 0,
      errorRate: null,
      totalCost: 0,
      costMissing: 0,
    });
  });
});

describe('dailyTotals', () => {
  it('emits every day of the period and flags incomplete days instead of hiding them', () => {
    expect(dailyTotals(records, period, 2)).toEqual([
      { date: '2026-10-01', requests: 4000, errorRate: 100 / 4000, servicesReported: 2, servicesExpected: 2 },
      { date: '2026-10-02', requests: 2000, errorRate: 20 / 2000, servicesReported: 1, servicesExpected: 2 },
      { date: '2026-10-03', requests: null, errorRate: null, servicesReported: 0, servicesExpected: 2 },
    ]);
  });
});

describe('dailyByService', () => {
  it('gives one column per service and null (not zero) where a record is missing', () => {
    expect(dailyByService(records, period, ['auth', 'search'], 'requests')).toEqual([
      { date: '2026-10-01', auth: 1000, search: 3000 },
      { date: '2026-10-02', auth: 2000, search: null },
      { date: '2026-10-03', auth: null, search: null },
    ]);
    expect(dailyByService(records, period, ['auth'], 'errorRate')[0]).toEqual({ date: '2026-10-01', auth: 0.01 });
  });
});

describe('assignServiceColors', () => {
  it('assigns palette slots by total volume (ties alphabetical) and is stable for a service', () => {
    const data = [rec('2026-10-01', 'small', 10, 0), rec('2026-10-01', 'big', 500, 0), rec('2026-10-01', 'mid', 100, 0)];
    const colors = assignServiceColors(data);
    expect([...colors.keys()]).toEqual(['big', 'mid', 'small']);
    expect(colors.get('big')).toBe('#257de0');
    // Colours are computed once from the full dataset, so a filtered view reuses the same mapping.
    expect(assignServiceColors(data).get('small')).toBe(colors.get('small'));
    expect([...assignServiceColors(records).keys()]).toEqual(['auth', 'search']); // 3000 each: alphabetical
  });
});

describe('summariseByService', () => {
  it('summarises each service with a median p95 that ignores missing values', () => {
    const summaries = summariseByService([...records, rec('2026-10-03', 'auth', 500, 0, { p95_ms: 300 })]);
    const auth = summaries.find((s) => s.service === 'auth');
    const search = summaries.find((s) => s.service === 'search');
    expect(summaries[0].service).toBe('auth'); // sorted by requests, highest first
    expect(auth).toMatchObject({ daysReported: 3, requests: 3500, errors: 30, medianP95: 100, cost: 30 });
    // one p95 is null, so the median is taken over the remaining single value
    expect(search).toMatchObject({ requests: 3000, errorRate: 0.03, medianP95: 100, cost: 10, costMissing: 1 });
  });
});

describe('findWorseningServices', () => {
  const twoWeeks = { start: '2026-10-01', end: '2026-10-14', days: 14 };
  const series = (service: string, before: number, after: number) =>
    Array.from({ length: 14 }, (_, i) => rec(`2026-10-${String(i + 1).padStart(2, '0')}`, service, 1000, i < 7 ? before : after));

  it('lists every service whose error rate rose at least 1.5x in the last 7 days, worst first', () => {
    const result = findWorseningServices(
      [...series('stable', 10, 11), ...series('search', 10, 40), ...series('auth', 10, 20)],
      twoWeeks,
    );
    expect(result.map((r) => r.service)).toEqual(['search', 'auth']);
    expect(result[0]).toMatchObject({ previousErrorRate: 0.01, recentErrorRate: 0.04, ratio: 4 });
  });

  it('returns an empty list when nothing worsened enough or the period is too short', () => {
    expect(findWorseningServices(series('stable', 10, 12), twoWeeks)).toEqual([]);
    expect(findWorseningServices(series('search', 10, 40), { ...twoWeeks, days: 10 })).toEqual([]);
  });
});

describe('searchServices', () => {
  const rows = [
    { service: 'auth-api', region: 'ap-south-1' },
    { service: 'search', region: 'ap-southeast-1' },
    { service: 'reports', region: 'eu-west-1' },
  ];
  it('matches service or region, case-insensitively; blank query returns all', () => {
    expect(searchServices(rows, '  ').length).toBe(3);
    expect(searchServices(rows, 'API').map((r) => r.service)).toEqual(['auth-api']);
    expect(searchServices(rows, 'eu-').map((r) => r.service)).toEqual(['reports']);
    expect(searchServices(rows, 'zzz')).toEqual([]);
  });
});
