import {
  AUTH_SECRET_MIN_LENGTH,
  MISSING_AUTH_SECRET_MESSAGE,
} from '@/auth/constants/auth.constants.ts';

// Without it Better Auth falls back, outside production, to a default secret
// written in its own code, and would encrypt the tokens with it.
export function readAuthSecret(value: string | undefined): string {
  if (!value || value.length < AUTH_SECRET_MIN_LENGTH) {
    throw new Error(MISSING_AUTH_SECRET_MESSAGE);
  }
  return value;
}
