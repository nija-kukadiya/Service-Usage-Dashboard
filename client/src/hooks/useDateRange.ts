import { useCallback, useMemo, useState } from 'react';
import { clampRange, type DateRange, type DateRangePreset, lastDays, PRESET_DAYS } from '@/lib/dateRange';
import type { ReportingPeriod } from '@shared/types';

/** Selected date range: a preset relative to the end of the data, or a custom range kept inside the data period. */
export function useDateRange(period: ReportingPeriod | null) {
  const [preset, setPresetState] = useState<DateRangePreset>('all');
  const [custom, setCustom] = useState<DateRange | null>(null);

  const range = useMemo<DateRange | null>(() => {
    if (!period) return null;
    if (preset === 'all') return { start: period.start, end: period.end };
    if (preset === 'custom') return clampRange(custom ?? period, period);
    return lastDays(period, PRESET_DAYS[preset]);
  }, [period, preset, custom]);

  const setPreset = useCallback(
    (next: DateRangePreset) => {
      // Start a custom range from whatever is currently shown, so switching doesn't jump.
      if (next === 'custom' && range) setCustom(range);
      setPresetState(next);
    },
    [range],
  );

  const setCustomRange = useCallback((next: DateRange) => {
    setCustom(next);
    setPresetState('custom');
  }, []);

  return { preset, range, setPreset, setCustomRange };
}
