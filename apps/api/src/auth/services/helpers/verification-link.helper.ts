import { jwtVerify } from 'jose';

// The algorithm Better Auth signs verification tokens with.
const VERIFICATION_TOKEN_ALGORITHMS = ['HS256'];

// Checked the way Better Auth's route checks it: an unsigned or forged token
// must not reveal whether an account with that email is verified.
export async function readVerifiedTokenEmail(
  token: string,
  secret: string,
): Promise<string | null> {
  try {
    const { payload } = await jwtVerify(
      token,
      new TextEncoder().encode(secret),
      { algorithms: VERIFICATION_TOKEN_ALGORITHMS },
    );
    return typeof payload.email === 'string'
      ? payload.email.toLowerCase()
      : null;
  } catch {
    return null;
  }
}

export function appendErrorParam(callbackURL: string, code: string): string {
  const hashAt = callbackURL.indexOf('#');
  const base = hashAt === -1 ? callbackURL : callbackURL.slice(0, hashAt);
  const hash = hashAt === -1 ? '' : callbackURL.slice(hashAt);
  const separator = base.includes('?') ? '&' : '?';
  return `${base}${separator}error=${encodeURIComponent(code)}${hash}`;
}
