import { SignJWT } from 'jose';
import {
  appendErrorParam,
  readTokenEmail,
} from './verification-link.helper.js';

const KEY = new TextEncoder().encode('unit-test-key-of-at-least-32-bytes!!');

function sign(payload: Record<string, unknown>): Promise<string> {
  return new SignJWT(payload).setProtectedHeader({ alg: 'HS256' }).sign(KEY);
}

describe('readTokenEmail', () => {
  it('reads the email of the token in lower case', async () => {
    expect(readTokenEmail(await sign({ email: 'Ada@Example.test' }))).toBe(
      'ada@example.test',
    );
  });

  it('returns null when the token carries no email', async () => {
    expect(readTokenEmail(await sign({ userId: 'u1' }))).toBeNull();
  });

  it('returns null when the email is not a string', async () => {
    expect(readTokenEmail(await sign({ email: 42 }))).toBeNull();
  });

  it('returns null for a string that is not a jwt', () => {
    expect(readTokenEmail('not-a-token')).toBeNull();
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
