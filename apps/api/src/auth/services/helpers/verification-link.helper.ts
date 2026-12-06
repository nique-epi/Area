import { decodeJwt } from 'jose';

// The signature is not checked here: Better Auth checks it in the route.
export function readTokenEmail(token: string): string | null {
  try {
    const { email } = decodeJwt(token);
    return typeof email === 'string' ? email.toLowerCase() : null;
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
