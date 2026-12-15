import type { Reply } from '@/__tests__/support/api-server';

const NOW = '2026-12-08T10:00:00.000Z';

export const LEA = {
  id: 'user-lea',
  name: 'Léa',
  email: 'lea@example.test',
  emailVerified: true,
  image: null,
  createdAt: NOW,
  updatedAt: NOW,
};

export const noSession: Reply = { status: 200, body: null };

export const leaSession: Reply = {
  status: 200,
  body: {
    session: {
      id: 'session-lea',
      userId: LEA.id,
      token: 'session-token',
      expiresAt: '2026-12-15T10:00:00.000Z',
      createdAt: NOW,
      updatedAt: NOW,
    },
    user: LEA,
  },
};

export const signedIn: Reply = {
  status: 200,
  body: { redirect: false, token: 'session-token', user: LEA },
};

export const signedUp: Reply = {
  status: 200,
  body: { token: null, user: { ...LEA, emailVerified: false } },
};

export const emailNotVerified: Reply = {
  status: 403,
  body: { code: 'EMAIL_NOT_VERIFIED', message: 'Email not verified' },
};

export const invalidCredentials: Reply = {
  status: 401,
  body: {
    code: 'INVALID_EMAIL_OR_PASSWORD',
    message: 'Invalid email or password',
  },
};

export const tooManyRequests: Reply = {
  status: 429,
  body: { message: 'Too many requests. Please try again later.' },
};

export const internalServerError: Reply = { status: 500 };
