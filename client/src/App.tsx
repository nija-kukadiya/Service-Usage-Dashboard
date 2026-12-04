import { useCallback, useMemo, useState } from 'react';
import { EmptyState, ErrorState, LoadingState } from '@/components/dashboard/DashboardStates';
import { KpiSummary } from '@/components/dashboard/KpiSummary';
import { ServiceBreakdownCard } from '@/components/dashboard/ServiceBreakdownCard';
import { UsageTrendsCard } from '@/components/dashboard/UsageTrendsCard';
import { DashboardHeader } from '@/components/layout/DashboardHeader';
import { useDashboardData } from '@/hooks/useDashboardData';
import { useDateRange } from '@/hooks/useDateRange';
import { useUsageData } from '@/hooks/useUsageData';
import { ALL_SERVICES } from '@/lib/metrics';

export default function App() {
  const { state, retry } = useUsageData();
  const data = state.status === 'ready' ? state.data : null;

  const [selectedService, setSelectedService] = useState(ALL_SERVICES);
  const { preset, range, setPreset, setCustomRange } = useDateRange(data?.period ?? null);
  const { colors, servicesByVolume, regionCount, worsening, sparklines, isAll, view } = useDashboardData(
    data,
    selectedService,
    range,
  );
  const worseningServices = useMemo(() => new Set(worsening.map((w) => w.service)), [worsening]);

  const drillIntoService = useCallback((service: string) => {
    setSelectedService(service);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const singleService = isAll ? null : selectedService;
  const hasContent = Boolean(view && view.records.length > 0);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 antialiased">
      <DashboardHeader
        loading={state.status === 'loading'}
        period={data?.period ?? null}
        services={data?.services ?? []}
        regionCount={regionCount}
        selectedService={selectedService}
        onServiceChange={setSelectedService}
        datePreset={preset}
        dateRange={range}
        onDatePresetChange={setPreset}
        onCustomDateChange={setCustomRange}
      />

      <main className="relative mx-auto -mt-14 max-w-7xl space-y-6 px-4 pb-8 sm:px-6 lg:px-8">
        {state.status === 'loading' && <LoadingState />}
        {state.status === 'error' && <ErrorState message={state.message} onRetry={retry} />}
        {data && !hasContent && <EmptyState datasetEmpty={data.records.length === 0} />}

        {view && hasContent && (
          <>
            <KpiSummary
              kpis={view.kpis}
              periodDays={view.period.days}
              worsening={worsening}
              selectedService={singleService}
              onViewService={drillIntoService}
            />
            <UsageTrendsCard
              records={view.records}
              totals={view.totals}
              period={view.period}
              selectedService={singleService}
              servicesByVolume={servicesByVolume}
              colors={colors}
            />
            <ServiceBreakdownCard
              records={view.records}
              summaries={view.summaries}
              kpis={view.kpis}
              period={view.period}
              selectedService={singleService}
              colors={colors}
              sparklines={sparklines}
              worseningServices={worseningServices}
              onSelectService={drillIntoService}
            />
            <footer className="pb-4 text-center text-xs text-slate-400">Source: service-usage.json</footer>
          </>
        )}
      </main>
    </div>
  );
}
