import { useCallback, useEffect, useRef, useState } from 'react';
import type { AuthError } from '@/features/auth/lib/auth-errors';
import { useSignedInCall } from '@/features/auth/lib/use-signed-in-call';
import { libraryList, type WorkflowDto } from '@/lib/api-client';

export function useWorkflows() {
  const call = useSignedInCall();
  const [workflows, setWorkflows] = useState<WorkflowDto[] | null>(null);
  const [error, setError] = useState<AuthError | null>(null);

  const lookup = useRef<AbortController | null>(null);

  const load = useCallback(async () => {
    lookup.current?.abort();
    const current = new AbortController();
    lookup.current = current;
    setError(null);
    const outcome = await call(libraryList);
    if (current.signal.aborted) return;
    if ('data' in outcome) setWorkflows(outcome.data.workflows);
    if ('error' in outcome) setError(outcome.error);
  }, [call]);

  useEffect(() => {
    load();
    return () => lookup.current?.abort();
  }, [load]);

  return { workflows, error, retry: load };
}
