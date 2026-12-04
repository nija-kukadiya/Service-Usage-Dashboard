import type { ErrorResponse, UsageResponse } from '@shared/types';

/** Fetches the cleaned usage dataset. Throws with the API's error message on failure. */
export async function fetchUsage(signal?: AbortSignal): Promise<UsageResponse> {
  const res = await fetch('/api/usage', { signal });
  const body = (await res.json().catch(() => null)) as UsageResponse | ErrorResponse | null;
  if (!res.ok || !body || 'error' in body) {
    throw new Error(body && 'error' in body ? body.error : `Request failed (HTTP ${res.status}).`);
  }
  return body;
}
