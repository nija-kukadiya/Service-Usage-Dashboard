import { ActivityIcon, AlertIcon } from '@/components/ui/Icons';
import { formatCompact, formatNumber, formatPercent } from '@/lib/format';
import type { Kpis, WorseningInsight } from '@/lib/metrics';
import { KpiCard } from './KpiCard';
import { NeedsAttentionCard } from './NeedsAttentionCard';

interface KpiSummaryProps {
  kpis: Kpis;
  periodDays: number;
  worsening: WorseningInsight[];
  selectedService: string | null;
  onViewService: (service: string) => void;
}

export function KpiSummary({ kpis, periodDays, worsening, selectedService, onViewService }: KpiSummaryProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <KpiCard
        tone="blue"
        icon={<ActivityIcon />}
        label="Total requests"
        value={formatNumber(kpis.totalRequests)}
        detail={
          kpis.dailyAverage === null
            ? `${periodDays}-day range`
            : `≈ ${formatCompact(kpis.dailyAverage)} per day · ${periodDays}-day range`
        }
      />
      <KpiCard
        tone="amber"
        icon={<AlertIcon />}
        label="Error rate"
        value={formatPercent(kpis.errorRate)}
        detail="Total errors ÷ total requests"
      />
      {/* Full width on tablets so the most actionable card never gets squeezed. */}
      <div className="sm:col-span-2 lg:col-span-1">
        <NeedsAttentionCard worsening={worsening} selectedService={selectedService} onViewService={onViewService} />
      </div>
    </div>
  );
}
