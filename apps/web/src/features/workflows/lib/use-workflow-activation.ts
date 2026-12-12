import { useState } from 'react';
import type { AuthError } from '@/features/auth/lib/auth-errors';
import { useSignedInCall } from '@/features/auth/lib/use-signed-in-call';
import { libraryGet, libraryUpdate, type WorkflowDto } from '@/lib/api-client';

export function useWorkflowActivation(initial: WorkflowDto) {
  const call = useSignedInCall();
  const [workflow, setWorkflow] = useState(initial);
  const [error, setError] = useState<AuthError | null>(null);
  const [isPending, setIsPending] = useState(false);

  async function toggle() {
    setError(null);
    setIsPending(true);
    let outcome = await call((options) =>
      libraryUpdate(workflow.id, { enabled: !workflow.enabled }, options),
    );
    if ('error' in outcome) {
      setError(outcome.error);
      outcome = await call((options) => libraryGet(workflow.id, options));
    }
    if ('data' in outcome) setWorkflow(outcome.data);
    setIsPending(false);
  }

  return { workflow, error, isPending, toggle };
}
