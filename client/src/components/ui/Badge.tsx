import type { ReactNode } from 'react';

const TONES = {
  red: { badge: 'bg-red-50 text-red-700 ring-red-200', dot: 'bg-red-500' },
  emerald: { badge: 'bg-emerald-50 text-emerald-700 ring-emerald-200', dot: 'bg-emerald-500' },
  amber: { badge: 'bg-amber-50 text-amber-800 ring-amber-200', dot: 'bg-amber-500' },
  slate: { badge: 'bg-slate-100 text-slate-700 ring-slate-200', dot: 'bg-slate-500' },
} as const;

interface BadgeProps {
  tone: keyof typeof TONES;
  children: ReactNode;
  dot?: boolean;
  title?: string;
}

export function Badge({ tone, children, dot = false, title }: BadgeProps) {
  return (
    <span
      title={title}
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${TONES[tone].badge}`}
    >
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${TONES[tone].dot}`} />}
      {children}
    </span>
  );
}
