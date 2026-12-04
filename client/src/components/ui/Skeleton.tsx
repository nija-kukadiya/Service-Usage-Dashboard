interface SkeletonProps {
  /** Size and shape, e.g. "h-4 w-24 rounded". */
  className: string;
  /** Use on dark backgrounds (the header). */
  tone?: 'light' | 'dark';
}

/** Placeholder block shown while content loads. Pulses only when the user hasn't asked for reduced motion. */
export function Skeleton({ className, tone = 'light' }: SkeletonProps) {
  return (
    <div
      aria-hidden
      className={`motion-safe:animate-pulse ${tone === 'dark' ? 'bg-white/10' : 'bg-slate-200/70'} ${className}`}
    />
  );
}
