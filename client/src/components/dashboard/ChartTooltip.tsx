import type { ReactNode } from 'react';
import { formatLongDate, formatNumber, formatPercent } from '@/lib/format';
import type { DailyMetric, DailyPoint } from '@/lib/metrics';

export const formatMetricValue = (metric: DailyMetric, value: number | null) =>
  metric === 'requests' ? formatNumber(value) : formatPercent(value);

/** Card shell for chart tooltips: date heading, content, and an optional data-gap warning. */
export function TooltipFrame({ date, children, note }: { date: string; children: ReactNode; note?: string }) {
  return (
    <div className="min-w-44 rounded-lg border border-slate-200 bg-white/95 px-3 py-2.5 text-sm shadow-lg backdrop-blur">
      <p className="mb-1.5 text-xs font-medium text-slate-500">{formatLongDate(date)}</p>
      {children}
      {note && <p className="mt-1.5 border-t border-slate-100 pt-1.5 text-xs font-medium text-amber-700">⚠ {note}</p>}
    </div>
  );
}

/** Warning text for a day where some expected records are missing. */
export const incompleteNote = (p: DailyPoint | undefined) =>
  p && p.servicesReported < p.servicesExpected
    ? p.servicesExpected === 1
      ? 'No record for this day'
      : `Incomplete: ${p.servicesReported} of ${p.servicesExpected} services reported`
    : undefined;
