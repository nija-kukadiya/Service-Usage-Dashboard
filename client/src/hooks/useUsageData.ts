import { useCallback, useEffect, useState } from 'react';
import { fetchUsage } from '@/api/usageApi';
import type { UsageResponse } from '@shared/types';

export type UsageLoadState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; data: UsageResponse };

/** Loads /api/usage once, with a retry() that refetches. In-flight requests are aborted on unmount. */
export function useUsageData() {
  const [state, setState] = useState<UsageLoadState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setState({ status: 'loading' });
    fetchUsage(controller.signal)
      .then((data) => setState({ status: 'ready', data }))
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setState({ status: 'error', message: err instanceof Error ? err.message : 'Could not load usage data.' });
      });
    return () => controller.abort();
  }, [attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { state, retry };
}
