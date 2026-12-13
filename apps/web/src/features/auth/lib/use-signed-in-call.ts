import { useCallback, useEffect, useRef } from 'react';
import { type AuthError, authErrorOf } from '@/features/auth/lib/auth-errors';
import { WITH_SESSION_COOKIE } from '@/features/auth/lib/session';
import { useRouter } from '@/i18n/navigation';
import type { InvalidRequestDto, ProblemDto } from '@/lib/api-client';
import { SIGN_IN_PATH } from '@/lib/routes';

const SUCCESS_STATUSES = [200, 201] as const;

const UNAUTHORIZED_STATUS = 401;

type ApiResponse = { status: number; data: unknown };

type Success = { status: (typeof SUCCESS_STATUSES)[number] };

type Failure = {
  error: AuthError;
  status: number | null;
  problems: ProblemDto[];
};

type Outcome<Response extends ApiResponse> =
  | { data: Extract<Response, Success>['data'] }
  | Failure
  | { signedOut: true };

function isSuccess<Response extends ApiResponse>(
  response: Response,
): response is Extract<Response, Success> {
  return SUCCESS_STATUSES.some((status) => status === response.status);
}

function problemsOf(data: unknown): ProblemDto[] {
  return typeof data === 'object' && data !== null && 'problems' in data
    ? (data as InvalidRequestDto).problems
    : [];
}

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
      if (!response) {
        return { error: 'UNREACHABLE', status: null, problems: [] };
      }
      if (isSuccess(response)) return { data: response.data };
      const { status, data } = response;
      if (status === UNAUTHORIZED_STATUS) {
        if (isOnPage.current) router.replace(SIGN_IN_PATH);
        return { signedOut: true };
      }
      return {
        error: authErrorOf(response),
        status,
        problems: problemsOf(data),
      };
    },
    [router],
  );
}
