export const AUTH = Symbol('AUTH');

export const AUTH_BASE_PATH = '/api/auth';

// Express 5 wildcard syntax: every path under the base path.
export const AUTH_ROUTES = `${AUTH_BASE_PATH}/{*splat}`;

// Path of Better Auth's route, relative to AUTH_BASE_PATH, as hooks see it.
export const VERIFY_EMAIL_PATH = '/verify-email';

export const VERIFICATION_LINK_TTL_SECONDS = 60 * 60;

export const USED_VERIFICATION_LINK_ERROR = {
  code: 'EMAIL_ALREADY_VERIFIED',
  message: 'This verification link was already used',
};
