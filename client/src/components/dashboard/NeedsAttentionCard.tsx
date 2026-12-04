import { AlertIcon, ArrowRightIcon, CheckCircleIcon } from '@/components/ui/Icons';
import { formatPercent } from '@/lib/format';
import type { WorseningInsight } from '@/lib/metrics';
import { KpiCard } from './KpiCard';

interface NeedsAttentionCardProps {
  worsening: WorseningInsight[];
  /** null when All Services is selected. */
  selectedService: string | null;
  onViewService: (service: string) => void;
}

const RULE =
  '"This week" = the latest 7 days of data vs the 7 days before. Flagged when the error rate is at least 1.5× higher. Always uses the latest data, whatever the date range.';

const describe = (w: WorseningInsight) =>
  `${w.service} · error rate ${formatPercent(w.previousErrorRate)} → ${formatPercent(w.recentErrorRate)}`;

const tooltip = (w: WorseningInsight) => `${w.ratio.toFixed(1)}× higher this week. ${RULE}`;

/** The KPI that points something out on its own: services whose error rate is getting worse. */
export function NeedsAttentionCard({ worsening, selectedService, onViewService }: NeedsAttentionCardProps) {
  const relevant = selectedService ? worsening.filter((w) => w.service === selectedService) : worsening;
  const top = relevant[0];

  if (!top) {
    return (
      <KpiCard
        tone="emerald"
        icon={<CheckCircleIcon />}
        label="Needs attention"
        value={selectedService ? 'Stable' : 'None'}
        valueClassName="text-emerald-700"
        detail={<span title={RULE}>No worsening error trend this week</span>}
      />
    );
  }

  return (
    <KpiCard
      tone="red"
      icon={<AlertIcon />}
      label="Needs attention"
      value={selectedService ? 'Worsening' : `${relevant.length} service${relevant.length === 1 ? '' : 's'}`}
      valueClassName="text-red-700"
      detail={<span title={tooltip(top)}>{describe(top)}</span>}
      action={
        !selectedService && (
          <button
            type="button"
            onClick={() => onViewService(top.service)}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-red-700 ring-1 ring-inset ring-red-200 hover:bg-red-50"
          >
            View {top.service}
            <ArrowRightIcon className="h-3.5 w-3.5" />
          </button>
        )
      }
    />
  );
}
