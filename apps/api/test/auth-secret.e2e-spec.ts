import { createAuthTestApp } from '@test/test-helpers/auth-app.test-helper.ts';

describe('booting without BETTER_AUTH_SECRET (e2e)', () => {
  const secret = process.env.BETTER_AUTH_SECRET;

  afterEach(() => {
    process.env.BETTER_AUTH_SECRET = secret;
  });

  it.each([
    ['no secret', undefined],
    ['a short secret', 'too-short'],
  ])('refuses to start with %s', async (_label, value) => {
    if (value === undefined) delete process.env.BETTER_AUTH_SECRET;
    else process.env.BETTER_AUTH_SECRET = value;

    await expect(createAuthTestApp()).rejects.toThrow(/BETTER_AUTH_SECRET/);
  });
});
