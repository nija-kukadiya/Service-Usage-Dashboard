import { useMemo, useState } from 'react';
import { Card } from '@/components/ui/Card';
import { SearchInput } from '@/components/ui/SearchInput';
import { type Kpis, searchServices, type ServiceSummary } from '@/lib/metrics';
import { listDates } from '@shared/dates';
import type { ReportingPeriod, UsageRecord } from '@shared/types';
import { DailyServiceTable } from './DailyServiceTable';
import { ServiceSummaryTable } from './ServiceSummaryTable';

interface ServiceBreakdownCardProps {
  records: UsageRecord[];
  summaries: ServiceSummary[];
  kpis: Kpis;
  period: ReportingPeriod;
  /** null when All Services is selected. */
  selectedService: string | null;
  colors: Map<string, string>;
  sparklines: Map<string, (number | null)[]>;
  worseningServices: Set<string>;
  onSelectService: (service: string) => void;
}

/** Per-service summary (with search) for All Services, or a day-by-day table when one service is selected. */
export function ServiceBreakdownCard(props: ServiceBreakdownCardProps) {
  const { records, summaries, kpis, period, selectedService, colors, sparklines, worseningServices, onSelectService } = props;
  const [query, setQuery] = useState('');
  const visibleRows = useMemo(() => searchServices(summaries, query), [summaries, query]);

  if (selectedService) {
    return (
      <Card
        flush
        title={`Daily usage · ${selectedService}`}
        subtitle="Newest first. — means the value was missing or invalid in the source data."
      >
        <DailyServiceTable dates={listDates(period.start, period.end)} records={records} summary={summaries[0]} />
      </Card>
    );
  }

  const filtered = visibleRows.length !== summaries.length;
  return (
    <Card
      flush
      title="Service breakdown"
      subtitle={
        filtered
          ? `Showing ${visibleRows.length} of ${summaries.length} services. Click a service to see its daily detail.`
          : 'Click a service to see its daily detail. * cost excludes invalid or missing values.'
      }
      actions={<SearchInput value={query} onChange={setQuery} placeholder="Search service or region" label="Search services" />}
    >
      {visibleRows.length === 0 ? (
        <p className="border-t border-slate-200 px-5 py-10 text-center text-sm text-slate-500">
          No services match “{query.trim()}”.
        </p>
      ) : (
        <ServiceSummaryTable
          rows={visibleRows}
          totals={kpis}
          periodDays={period.days}
          colors={colors}
          sparklines={sparklines}
          worseningServices={worseningServices}
          showTotals={!filtered}
          onSelect={onSelectService}
        />
      )}
    </Card>
  );
}
