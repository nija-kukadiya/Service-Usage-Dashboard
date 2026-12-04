import { AlertIcon, LayersIcon, RefreshIcon } from '@/components/ui/Icons';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatePanel } from '@/components/ui/StatePanel';

/** Fixed, varied bar heights for the chart placeholder (percent of chart height). */
const BAR_HEIGHTS = [72, 70, 40, 38, 74, 68, 66, 64, 76, 39, 41, 70, 72, 71, 69, 73, 42, 40, 44, 75, 78, 77, 70, 41, 40, 71, 74, 75, 78, 73];

/** Mirrors the real layout (KPI row, chart card, table card) so nothing jumps when data arrives. */
export function LoadingState() {
  return (
    <div className="space-y-6" role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">Loading usage data…</span>

      {/* KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className={`h-[150px] rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm ${i === 2 ? 'sm:col-span-2 lg:col-span-1' : ''}`}
          >
            <div className="flex items-center gap-3">
              <Skeleton className="h-9 w-9 rounded-lg" />
              <Skeleton className="h-4 w-28 rounded" />
            </div>
            <Skeleton className="mt-5 h-8 w-40 rounded-md" />
            <Skeleton className="mt-2.5 h-3 w-48 rounded" />
          </div>
        ))}
      </div>

      {/* Usage trends card */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm">
        <div className="flex items-start justify-between">
          <div>
            <Skeleton className="h-4 w-32 rounded" />
            <Skeleton className="mt-2 h-3 w-52 rounded" />
          </div>
          <Skeleton className="h-8 w-40 rounded-lg" />
        </div>
        <div className="mt-6 flex h-72 items-end gap-1.5 sm:gap-2">
          {BAR_HEIGHTS.map((height, i) => (
            <div key={i} className="flex-1" style={{ height: `${height}%` }}>
              <Skeleton className="h-full w-full rounded-t" />
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-3 w-20 rounded" />
          ))}
        </div>
      </div>

      {/* Service breakdown card */}
      <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-sm">
        <div className="flex items-start justify-between p-5">
          <div>
            <Skeleton className="h-4 w-36 rounded" />
            <Skeleton className="mt-2 h-3 w-64 rounded" />
          </div>
          <Skeleton className="hidden h-9 w-64 rounded-lg sm:block" />
        </div>
        <div className="divide-y divide-slate-100 border-t border-slate-200">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="flex items-center gap-6 px-5 py-4">
              <Skeleton className="h-3 w-3 rounded-sm" />
              <Skeleton className="h-3.5 w-32 rounded" />
              <Skeleton className="hidden h-5 w-16 rounded-full sm:block" />
              <Skeleton className="ml-auto h-3.5 w-20 rounded" />
              <Skeleton className="hidden h-6 w-24 rounded md:block" />
              <Skeleton className="h-3.5 w-14 rounded" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <StatePanel icon={<AlertIcon />} title="Couldn't load usage data">
      <p>{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-5 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-slate-700"
      >
        <RefreshIcon className="h-4 w-4" />
        Try again
      </button>
    </StatePanel>
  );
}

export function EmptyState({ datasetEmpty }: { datasetEmpty: boolean }) {
  return (
    <StatePanel icon={<LayersIcon />} title="No usage data to show">
      {datasetEmpty
        ? 'The data source contains no valid usage records.'
        : 'There are no records for the selected service and date range.'}
    </StatePanel>
  );
}
