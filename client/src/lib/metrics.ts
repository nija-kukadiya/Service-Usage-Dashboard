import { addDays, listDates } from '@shared/dates';
import type { ReportingPeriod, UsageRecord } from '@shared/types';

export const ALL_SERVICES = 'all';

export function filterByService(records: UsageRecord[], service: string): UsageRecord[] {
  return service === ALL_SERVICES ? records : records.filter((r) => r.service === service);
}

/** errors / requests over records where both values are known. Null when there is nothing to divide. */
export function errorRate(records: UsageRecord[]): number | null {
  let requests = 0;
  let errors = 0;
  for (const r of records) {
    if (r.requests !== null && r.errors !== null) {
      requests += r.requests;
      errors += r.errors;
    }
  }
  return requests > 0 ? errors / requests : null;
}

function sumKnown(values: (number | null)[]): { total: number; missing: number } {
  let total = 0;
  let missing = 0;
  for (const v of values) {
    if (v === null) missing++;
    else total += v;
  }
  return { total, missing };
}

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/** Median of daily p95 values; days with a missing p95 are skipped. */
function medianP95(records: UsageRecord[]): number | null {
  return median(records.flatMap((r) => (r.p95_ms === null ? [] : [r.p95_ms])));
}

function groupBy(records: UsageRecord[], key: 'date' | 'service'): Map<string, UsageRecord[]> {
  const groups = new Map<string, UsageRecord[]>();
  for (const r of records) {
    const group = groups.get(r[key]);
    if (group) group.push(r);
    else groups.set(r[key], [r]);
  }
  return groups;
}

export interface Kpis {
  totalRequests: number;
  requestsMissing: number;
  /** Total requests divided by the number of days that have request data. */
  dailyAverage: number | null;
  daysWithData: number;
  errorRate: number | null;
  totalCost: number;
  costMissing: number;
}

export function computeKpis(records: UsageRecord[]): Kpis {
  const requests = sumKnown(records.map((r) => r.requests));
  const cost = sumKnown(records.map((r) => r.cost_usd));
  const daysWithData = new Set(records.filter((r) => r.requests !== null).map((r) => r.date)).size;
  return {
    totalRequests: requests.total,
    requestsMissing: requests.missing,
    dailyAverage: daysWithData > 0 ? requests.total / daysWithData : null,
    daysWithData,
    errorRate: errorRate(records),
    totalCost: cost.total,
    costMissing: cost.missing,
  };
}

export interface DailyPoint {
  date: string;
  /** Null when no requests value exists for the day (shown as a gap, not zero). */
  requests: number | null;
  errorRate: number | null;
  servicesReported: number;
  servicesExpected: number;
}

/** One point per day of the period, so missing days show as gaps rather than disappearing. */
export function dailyTotals(records: UsageRecord[], period: ReportingPeriod, servicesExpected: number): DailyPoint[] {
  const byDate = groupBy(records, 'date');
  return listDates(period.start, period.end).map((date) => {
    const dayRecords = byDate.get(date) ?? [];
    const known = dayRecords.filter((r) => r.requests !== null);
    return {
      date,
      requests: known.length > 0 ? known.reduce((sum, r) => sum + (r.requests ?? 0), 0) : null,
      errorRate: errorRate(dayRecords),
      servicesReported: known.length,
      servicesExpected,
    };
  });
}

export type DailyMetric = 'requests' | 'errorRate';

/** A row per day with one column per service, e.g. { date, 'auth-api': 179502, ... }. Missing values are null. */
export type DailyByServiceRow = { date: string } & Record<string, number | null | string>;

export function dailyByService(
  records: UsageRecord[],
  period: ReportingPeriod,
  services: string[],
  metric: DailyMetric,
): DailyByServiceRow[] {
  const byKey = new Map(records.map((r) => [`${r.date}|${r.service}`, r]));
  return listDates(period.start, period.end).map((date) => {
    const row: DailyByServiceRow = { date };
    for (const service of services) {
      const r = byKey.get(`${date}|${service}`);
      row[service] = !r ? null : metric === 'requests' ? r.requests : errorRate([r]);
    }
    return row;
  });
}

export interface ServiceSummary {
  service: string;
  region: string;
  daysReported: number;
  requests: number;
  errors: number;
  errorRate: number | null;
  medianP95: number | null;
  cost: number;
  costMissing: number;
}

export function summariseByService(records: UsageRecord[]): ServiceSummary[] {
  return [...groupBy(records, 'service').entries()]
    .map(([service, rows]) => {
      const cost = sumKnown(rows.map((r) => r.cost_usd));
      return {
        service,
        region: rows.find((r) => r.region)?.region ?? '',
        daysReported: rows.length,
        requests: sumKnown(rows.map((r) => r.requests)).total,
        errors: sumKnown(rows.map((r) => r.errors)).total,
        errorRate: errorRate(rows),
        medianP95: medianP95(rows),
        cost: cost.total,
        costMissing: cost.missing,
      };
    })
    .sort((a, b) => b.requests - a.requests);
}

export interface WorseningInsight {
  service: string;
  windowDays: number;
  previousErrorRate: number;
  recentErrorRate: number;
  /** recentErrorRate / previousErrorRate */
  ratio: number;
  previousMedianP95: number | null;
  recentMedianP95: number | null;
}

/**
 * Compares each service's error rate in the last `windowDays` of the period with the window before it.
 * Returns every service whose rate grew by at least `minRatio`, worst first.
 */
export function findWorseningServices(
  records: UsageRecord[],
  period: ReportingPeriod,
  windowDays = 7,
  minRatio = 1.5,
): WorseningInsight[] {
  if (period.days < windowDays * 2) return [];
  const recentStart = addDays(period.end, -(windowDays - 1));
  const previousStart = addDays(recentStart, -windowDays);

  const worsening: WorseningInsight[] = [];
  for (const [service, rows] of groupBy(records, 'service')) {
    const recent = rows.filter((r) => r.date >= recentStart && r.date <= period.end);
    const previous = rows.filter((r) => r.date >= previousStart && r.date < recentStart);
    const recentRate = errorRate(recent);
    const previousRate = errorRate(previous);
    if (recentRate === null || previousRate === null || previousRate === 0) continue;

    const ratio = recentRate / previousRate;
    if (ratio >= minRatio) {
      worsening.push({
        service,
        windowDays,
        previousErrorRate: previousRate,
        recentErrorRate: recentRate,
        ratio,
        previousMedianP95: medianP95(previous),
        recentMedianP95: medianP95(recent),
      });
    }
  }
  return worsening.sort((a, b) => b.ratio - a.ratio);
}

/** Case-insensitive match on service name or region; an empty query matches everything. */
export function searchServices<T extends { service: string; region: string }>(rows: T[], query: string): T[] {
  const q = query.trim().toLowerCase();
  if (!q) return rows;
  return rows.filter((r) => r.service.toLowerCase().includes(q) || r.region.toLowerCase().includes(q));
}
