import { useEffect, useState } from 'react';
import type { AuthError } from '@/features/auth/lib/auth-errors';
import { WITH_SESSION_COOKIE } from '@/features/auth/lib/session';
import { OK_STATUS } from '@/features/auth/lib/use-auth-request';
import { useRouter } from '@/i18n/navigation';
import { getSession, type User } from '@/lib/api-client';
import { SIGN_IN_PATH } from '@/lib/routes';

export function useSignedInUser() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState<AuthError | null>(null);

  useEffect(() => {
    let isCurrent = true;
    getSession(undefined, WITH_SESSION_COOKIE)
      .then((response) => {
        if (!isCurrent) return;
        if (response.status === OK_STATUS && response.data) {
          setUser(response.data.user);
        } else {
          router.replace(SIGN_IN_PATH);
        }
      })
      .catch(() => {
        if (isCurrent) setError('UNREACHABLE');
      });
    return () => {
      isCurrent = false;
    };
  }, [router]);

  return { user, error };
}
