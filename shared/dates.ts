const DAY_MS = 24 * 60 * 60 * 1000;

/** Adds whole days to a YYYY-MM-DD date (UTC, so no DST surprises). */
export function addDays(isoDate: string, days: number): string {
  return new Date(Date.parse(`${isoDate}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

export function daysBetweenInclusive(start: string, end: string): number {
  return Math.round((Date.parse(end) - Date.parse(start)) / DAY_MS) + 1;
}

/** Every date from start to end, inclusive. */
export function listDates(start: string, end: string): string[] {
  return Array.from({ length: daysBetweenInclusive(start, end) }, (_, i) => addDays(start, i));
}
