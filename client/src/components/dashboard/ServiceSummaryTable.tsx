import { Badge } from '@/components/ui/Badge';
import { DataTable, tableCell } from '@/components/ui/DataTable';
import { Sparkline } from '@/components/ui/Sparkline';
import { formatMs, formatNumber, formatPercent, formatUsd } from '@/lib/format';
import type { Kpis, ServiceSummary } from '@/lib/metrics';

const STATUS_HELP = 'Worsening = error rate in the last 7 days is at least 1.5× the 7 days before.';

const COLUMNS = [
  { label: 'Service' },
  { label: 'Status' },
  { label: 'Requests', numeric: true },
  { label: 'Share' },
  { label: 'Daily requests' },
  { label: 'Error rate', numeric: true },
  { label: 'Median p95', numeric: true },
  { label: 'Cost', numeric: true },
];

interface ServiceSummaryTableProps {
  rows: ServiceSummary[];
  totals: Kpis;
  periodDays: number;
  colors: Map<string, string>;
  sparklines: Map<string, (number | null)[]>;
  worseningServices: Set<string>;
  /** Totals row; hide it when rows are filtered by search so totals never disagree with the visible rows. */
  showTotals: boolean;
  onSelect: (service: string) => void;
}

/** One row per service (All Services view). Clicking or pressing Enter on a row filters to that service. */
export function ServiceSummaryTable({
  rows,
  totals,
  periodDays,
  colors,
  sparklines,
  worseningServices,
  showTotals,
  onSelect,
}: ServiceSummaryTableProps) {
  return (
    <DataTable
      columns={COLUMNS}
      footer={
        showTotals && (
          <tr>
            <td className={tableCell.strong} colSpan={2}>
              Total · {rows.length} services
            </td>
            <td className={tableCell.numericStrong}>{formatNumber(totals.totalRequests)}</td>
            <td className={tableCell.base} colSpan={2} />
            <td className={tableCell.numericStrong}>{formatPercent(totals.errorRate)}</td>
            <td className={tableCell.base} />
            <td className={tableCell.numericStrong}>
              {formatUsd(totals.totalCost)}
              {totals.costMissing > 0 && <span className="text-amber-600">*</span>}
            </td>
          </tr>
        )
      }
    >
      {rows.map((row) => {
        const share = totals.totalRequests > 0 ? row.requests / totals.totalRequests : 0;
        const color = colors.get(row.service) ?? '#94a3b8';
        const worsening = worseningServices.has(row.service);
        return (
          <tr
            key={row.service}
            onClick={() => onSelect(row.service)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelect(row.service);
              }
            }}
            tabIndex={0}
            title={`Show ${row.service}`}
            className="cursor-pointer transition-colors hover:bg-blue-50/40 focus:bg-blue-50/60 focus:outline-none"
          >
            <td className={tableCell.base}>
              <div className="flex items-center gap-2.5">
                <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: color }} />
                <div>
                  <p className="font-medium text-slate-900">{row.service}</p>
                  <p className="text-xs text-slate-500">
                    {row.region || 'region unknown'}
                    {row.daysReported < periodDays && (
                      <span className="ml-1.5 font-medium text-amber-700">
                        · {row.daysReported}/{periodDays} days
                      </span>
                    )}
                  </p>
                </div>
              </div>
            </td>
            <td className={tableCell.base}>
              <Badge tone={worsening ? 'red' : 'emerald'} dot title={STATUS_HELP}>
                {worsening ? 'Worsening' : 'Stable'}
              </Badge>
            </td>
            <td className={tableCell.numeric}>{formatNumber(row.requests)}</td>
            <td className={tableCell.base}>
              <div className="flex items-center gap-2">
                <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full" style={{ width: `${share * 100}%`, background: color }} />
                </div>
                <span className="w-10 text-right text-xs tabular-nums text-slate-500">{(share * 100).toFixed(1)}%</span>
              </div>
            </td>
            <td className={tableCell.base}>
              <Sparkline values={sparklines.get(row.service) ?? []} color={color} label={`Daily requests for ${row.service}`} />
            </td>
            <td className={`${tableCell.numeric} ${worsening ? 'font-semibold text-red-700' : ''}`}>
              {formatPercent(row.errorRate)}
            </td>
            <td className={tableCell.numeric}>{formatMs(row.medianP95)}</td>
            <td
              className={tableCell.numeric}
              title={row.costMissing ? `${row.costMissing} invalid/missing cost value(s) excluded` : undefined}
            >
              {formatUsd(row.cost)}
              {row.costMissing > 0 && <span className="text-amber-600">*</span>}
            </td>
          </tr>
        );
      })}
    </DataTable>
  );
}
