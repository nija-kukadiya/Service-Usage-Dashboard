import { DataTable, tableCell } from '@/components/ui/DataTable';
import { formatLongDate, formatMs, formatNumber, formatPercent, formatUsd } from '@/lib/format';
import { errorRate, type ServiceSummary } from '@/lib/metrics';
import type { UsageRecord } from '@shared/types';

const COLUMNS = [
  { label: 'Date' },
  { label: 'Requests', numeric: true },
  { label: 'Errors', numeric: true },
  { label: 'Error rate', numeric: true },
  { label: 'p95 latency', numeric: true },
  { label: 'Cost', numeric: true },
];

interface DailyServiceTableProps {
  dates: string[];
  records: UsageRecord[];
  summary: ServiceSummary;
}

/** One row per day for a single service, newest first. Days without a record are shown explicitly. */
export function DailyServiceTable({ dates, records, summary }: DailyServiceTableProps) {
  const byDate = new Map(records.map((r) => [r.date, r]));
  return (
    <DataTable
      columns={COLUMNS}
      maxHeightClassName="max-h-[30rem]"
      label={`Daily usage for ${summary.service}`}
      footer={
        <tr>
          <td className={tableCell.strong}>
            Total · {summary.daysReported}/{dates.length} days
          </td>
          <td className={tableCell.numericStrong}>{formatNumber(summary.requests)}</td>
          <td className={tableCell.numericStrong}>{formatNumber(summary.errors)}</td>
          <td className={tableCell.numericStrong}>{formatPercent(summary.errorRate)}</td>
          <td className={tableCell.numericStrong} title="Median of daily p95 values">
            {formatMs(summary.medianP95)} <span className="font-normal text-slate-500">median</span>
          </td>
          <td className={tableCell.numericStrong}>
            {formatUsd(summary.cost)}
            {summary.costMissing > 0 && <span className="text-amber-600">*</span>}
          </td>
        </tr>
      }
    >
      {[...dates].reverse().map((date) => {
        const record = byDate.get(date);
        if (!record) {
          return (
            <tr key={date} className="bg-amber-50/70">
              <td className={tableCell.text}>{formatLongDate(date)}</td>
              <td colSpan={5} className={`${tableCell.base} text-right font-medium text-amber-800`}>
                ⚠ No record for this day
              </td>
            </tr>
          );
        }
        return (
          <tr key={date} className="hover:bg-slate-50">
            <td className={tableCell.text}>{formatLongDate(date)}</td>
            <td className={tableCell.numeric}>{formatNumber(record.requests)}</td>
            <td className={tableCell.numeric}>{formatNumber(record.errors)}</td>
            <td className={tableCell.numeric}>{formatPercent(errorRate([record]))}</td>
            <td className={tableCell.numeric}>{formatMs(record.p95_ms)}</td>
            <td className={tableCell.numeric}>{formatUsd(record.cost_usd)}</td>
          </tr>
        );
      })}
    </DataTable>
  );
}
