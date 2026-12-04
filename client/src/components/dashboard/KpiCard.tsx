import type { ReactNode } from 'react';

const TONES = {
  blue: 'bg-blue-50 text-blue-600 ring-blue-100',
  violet: 'bg-violet-50 text-violet-600 ring-violet-100',
  emerald: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
  amber: 'bg-amber-50 text-amber-600 ring-amber-100',
  red: 'bg-red-50 text-red-600 ring-red-100',
} as const;

export type KpiTone = keyof typeof TONES;

interface KpiCardProps {
  label: string;
  value: string;
  detail?: ReactNode;
  icon: ReactNode;
  tone: KpiTone;
  /** Optional call to action shown top-right, next to the label. */
  action?: ReactNode;
  /** Colours the value, e.g. red for something that needs attention. */
  valueClassName?: string;
}

export function KpiCard({ label, value, detail, icon, tone, action, valueClassName = 'text-slate-900' }: KpiCardProps) {
  return (
    <div className="h-full rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-3">
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset ${TONES[tone]}`}>{icon}</span>
        <p className="whitespace-nowrap text-sm font-medium text-slate-600">{label}</p>
        {action && <div className="ml-auto shrink-0">{action}</div>}
      </div>
      <p className={`mt-4 text-3xl font-semibold tracking-tight tabular-nums ${valueClassName}`}>{value}</p>
      {detail && <p className="mt-1 text-xs text-slate-500">{detail}</p>}
    </div>
  );
}
