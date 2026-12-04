import { Select } from '@/components/ui/Select';
import type { DateRange, DateRangePreset } from '@/lib/dateRange';
import type { ReportingPeriod } from '@shared/types';

const PRESET_OPTIONS: { value: DateRangePreset; label: string }[] = [
  { value: '7d', label: 'Last 7 days' },
  { value: '14d', label: 'Last 14 days' },
  { value: 'all', label: 'Last 30 days' },
  { value: 'custom', label: 'Custom range…' },
];

const dateInput =
  'rounded-lg bg-white/10 px-3 py-2 text-sm text-white ring-1 ring-inset ring-white/15 focus:outline-none focus:ring-2 focus:ring-blue-400 [color-scheme:dark]';

interface DateRangeFilterProps {
  period: ReportingPeriod;
  preset: DateRangePreset;
  range: DateRange;
  onPresetChange: (preset: DateRangePreset) => void;
  onCustomChange: (range: DateRange) => void;
}

/** Presets count back from the last day in the data; custom dates are limited to the data's period. */
export function DateRangeFilter({ period, preset, range, onPresetChange, onCustomChange }: DateRangeFilterProps) {
  const allLabel = `Last ${period.days} days`;
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Select
        id="date-range"
        label="Date range"
        value={preset}
        onChange={(v) => onPresetChange(v as DateRangePreset)}
        options={PRESET_OPTIONS.map((o) => (o.value === 'all' ? { ...o, label: allLabel } : o))}
        className="w-44"
      />
      {preset === 'custom' && (
        <div className="flex items-center gap-2">
          <input
            type="date"
            aria-label="Start date"
            className={dateInput}
            min={period.start}
            max={period.end}
            value={range.start}
            onChange={(e) => onCustomChange({ ...range, start: e.target.value })}
          />
          <span className="text-sm text-slate-400">to</span>
          <input
            type="date"
            aria-label="End date"
            className={dateInput}
            min={period.start}
            max={period.end}
            value={range.end}
            onChange={(e) => onCustomChange({ ...range, end: e.target.value })}
          />
        </div>
      )}
    </div>
  );
}
