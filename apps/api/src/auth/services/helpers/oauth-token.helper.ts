const ENVELOPE_PREFIX = '$ba$';
const HEX = /^[0-9a-f]+$/i;

export function isEncryptedOAuthToken(token: string): boolean {
  if (token.startsWith(ENVELOPE_PREFIX)) return true;
  return token.length % 2 === 0 && HEX.test(token);
}
