import { useCallback, useEffect, useRef, useState } from 'react';
import type { AuthError } from '@/features/auth/lib/auth-errors';
import { useSignedInCall } from '@/features/auth/lib/use-signed-in-call';
import { useRouter } from '@/i18n/navigation';
import { getSession, type User } from '@/lib/api-client';
import { SIGN_IN_PATH } from '@/lib/routes';

export function useSignedInUser() {
  const router = useRouter();
  const call = useSignedInCall();
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState<AuthError | null>(null);
  const lookup = useRef<AbortController | null>(null);

  const load = useCallback(async () => {
    lookup.current?.abort();
    const current = new AbortController();
    lookup.current = current;
    setError(null);
    const outcome = await call((options) => getSession(undefined, options));
    if (current.signal.aborted) return;
    if ('error' in outcome) setError(outcome.error);
    if ('data' in outcome) {
      if (outcome.data) setUser(outcome.data.user);
      else router.replace(SIGN_IN_PATH);
    }
  }, [call, router]);

  useEffect(() => {
    load();
    return () => lookup.current?.abort();
  }, [load]);

  return { user, error, retry: load };
}
