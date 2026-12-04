import type { UsageRecord } from '@shared/types';

/**
 * Categorical palette (validated for colour-vision deficiency on a white surface, in this order).
 * Slots are assigned by total request volume over the full dataset, so colours follow the service,
 * never the current filter, and the stacked chart (largest at the bottom) keeps the validated adjacency.
 */
const PALETTE = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'];
const FALLBACK = '#94a3b8';

export function assignServiceColors(records: UsageRecord[]): Map<string, string> {
  const volume = new Map<string, number>();
  for (const r of records) volume.set(r.service, (volume.get(r.service) ?? 0) + (r.requests ?? 0));
  const ranked = [...volume.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([s]) => s);
  return new Map(ranked.map((service, i) => [service, PALETTE[i] ?? FALLBACK]));
}
