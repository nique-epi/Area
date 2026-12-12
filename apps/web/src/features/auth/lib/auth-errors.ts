import type { Messages } from 'next-intl';

export const AUTH_ERRORS = [
  'INVALID_EMAIL_OR_PASSWORD',
  'EMAIL_NOT_VERIFIED',
  'INVALID_EMAIL',
  'PASSWORD_TOO_SHORT',
  'PASSWORD_TOO_LONG',
  'TOKEN_EXPIRED',
  'INVALID_TOKEN',
  'EMAIL_ALREADY_VERIFIED',
  'USER_NOT_FOUND',
  'TOO_MANY_REQUESTS',
  'UNREACHABLE',
  'UNKNOWN',
] as const satisfies readonly (keyof Messages['Auth']['errors'])[];

export type AuthError = (typeof AUTH_ERRORS)[number];

export type AuthField = 'email' | 'password';

const TOO_MANY_REQUESTS_STATUS = 429;

const FIELD_BY_ERROR: Partial<Record<AuthError, AuthField>> = {
  INVALID_EMAIL: 'email',
  PASSWORD_TOO_SHORT: 'password',
  PASSWORD_TOO_LONG: 'password',
};

function isAuthError(code: unknown): code is AuthError {
  return (
    typeof code === 'string' &&
    (AUTH_ERRORS as readonly string[]).includes(code)
  );
}

function codeOf(data: unknown): unknown {
  return typeof data === 'object' && data !== null && 'code' in data
    ? data.code
    : undefined;
}

export function authErrorOf(response: {
  status: number;
  data: unknown;
}): AuthError {
  if (response.status === TOO_MANY_REQUESTS_STATUS) return 'TOO_MANY_REQUESTS';
  const code = codeOf(response.data);
  return isAuthError(code) ? code : 'UNKNOWN';
}

export function authErrorFromCode(code: string | null): AuthError | null {
  if (code === null) return null;
  return isAuthError(code) ? code : 'UNKNOWN';
}

export function fieldOf(error: AuthError): AuthField | null {
  return FIELD_BY_ERROR[error] ?? null;
}
