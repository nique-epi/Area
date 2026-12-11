import { useState } from 'react';
import { type AuthError, authErrorOf } from '@/features/auth/lib/auth-errors';

export const OK_STATUS = 200;

type ApiResponse = { status: number; data: unknown };

export function useAuthRequest(initialError: AuthError | null = null) {
  const [error, setError] = useState<AuthError | null>(initialError);
  const [isPending, setIsPending] = useState(false);

  async function run<Response extends ApiResponse>(
    request: () => Promise<Response>,
  ): Promise<Extract<Response, { status: typeof OK_STATUS }> | null> {
    setError(null);
    setIsPending(true);
    try {
      const response = await request();
      if (response.status === OK_STATUS) {
        return response as Extract<Response, { status: typeof OK_STATUS }>;
      }
      setError(authErrorOf(response));
      return null;
    } catch {
      setError('UNREACHABLE');
      return null;
    } finally {
      setIsPending(false);
    }
  }

  return { error, isPending, run };
}
