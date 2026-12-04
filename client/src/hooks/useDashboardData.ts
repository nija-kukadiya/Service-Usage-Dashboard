import { useMemo } from 'react';
import { assignServiceColors } from '@/lib/colors';
import { type DateRange, filterByDateRange, rangeToPeriod } from '@/lib/dateRange';
import {
  ALL_SERVICES,
  computeKpis,
  dailyTotals,
  filterByService,
  findWorseningServices,
  summariseByService,
} from '@/lib/metrics';
import type { UsageResponse } from '@shared/types';

/**
 * Everything the dashboard renders, derived from the API response, the selected service and the date range.
 *
 * - Colours and region count use the full dataset, so they never change when filtering.
 * - "Worsening" always compares the latest 7 days of data with the 7 before, regardless of the date range,
 *   because it answers "what needs attention right now".
 * - Everything else (KPIs, chart, tables, sparklines) follows both filters.
 */
export function useDashboardData(data: UsageResponse | null, selectedService: string, range: DateRange | null) {
  const colors = useMemo(() => assignServiceColors(data?.records ?? []), [data]);
  const servicesByVolume = useMemo(() => [...colors.keys()], [colors]);
  const regionCount = useMemo(() => new Set(data?.records.map((r) => r.region).filter(Boolean)).size, [data]);
  const worsening = useMemo(() => (data?.period ? findWorseningServices(data.records, data.period) : []), [data]);

  const period = useMemo(() => (range ? rangeToPeriod(range) : null), [range]);
  const recordsInRange = useMemo(() => (data && range ? filterByDateRange(data.records, range) : []), [data, range]);

  const sparklines = useMemo(() => {
    const map = new Map<string, (number | null)[]>();
    if (!data || !period) return map;
    for (const service of data.services) {
      map.set(service, dailyTotals(filterByService(recordsInRange, service), period, 1).map((p) => p.requests));
    }
    return map;
  }, [data, period, recordsInRange]);

  const isAll = selectedService === ALL_SERVICES;
  const view = useMemo(() => {
    if (!data || !period) return null;
    const records = filterByService(recordsInRange, selectedService);
    return {
      period,
      records,
      kpis: computeKpis(records),
      totals: dailyTotals(records, period, isAll ? data.services.length : 1),
      summaries: summariseByService(records),
    };
  }, [data, period, recordsInRange, selectedService, isAll]);

  return { colors, servicesByVolume, regionCount, worsening, sparklines, isAll, view };
}
