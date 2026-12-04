import { addDays, daysBetweenInclusive } from '../shared/dates';
import type { DataIssue, RawUsageRecord, ReportingPeriod, UsageRecord, UsageResponse } from '../shared/types';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** True for a YYYY-MM-DD string that is a real calendar date (rejects e.g. 2026-02-30). */
export function isValidIsoDate(value: unknown): value is string {
  if (typeof value !== 'string' || !DATE_PATTERN.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function normaliseServiceName(name: string): string {
  return name.trim().toLowerCase();
}

type MetricField = 'requests' | 'errors' | 'p95_ms' | 'cost_usd';
const COUNT_FIELDS: MetricField[] = ['requests', 'errors'];

/**
 * Returns the value if it is a valid non-negative number (an integer for counts), otherwise null,
 * and records why. Invalid values are never corrected or estimated.
 */
function readMetric(
  raw: RawUsageRecord,
  field: MetricField,
  context: { sourceIndex: number; date: string; service: string },
  issues: DataIssue[],
): number | null {
  const value = raw[field];
  if (value === null || value === undefined) {
    issues.push({ type: 'missing_value', field, ...context, message: `${field} is missing; left empty and excluded from ${field} calculations.` });
    return null;
  }
  const isCount = COUNT_FIELDS.includes(field);
  const valid = typeof value === 'number' && Number.isFinite(value) && value >= 0 && (!isCount || Number.isInteger(value));
  if (!valid) {
    issues.push({
      type: 'invalid_value',
      field,
      ...context,
      message: `${field} has invalid value ${JSON.stringify(value)} (expected a non-negative ${isCount ? 'integer' : 'number'}); treated as missing and excluded from ${field} calculations.`,
    });
    return null;
  }
  return value;
}

function sameMetrics(a: UsageRecord, b: UsageRecord): boolean {
  return (
    a.region === b.region &&
    a.requests === b.requests &&
    a.errors === b.errors &&
    a.p95_ms === b.p95_ms &&
    a.cost_usd === b.cost_usd
  );
}

function describeMetrics(r: UsageRecord): string {
  return `requests ${r.requests}, errors ${r.errors}, p95 ${r.p95_ms} ms, cost $${r.cost_usd}`;
}

/**
 * Validates and normalises the raw dataset. Every record that is changed, dropped or flagged
 * produces a DataIssue so nothing is discarded silently.
 */
export function cleanUsageData(input: unknown): UsageResponse {
  if (!Array.isArray(input)) {
    throw new Error('Usage data must be a JSON array of records.');
  }

  const issues: DataIssue[] = [];
  const keptByKey = new Map<string, { record: UsageRecord; sourceIndex: number }>();

  input.forEach((item: unknown, sourceIndex) => {
    if (typeof item !== 'object' || item === null || Array.isArray(item)) {
      issues.push({ type: 'invalid_record', sourceIndex, message: 'Record is not an object; excluded.' });
      return;
    }
    const raw = item as RawUsageRecord;

    if (typeof raw.service !== 'string' || raw.service.trim() === '') {
      issues.push({ type: 'invalid_record', sourceIndex, message: 'Record has no service name; excluded because it cannot be attributed.' });
      return;
    }
    const service = normaliseServiceName(raw.service);

    if (!isValidIsoDate(raw.date)) {
      issues.push({
        type: 'invalid_date',
        sourceIndex,
        service,
        message: `Invalid date ${JSON.stringify(raw.date)} (expected YYYY-MM-DD); excluded because it cannot be placed in the reporting period.`,
      });
      return;
    }
    const date = raw.date;
    const context = { sourceIndex, date, service };

    if (service !== raw.service) {
      issues.push({
        type: 'service_name_normalised',
        ...context,
        message: `Service name "${raw.service}" normalised to "${service}".`,
      });
    }

    let region: string = '';
    if (typeof raw.region === 'string' && raw.region.trim() !== '') {
      region = raw.region.trim();
    } else {
      issues.push({ type: 'missing_value', field: 'region', ...context, message: 'region is missing; left empty.' });
    }

    const record: UsageRecord = {
      date,
      service,
      region,
      requests: readMetric(raw, 'requests', context, issues),
      errors: readMetric(raw, 'errors', context, issues),
      p95_ms: readMetric(raw, 'p95_ms', context, issues),
      cost_usd: readMetric(raw, 'cost_usd', context, issues),
    };

    if (record.requests !== null && record.errors !== null && record.errors > record.requests) {
      issues.push({
        type: 'invalid_value',
        field: 'errors',
        ...context,
        message: `errors (${record.errors}) exceeds requests (${record.requests}); errors treated as missing.`,
      });
      record.errors = null;
    }

    const key = `${date}|${service}`;
    const existing = keptByKey.get(key);
    if (!existing) {
      keptByKey.set(key, { record, sourceIndex });
    } else if (sameMetrics(existing.record, record)) {
      issues.push({
        type: 'duplicate_record',
        ...context,
        message: `Exact duplicate of record #${existing.sourceIndex}; counted once.`,
      });
    } else {
      issues.push({
        type: 'conflicting_record',
        ...context,
        message:
          `Second record for ${service} on ${date} with different values (${describeMetrics(record)}) ` +
          `vs the first (${describeMetrics(existing.record)}). The first record is kept; this one is excluded from totals ` +
          `because it cannot be determined which is correct.`,
      });
    }
  });

  const records = [...keptByKey.values()]
    .map((entry) => entry.record)
    .sort((a, b) => a.date.localeCompare(b.date) || a.service.localeCompare(b.service));
  const services = [...new Set(records.map((r) => r.service))].sort();

  let period: ReportingPeriod | null = null;
  if (records.length > 0) {
    const start = records[0].date;
    const end = records[records.length - 1].date;
    period = { start, end, days: daysBetweenInclusive(start, end) };

    // Report (but do not fill) any service/day combination with no record.
    for (let offset = 0; offset < period.days; offset++) {
      const date = addDays(start, offset);
      for (const service of services) {
        if (!keptByKey.has(`${date}|${service}`)) {
          issues.push({
            type: 'missing_record',
            date,
            service,
            message: `No record for ${service} on ${date}; this day is left empty for ${service}, not estimated.`,
          });
        }
      }
    }
  }

  return {
    records,
    services,
    period,
    dataQuality: { sourceRecordCount: input.length, cleanRecordCount: records.length, issues },
  };
}
