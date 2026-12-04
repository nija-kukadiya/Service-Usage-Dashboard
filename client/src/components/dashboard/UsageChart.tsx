import { type ReactElement, useId } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatCompact, formatShortDate } from '@/lib/format';
import type { DailyByServiceRow, DailyMetric, DailyPoint } from '@/lib/metrics';
import { formatMetricValue, incompleteNote, TooltipFrame } from './ChartTooltip';

const AXIS_TEXT = { fill: '#64748b', fontSize: 12 };
const GRID = '#eef2f6';
const WARNING = '#d97706';

const formatAxisPercent = (v: number) => `${(v * 100).toFixed(1)}%`;

const commonAxes = (metric: DailyMetric) => [
  <CartesianGrid key="grid" vertical={false} stroke={GRID} />,
  <XAxis
    key="x"
    dataKey="date"
    tickFormatter={formatShortDate}
    tick={AXIS_TEXT}
    tickLine={false}
    axisLine={{ stroke: '#cbd5e1' }}
    minTickGap={28}
    tickMargin={8}
  />,
  <YAxis
    key="y"
    tickFormatter={metric === 'requests' ? formatCompact : formatAxisPercent}
    tick={AXIS_TEXT}
    tickLine={false}
    axisLine={false}
    width={52}
  />,
];

/** Dashed amber marker on days where at least one expected record is missing. */
const incompleteMarkers = (days: DailyPoint[]) =>
  days.map((p) => (
    <ReferenceLine
      key={p.date}
      x={p.date}
      stroke={WARNING}
      strokeDasharray="4 4"
      strokeOpacity={0.7}
      label={{ value: 'Incomplete', position: 'insideTopRight', fill: WARNING, fontSize: 11 }}
    />
  ));

interface UsageChartProps {
  metric: DailyMetric;
  totals: DailyPoint[];
  /** When given, one series per service is drawn (All Services view). */
  byService?: { rows: DailyByServiceRow[]; services: string[]; colors: Map<string, string> };
  /** Colour for the single-series view. */
  color: string;
}

export function UsageChart({ metric, totals, byService, color }: UsageChartProps) {
  const gradientId = useId();
  const incompleteDays = totals.filter((p) => p.servicesReported < p.servicesExpected);
  const incompleteDates = new Set(incompleteDays.map((p) => p.date));
  const totalsByDate = new Map(totals.map((p) => [p.date, p]));
  const margin = { top: 16, right: 12, bottom: 0, left: 0 };

  let chart: ReactElement;
  if (byService) {
    const { rows, services, colors } = byService;
    const tooltip = (
      <Tooltip
        cursor={metric === 'requests' ? { fill: 'rgba(148, 163, 184, 0.12)' } : { stroke: '#94a3b8', strokeDasharray: '3 3' }}
        content={({ active, label }) => {
          if (!active || typeof label !== 'string') return null;
          const row = rows.find((r) => r.date === label);
          const day = totalsByDate.get(label);
          if (!row) return null;
          const items = services
            .map((s) => ({ service: s, value: row[s] as number | null }))
            .sort((a, b) => (b.value ?? -1) - (a.value ?? -1));
          return (
            <TooltipFrame date={label} note={incompleteNote(day)}>
              <ul className="space-y-0.5">
                {items.map(({ service, value }) => (
                  <li key={service} className="flex items-center justify-between gap-4">
                    <span className="flex items-center gap-2 text-slate-600">
                      <span className="h-0.5 w-3 rounded" style={{ background: colors.get(service) }} />
                      {service}
                    </span>
                    <span className="font-medium tabular-nums text-slate-900">
                      {value === null ? 'No record' : formatMetricValue(metric, value)}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-1.5 flex justify-between border-t border-slate-100 pt-1.5 font-semibold text-slate-900">
                <span>{metric === 'requests' ? 'Total' : 'Overall'}</span>
                <span className="tabular-nums">
                  {formatMetricValue(metric, metric === 'requests' ? (day?.requests ?? null) : (day?.errorRate ?? null))}
                </span>
              </p>
            </TooltipFrame>
          );
        }}
      />
    );

    chart =
      metric === 'requests' ? (
        <BarChart data={rows} margin={margin} barCategoryGap="18%">
          {commonAxes(metric)}
          {tooltip}
          {/* Stacked bars: a missing record is simply an absent segment, never drawn as zero or interpolated.
              Largest service at the bottom of the stack. */}
          {services.map((s, i) => (
            <Bar
              key={s}
              dataKey={s}
              stackId="requests"
              fill={colors.get(s)}
              stroke="#fff"
              strokeWidth={1}
              radius={i === services.length - 1 ? [3, 3, 0, 0] : 0}
              isAnimationActive={false}
            >
              {/* Days with missing records are faded so they read as incomplete, not as a real drop. */}
              {rows.map((row) => (
                <Cell key={row.date} fillOpacity={incompleteDates.has(row.date) ? 0.35 : 1} />
              ))}
            </Bar>
          ))}
          {incompleteMarkers(incompleteDays)}
        </BarChart>
      ) : (
        <LineChart data={rows} margin={margin}>
          {commonAxes(metric)}
          {tooltip}
          {services.map((s) => (
            <Line
              key={s}
              type="linear"
              dataKey={s}
              stroke={colors.get(s)}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, stroke: '#fff', strokeWidth: 2 }}
              connectNulls={false}
              isAnimationActive={false}
            />
          ))}
          {incompleteMarkers(incompleteDays)}
        </LineChart>
      );
  } else {
    chart = (
      <AreaChart data={totals} margin={margin}>
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.25} />
            <stop offset="100%" stopColor={color} stopOpacity={0.02} />
          </linearGradient>
        </defs>
        {commonAxes(metric)}
        <Tooltip
          cursor={{ stroke: '#94a3b8', strokeDasharray: '3 3' }}
          content={({ active, label }) => {
            const day = typeof label === 'string' ? totalsByDate.get(label) : undefined;
            if (!active || !day) return null;
            const value = metric === 'requests' ? day.requests : day.errorRate;
            return (
              <TooltipFrame date={day.date} note={incompleteNote(day)}>
                <p className="text-lg font-semibold tabular-nums text-slate-900">
                  {value === null ? 'No data' : formatMetricValue(metric, value)}
                </p>
                <p className="text-xs text-slate-500">{metric === 'requests' ? 'requests' : 'error rate'}</p>
              </TooltipFrame>
            );
          }}
        />
        <Area
          type="linear"
          dataKey={metric}
          stroke={color}
          strokeWidth={2}
          fill={`url(#${gradientId})`}
          connectNulls={false}
          dot={false}
          activeDot={{ r: 4, stroke: '#fff', strokeWidth: 2 }}
          isAnimationActive={false}
        />
        {incompleteMarkers(incompleteDays)}
      </AreaChart>
    );
  }

  return (
    <div>
      <div className="h-80 w-full">
        <ResponsiveContainer width="100%" height="100%">
          {chart}
        </ResponsiveContainer>
      </div>

      {byService && (
        <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2" aria-label="Legend">
          {byService.services.map((s) => (
            <li key={s} className="flex items-center gap-1.5 text-xs text-slate-600">
              {metric === 'requests' ? (
                <span className="h-2.5 w-2.5 rounded-sm" style={{ background: byService.colors.get(s) }} />
              ) : (
                <span className="h-0.5 w-3.5 rounded" style={{ background: byService.colors.get(s) }} />
              )}
              {s}
            </li>
          ))}
        </ul>
      )}

      {incompleteDays.length > 0 && (
        <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 ring-1 ring-inset ring-amber-200">
          ⚠ {incompleteDays.map((p) => formatShortDate(p.date)).join(', ')}:{' '}
          {byService
            ? 'not every service has a record, so the bar is faded and its total is understated.'
            : 'no record for this day, shown as a gap.'}{' '}
          Missing records are reported, never estimated.
        </p>
      )}
    </div>
  );
}
