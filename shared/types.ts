/** A record as it appears in service-usage.json. Fields are typed loosely because the file is imperfect. */
export interface RawUsageRecord {
  date?: unknown;
  service?: unknown;
  region?: unknown;
  requests?: unknown;
  errors?: unknown;
  p95_ms?: unknown;
  cost_usd?: unknown;
}

/** A cleaned record. A null metric means the source value was missing or invalid; it is never guessed. */
export interface UsageRecord {
  date: string; // YYYY-MM-DD
  service: string; // normalised: trimmed + lowercase
  region: string;
  requests: number | null;
  errors: number | null;
  p95_ms: number | null;
  cost_usd: number | null;
}

export type DataIssueType =
  | 'invalid_record'
  | 'invalid_date'
  | 'service_name_normalised'
  | 'missing_value'
  | 'invalid_value'
  | 'duplicate_record'
  | 'conflicting_record'
  | 'missing_record';

export interface DataIssue {
  type: DataIssueType;
  /** Position of the record in the source file (0-based), when the issue refers to one record. */
  sourceIndex?: number;
  date?: string;
  service?: string;
  field?: string;
  /** What was found and what was done about it, in plain language. */
  message: string;
}

export interface ReportingPeriod {
  start: string;
  end: string;
  days: number;
}

/** Response body of GET /api/usage. */
export interface UsageResponse {
  records: UsageRecord[];
  services: string[];
  period: ReportingPeriod | null;
  dataQuality: {
    sourceRecordCount: number;
    cleanRecordCount: number;
    issues: DataIssue[];
  };
}

export interface ErrorResponse {
  error: string;
}
