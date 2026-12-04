import { useMemo, useState } from 'react';
import { Card } from '@/components/ui/Card';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { dailyByService, type DailyMetric, type DailyPoint } from '@/lib/metrics';
import type { ReportingPeriod, UsageRecord } from '@shared/types';
import { UsageChart } from './UsageChart';

const METRIC_OPTIONS: { value: DailyMetric; label: string }[] = [
  { value: 'requests', label: 'Requests' },
  { value: 'errorRate', label: 'Error rate' },
];

interface UsageTrendsCardProps {
  records: UsageRecord[];
  totals: DailyPoint[];
  period: ReportingPeriod;
  /** null when a single service is selected. */
  selectedService: string | null;
  servicesByVolume: string[];
  colors: Map<string, string>;
}

function subtitleFor(metric: DailyMetric, selectedService: string | null): string {
  if (metric === 'requests') return selectedService ? `Daily requests · ${selectedService}` : 'Daily requests, stacked by service';
  return selectedService ? `Daily error rate · ${selectedService}` : 'Daily error rate per service';
}

export function UsageTrendsCard({ records, totals, period, selectedService, servicesByVolume, colors }: UsageTrendsCardProps) {
  const [metric, setMetric] = useState<DailyMetric>('requests');

  const byServiceRows = useMemo(
    () => (selectedService ? null : dailyByService(records, period, servicesByVolume, metric)),
    [records, period, servicesByVolume, metric, selectedService],
  );

  return (
    <Card
      title="Usage trends"
      subtitle={subtitleFor(metric, selectedService)}
      actions={<SegmentedControl label="Chart metric" options={METRIC_OPTIONS} value={metric} onChange={setMetric} />}
    >
      <UsageChart
        metric={metric}
        totals={totals}
        byService={byServiceRows ? { rows: byServiceRows, services: servicesByVolume, colors } : undefined}
        color={(selectedService && colors.get(selectedService)) || '#257de0'}
      />
    </Card>
  );
}
