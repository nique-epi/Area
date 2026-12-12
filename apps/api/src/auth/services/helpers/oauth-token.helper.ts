// Better Auth's own test (isLikelyEncrypted, better-auth/dist/oauth2/utils.mjs,
// not exported): what it reads as encrypted it decrypts, the rest it gives
// back as it is.
const ENVELOPE_PREFIX = '$ba$';
const HEX = /^[0-9a-f]+$/i;

export function isEncryptedOAuthToken(token: string): boolean {
  if (token.startsWith(ENVELOPE_PREFIX)) return true;
  return token.length % 2 === 0 && HEX.test(token);
}
