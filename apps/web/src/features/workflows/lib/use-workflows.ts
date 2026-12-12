import { useEffect, useState } from 'react';
import type { AuthError } from '@/features/auth/lib/auth-errors';
import { useSignedInCall } from '@/features/auth/lib/use-signed-in-call';
import { libraryList, type WorkflowDto } from '@/lib/api-client';

export function useWorkflows() {
  const call = useSignedInCall();
  const [workflows, setWorkflows] = useState<WorkflowDto[] | null>(null);
  const [error, setError] = useState<AuthError | null>(null);

  useEffect(() => {
    let isCurrent = true;
    call(libraryList).then((outcome) => {
      if (!isCurrent) return;
      if ('data' in outcome) setWorkflows(outcome.data);
      if ('error' in outcome) setError(outcome.error);
    });
    return () => {
      isCurrent = false;
    };
  }, [call]);

  return { workflows, error };
}
