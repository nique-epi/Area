import { symmetricEncrypt } from 'better-auth/crypto';
import { isEncryptedOAuthToken } from '@/auth/services/helpers/oauth-token.helper.ts';

describe('isEncryptedOAuthToken', () => {
  it.each([
    [
      'a GitHub access token',
      'gho_16C7e42F292c6912E7710c838347Ae178B4a',
      false,
    ],
    ['a Discord access token', 'MTU4MDYxNzA0NDQ1NjE4Mjc4NA.abc', false],
    ['hex of odd length', 'a1b2c', false],
    ['a versioned envelope', '$ba$1$a1b2c3d4', true],
    ['an empty string', '', false],
  ])('%s → %s', (_label, token, expected) => {
    expect(isEncryptedOAuthToken(token)).toBe(expected);
  });

  it('recognises what Better Auth writes', async () => {
    const sealed = await symmetricEncrypt({
      key: 'a'.repeat(32),
      data: 'gho_abc',
    });
    expect(isEncryptedOAuthToken(sealed)).toBe(true);
  });
});
