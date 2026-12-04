import type { ReactNode } from 'react';
import { DateRangeFilter } from '@/components/dashboard/DateRangeFilter';
import { ServiceFilter } from '@/components/dashboard/ServiceFilter';
import { CalendarIcon, LayersIcon } from '@/components/ui/Icons';
import type { DateRange, DateRangePreset } from '@/lib/dateRange';
import { formatLongDate } from '@/lib/format';
import { Skeleton } from '@/components/ui/Skeleton';
import type { ReportingPeriod } from '@shared/types';

interface DashboardHeaderProps {
  /** Show placeholders for the data-driven parts (chips, range badge, filters) while the API loads. */
  loading: boolean;
  /** Full period covered by the data. */
  period: ReportingPeriod | null;
  services: string[];
  regionCount: number;
  selectedService: string;
  onServiceChange: (service: string) => void;
  datePreset: DateRangePreset;
  dateRange: DateRange | null;
  onDatePresetChange: (preset: DateRangePreset) => void;
  onCustomDateChange: (range: DateRange) => void;
}

function Chip({ icon, children }: { icon?: ReactNode; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/5 px-3 py-1 text-xs font-medium text-slate-300 ring-1 ring-inset ring-white/10">
      {icon}
      {children}
    </span>
  );
}

function rangeTitle(preset: DateRangePreset, range: DateRange, period: ReportingPeriod): string {
  if (preset === '7d') return 'Last 7 days';
  if (preset === '14d') return 'Last 14 days';
  if (preset === 'all') return `Last ${period.days} days`;
  return range.start === range.end ? '1 day' : 'Custom range';
}

export function DashboardHeader(props: DashboardHeaderProps) {
  const { loading, period, services, regionCount, selectedService, onServiceChange } = props;
  const { datePreset, dateRange, onDatePresetChange, onCustomDateChange } = props;

  return (
    <header className="relative isolate overflow-hidden bg-slate-950">
      {/* Decorative background: gradient, soft glows and a faint grid that fades out. */}
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950" />
      <div aria-hidden className="absolute -left-24 -top-24 -z-10 h-80 w-80 rounded-full bg-blue-600/25 blur-3xl" />
      <div aria-hidden className="absolute -right-16 top-10 -z-10 h-72 w-72 rounded-full bg-indigo-500/20 blur-3xl" />
      <div
        aria-hidden
        className="absolute inset-0 -z-10 opacity-[0.07] [background-image:linear-gradient(to_right,white_1px,transparent_1px),linear-gradient(to_bottom,white_1px,transparent_1px)] [background-size:40px_40px] [mask-image:linear-gradient(to_bottom,black,transparent)]"
      />

      <div className="mx-auto max-w-7xl px-4 pb-20 pt-6 sm:px-6 sm:pt-7 lg:px-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-4">
            <img
              src="/logo-mark.png"
              alt="Service Usage Dashboard logo"
              width={64}
              height={56}
              className="h-14 w-16 shrink-0 rounded-2xl object-cover shadow-lg shadow-blue-950/50 ring-1 ring-white/15"
            />
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-300/90">Operations dashboard</p>
              <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white sm:text-3xl">Service Usage Overview</h1>
              <p className="mt-1.5 max-w-xl text-sm text-slate-400">
                Daily monitoring of request volume, reliability and cost across your services.
              </p>
              {period && services.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <Chip icon={<LayersIcon className="h-3.5 w-3.5" />}>{services.length} services</Chip>
                  <Chip>
                    {regionCount} region{regionCount === 1 ? '' : 's'}
                  </Chip>
                  <Chip>Data through {formatLongDate(period.end)}</Chip>
                </div>
              )}
              {loading && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <Skeleton tone="dark" className="h-6 w-24 rounded-full" />
                  <Skeleton tone="dark" className="h-6 w-20 rounded-full" />
                  <Skeleton tone="dark" className="h-6 w-44 rounded-full" />
                </div>
              )}
            </div>
          </div>

          {period && dateRange && (
            <div className="flex flex-col items-start gap-1.5 lg:items-end">
              <span className="inline-flex items-center gap-2 rounded-full bg-emerald-400/10 px-3.5 py-1.5 text-sm font-semibold text-emerald-300 ring-1 ring-inset ring-emerald-400/30">
                <CalendarIcon className="h-4 w-4" />
                {rangeTitle(datePreset, dateRange, period)}
              </span>
              <span className="text-xs text-slate-400">
                {formatLongDate(dateRange.start)} – {formatLongDate(dateRange.end)}
              </span>
            </div>
          )}
          {loading && (
            <div className="flex flex-col items-start gap-2 lg:items-end">
              <Skeleton tone="dark" className="h-8 w-36 rounded-full" />
              <Skeleton tone="dark" className="h-3 w-44 rounded" />
            </div>
          )}
        </div>

        {services.length > 0 && period && dateRange && (
          <div className="mt-5 border-t border-white/10 pt-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-6">
              <ServiceFilter services={services} value={selectedService} onChange={onServiceChange} />
              <DateRangeFilter
                period={period}
                preset={datePreset}
                range={dateRange}
                onPresetChange={onDatePresetChange}
                onCustomChange={onCustomDateChange}
              />
            </div>
          </div>
        )}
        {loading && (
          <div className="mt-5 flex flex-col gap-3 border-t border-white/10 pt-5 sm:flex-row sm:gap-x-6">
            <Skeleton tone="dark" className="h-[38px] w-72 rounded-lg" />
            <Skeleton tone="dark" className="h-[38px] w-64 rounded-lg" />
          </div>
        )}
      </div>
    </header>
  );
}
