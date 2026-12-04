import type { ReactNode } from 'react';

interface StatePanelProps {
  icon: ReactNode;
  title: string;
  children?: ReactNode;
}

/** Centered message card used for error and empty states. */
export function StatePanel({ icon, title, children }: StatePanelProps) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-slate-200/80 bg-white px-6 py-16 text-center shadow-sm">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">{icon}</span>
      <p className="mt-4 font-semibold text-slate-900">{title}</p>
      {children && <div className="mt-1 max-w-md text-sm text-slate-500">{children}</div>}
    </div>
  );
}
