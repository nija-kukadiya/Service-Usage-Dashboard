const EMPTY = '—';

export const formatNumber = (n: number | null) => (n === null ? EMPTY : n.toLocaleString('en-US'));

export const formatCompact = (n: number) =>
  n.toLocaleString('en-US', { notation: 'compact', maximumFractionDigits: 1 });

export const formatPercent = (ratio: number | null) => (ratio === null ? EMPTY : `${(ratio * 100).toFixed(2)}%`);

export const formatUsd = (n: number | null) =>
  n === null ? EMPTY : n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });

export const formatMs = (n: number | null) => (n === null ? EMPTY : `${Math.round(n).toLocaleString('en-US')} ms`);

/** "2026-10-05" -> "Oct 5" (formatted in UTC so the day never shifts). */
export const formatShortDate = (isoDate: string) =>
  new Date(`${isoDate}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

export const formatLongDate = (isoDate: string) =>
  new Date(`${isoDate}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
