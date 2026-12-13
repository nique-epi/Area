import { symmetricDecrypt, symmetricEncrypt } from 'better-auth/crypto';
import {
  AUTH_SECRET_MIN_LENGTH,
  MISSING_AUTH_SECRET_MESSAGE,
} from '@/auth/constants/auth.constants.ts';

export function readAuthSecret(value: string | undefined): string {
  if (!value || value.length < AUTH_SECRET_MIN_LENGTH) {
    throw new Error(MISSING_AUTH_SECRET_MESSAGE);
  }
  return value;
}

/** Seals a provider token the way Better Auth stores it on an account. */
export function encryptOAuthToken(token: string): Promise<string> {
  return symmetricEncrypt({
    key: readAuthSecret(process.env.BETTER_AUTH_SECRET),
    data: token,
  });
}

/** Opens a provider token Better Auth stored on an account. */
export function decryptOAuthToken(stored: string): Promise<string> {
  return symmetricDecrypt({
    key: readAuthSecret(process.env.BETTER_AUTH_SECRET),
    data: stored,
  });
}
