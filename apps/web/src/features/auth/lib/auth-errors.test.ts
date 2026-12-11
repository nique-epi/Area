import { describe, expect, test } from 'vitest';
import {
  authErrorFromCode,
  authErrorOf,
  fieldOf,
} from '@/features/auth/lib/auth-errors';

describe('authErrorOf', () => {
  test('reads the Better Auth error code of the response', () => {
    expect(
      authErrorOf({ status: 403, data: { code: 'EMAIL_NOT_VERIFIED' } }),
    ).toBe('EMAIL_NOT_VERIFIED');
  });

  test('reports the rate limit from the status, whose body has no code', () => {
    expect(authErrorOf({ status: 429, data: { message: 'Too many' } })).toBe(
      'TOO_MANY_REQUESTS',
    );
  });

  test.each([
    ['an unknown code', { code: 'SOMETHING_NEW' }],
    ['no code', { message: 'Bad request' }],
    ['an empty body', undefined],
    ['a text body', 'Internal Server Error'],
  ])('falls back to UNKNOWN for %s', (_case, data) => {
    expect(authErrorOf({ status: 400, data })).toBe('UNKNOWN');
  });
});

describe('authErrorFromCode', () => {
  test('returns no error when the link carries none', () => {
    expect(authErrorFromCode(null)).toBeNull();
  });

  test('keeps a known code and maps any other one to UNKNOWN', () => {
    expect(authErrorFromCode('TOKEN_EXPIRED')).toBe('TOKEN_EXPIRED');
    expect(authErrorFromCode('<script>')).toBe('UNKNOWN');
  });
});

describe('fieldOf', () => {
  test.each([
    ['INVALID_EMAIL', 'email'],
    ['PASSWORD_TOO_SHORT', 'password'],
    ['PASSWORD_TOO_LONG', 'password'],
    ['INVALID_EMAIL_OR_PASSWORD', null],
  ] as const)('places %s on %s', (error, field) => {
    expect(fieldOf(error)).toBe(field);
  });
});
