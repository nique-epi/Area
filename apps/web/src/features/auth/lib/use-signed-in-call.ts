import { useCallback, useEffect, useRef } from 'react';
import { type AuthError, authErrorOf } from '@/features/auth/lib/auth-errors';
import { WITH_SESSION_COOKIE } from '@/features/auth/lib/session';
import { OK_STATUS } from '@/features/auth/lib/use-auth-request';
import { useRouter } from '@/i18n/navigation';
import { SIGN_IN_PATH } from '@/lib/routes';

const UNAUTHORIZED_STATUS = 401;

type ApiResponse = { status: number; data: unknown };

type Outcome<Response extends ApiResponse> =
  | { data: Extract<Response, { status: typeof OK_STATUS }>['data'] }
  | { error: AuthError }
  | { signedOut: true };

export function useSignedInCall() {
  const router = useRouter();
  const isOnPage = useRef(false);

  useEffect(() => {
    isOnPage.current = true;
    return () => {
      isOnPage.current = false;
    };
  }, []);

  return useCallback(
    async <Response extends ApiResponse>(
      request: (options: RequestInit) => Promise<Response>,
    ): Promise<Outcome<Response>> => {
      const response = await request(WITH_SESSION_COOKIE).catch(() => null);
      if (!response) return { error: 'UNREACHABLE' };
      if (response.status === OK_STATUS) return { data: response.data };
      if (response.status === UNAUTHORIZED_STATUS) {
        if (isOnPage.current) router.replace(SIGN_IN_PATH);
        return { signedOut: true };
      }
      return { error: authErrorOf(response) };
    },
    [router],
  );
}
