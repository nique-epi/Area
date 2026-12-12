import { useCallback, useEffect, useRef, useState } from 'react';
import { type AuthError, authErrorOf } from '@/features/auth/lib/auth-errors';
import { WITH_SESSION_COOKIE } from '@/features/auth/lib/session';
import { OK_STATUS } from '@/features/auth/lib/use-auth-request';
import { useRouter } from '@/i18n/navigation';
import { getSession, type User } from '@/lib/api-client';
import { SIGN_IN_PATH } from '@/lib/routes';

const UNAUTHORIZED_STATUS = 401;

export function useSignedInUser() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState<AuthError | null>(null);
  const lookup = useRef<AbortController | null>(null);

  const load = useCallback(async () => {
    lookup.current?.abort();
    const current = new AbortController();
    lookup.current = current;
    setError(null);
    const response = await getSession(undefined, WITH_SESSION_COOKIE).catch(
      () => null,
    );
    if (current.signal.aborted) return;
    if (!response) {
      setError('UNREACHABLE');
    } else if (response.status === OK_STATUS && response.data) {
      setUser(response.data.user);
    } else if (
      response.status === OK_STATUS ||
      response.status === UNAUTHORIZED_STATUS
    ) {
      router.replace(SIGN_IN_PATH);
    } else {
      setError(authErrorOf(response));
    }
  }, [router]);

  useEffect(() => {
    load();
    return () => lookup.current?.abort();
  }, [load]);

  return { user, error, retry: load };
}
