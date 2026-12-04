import { describe, expect, it } from 'vitest';
import { cleanUsageData, isValidIsoDate } from './cleanUsage';

const base = { region: 'ap-south-1', requests: 100, errors: 1, p95_ms: 50, cost_usd: 2 };

describe('cleanUsageData', () => {
  it('counts an exact duplicate once and reports it', () => {
    const row = { date: '2026-10-01', service: 'auth-api', ...base };
    const result = cleanUsageData([row, { ...row }]);
    expect(result.records).toHaveLength(1);
    expect(result.dataQuality.issues.map((i) => i.type)).toEqual(['duplicate_record']);
  });

  it('normalises service-name casing and keeps the first of two conflicting records', () => {
    const result = cleanUsageData([
      { date: '2026-10-01', service: 'payments-api', ...base },
      { date: '2026-10-01', service: ' Payments-API ', ...base, requests: 999 },
    ]);
    expect(result.services).toEqual(['payments-api']);
    expect(result.records).toEqual([{ date: '2026-10-01', service: 'payments-api', ...base }]);
    expect(result.dataQuality.issues.map((i) => i.type)).toEqual(['service_name_normalised', 'conflicting_record']);
  });

  it('keeps records with missing or invalid metrics but nulls those values instead of guessing', () => {
    const result = cleanUsageData([
      { date: '2026-10-01', service: 'search', ...base, p95_ms: null, cost_usd: -130.28 },
      { date: '2026-10-01', service: 'ledger', ...base, requests: 10, errors: 20 },
    ]);
    const search = result.records.find((r) => r.service === 'search')!;
    const ledger = result.records.find((r) => r.service === 'ledger')!;
    expect(search).toMatchObject({ requests: 100, p95_ms: null, cost_usd: null });
    expect(ledger).toMatchObject({ requests: 10, errors: null });
    expect(result.dataQuality.issues.map((i) => `${i.type}:${i.field}`)).toEqual([
      'missing_value:p95_ms',
      'invalid_value:cost_usd',
      'invalid_value:errors',
    ]);
  });

  it('excludes records with invalid dates or no service, and reports them', () => {
    const result = cleanUsageData([
      { date: '2026-02-30', service: 'search', ...base },
      { date: 'yesterday', service: 'search', ...base },
      { date: '2026-10-01', ...base },
      'not a record',
      { date: '2026-10-01', service: 'search', ...base },
    ]);
    expect(result.records).toHaveLength(1);
    expect(result.dataQuality.issues.map((i) => i.type)).toEqual([
      'invalid_date',
      'invalid_date',
      'invalid_record',
      'invalid_record',
    ]);
  });

  it('reports service/day gaps without filling them, and derives the period from the data', () => {
    const result = cleanUsageData([
      { date: '2026-10-01', service: 'a', ...base },
      { date: '2026-10-01', service: 'b', ...base },
      { date: '2026-10-03', service: 'a', ...base },
      { date: '2026-10-03', service: 'b', ...base },
      { date: '2026-10-02', service: 'a', ...base },
    ]);
    expect(result.period).toEqual({ start: '2026-10-01', end: '2026-10-03', days: 3 });
    expect(result.records).toHaveLength(5);
    expect(result.dataQuality.issues).toEqual([
      expect.objectContaining({ type: 'missing_record', date: '2026-10-02', service: 'b' }),
    ]);
  });

  it('handles an empty dataset and rejects non-array input', () => {
    expect(cleanUsageData([])).toMatchObject({ records: [], services: [], period: null });
    expect(() => cleanUsageData({ records: [] })).toThrow(/JSON array/);
  });
});

describe('isValidIsoDate', () => {
  it('accepts real dates only', () => {
    expect(isValidIsoDate('2026-10-31')).toBe(true);
    expect(isValidIsoDate('2026-11-31')).toBe(false);
    expect(isValidIsoDate('10/01/2026')).toBe(false);
    expect(isValidIsoDate(20261001)).toBe(false);
  });
});
