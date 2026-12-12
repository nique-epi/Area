import { readAuthSecret } from '@/auth/services/helpers/auth-secret.helper.ts';

describe('readAuthSecret', () => {
  it('gives back a secret of 32 characters', () => {
    const secret = 'a'.repeat(32);
    expect(readAuthSecret(secret)).toBe(secret);
  });

  it.each([
    ['no secret', undefined],
    ['an empty secret', ''],
    ['31 characters', 'a'.repeat(31)],
  ])('refuses %s', (_label, value) => {
    expect(() => readAuthSecret(value)).toThrow(/BETTER_AUTH_SECRET/);
  });
});
