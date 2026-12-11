import { useState } from 'react';
import type { AuthError } from '@/features/auth/lib/auth-errors';
import { useSignedInCall } from '@/features/auth/lib/use-signed-in-call';
import { libraryGet, libraryUpdate, type WorkflowDto } from '@/lib/api-client';

export function useWorkflowActivation({ id, enabled }: WorkflowDto) {
  const call = useSignedInCall();
  const [isEnabled, setIsEnabled] = useState(enabled);
  const [error, setError] = useState<AuthError | null>(null);
  const [isPending, setIsPending] = useState(false);

  async function toggle() {
    setError(null);
    setIsPending(true);
    let outcome = await call((options) =>
      libraryUpdate(id, { enabled: !isEnabled }, options),
    );
    if ('error' in outcome) {
      setError(outcome.error);
      outcome = await call((options) => libraryGet(id, options));
    }
    if ('data' in outcome) setIsEnabled(outcome.data.enabled);
    setIsPending(false);
  }

  return { isEnabled, error, isPending, toggle };
}
