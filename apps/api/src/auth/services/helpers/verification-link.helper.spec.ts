import { SignJWT } from 'jose';
import {
  appendErrorParam,
  readVerifiedTokenEmail,
} from '@/auth/services/helpers/verification-link.helper.ts';

const SECRET = 'unit-test-secret-of-at-least-32-bytes';
const OTHER_SECRET = 'another-secret-of-at-least-32-bytes!!';

function sign(
  payload: Record<string, unknown>,
  secret = SECRET,
  expiresAt = '1h',
): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime(expiresAt)
    .sign(new TextEncoder().encode(secret));
}

function unsigned(payload: Record<string, unknown>): string {
  const part = (value: object) =>
    Buffer.from(JSON.stringify(value)).toString('base64url');
  return `${part({ alg: 'none' })}.${part(payload)}.`;
}

describe('readVerifiedTokenEmail', () => {
  it('reads the email of a token signed with the secret, in lower case', async () => {
    const token = await sign({ email: 'Ada@Example.test' });
    await expect(readVerifiedTokenEmail(token, SECRET)).resolves.toBe(
      'ada@example.test',
    );
  });

  it('returns null for a token signed with another secret', async () => {
    const token = await sign({ email: 'ada@example.test' }, OTHER_SECRET);
    await expect(readVerifiedTokenEmail(token, SECRET)).resolves.toBeNull();
  });

  it('returns null for an unsigned token', async () => {
    const token = unsigned({ email: 'ada@example.test' });
    await expect(readVerifiedTokenEmail(token, SECRET)).resolves.toBeNull();
  });

  it('returns null for an expired token', async () => {
    const token = await sign({ email: 'ada@example.test' }, SECRET, '-1s');
    await expect(readVerifiedTokenEmail(token, SECRET)).resolves.toBeNull();
  });

  it('returns null when the token carries no email', async () => {
    const token = await sign({ userId: 'u1' });
    await expect(readVerifiedTokenEmail(token, SECRET)).resolves.toBeNull();
  });

  it('returns null when the email is not a string', async () => {
    const token = await sign({ email: 42 });
    await expect(readVerifiedTokenEmail(token, SECRET)).resolves.toBeNull();
  });

  it('returns null for a string that is not a jwt', async () => {
    await expect(
      readVerifiedTokenEmail('not-a-token', SECRET),
    ).resolves.toBeNull();
  });
});

describe('appendErrorParam', () => {
  it.each([
    ['/', '/?error=EMAIL_ALREADY_VERIFIED'],
    ['/done?step=2', '/done?step=2&error=EMAIL_ALREADY_VERIFIED'],
    ['/done#top', '/done?error=EMAIL_ALREADY_VERIFIED#top'],
    [
      'http://localhost:8081/verified',
      'http://localhost:8081/verified?error=EMAIL_ALREADY_VERIFIED',
    ],
  ])('appends the error to %s', (callbackURL, expected) => {
    expect(appendErrorParam(callbackURL, 'EMAIL_ALREADY_VERIFIED')).toBe(
      expected,
    );
  });
});
