export const AUTH_BASE_PATH = '/api/auth';

// Better Auth matches it relative to AUTH_BASE_PATH: /sign-in/email, /sign-in/social.
export const SIGN_IN_PATHS = '/sign-in/*';

// Sign-in requests allowed per client IP, successful or not, within the
// window (seconds). The next one gets a 429.
export const SIGN_IN_RATE_LIMIT = { window: 60, max: 5 };

// Written by the API from the socket address; Better Auth reads the client
// IP from it.
export const CLIENT_IP_HEADER = 'x-area-client-ip';

// Path of Better Auth's route, relative to AUTH_BASE_PATH, as hooks see it.
export const VERIFY_EMAIL_PATH = '/verify-email';

export const VERIFICATION_LINK_TTL_SECONDS = 60 * 60;

export const USED_VERIFICATION_LINK_ERROR = {
  code: 'EMAIL_ALREADY_VERIFIED',
  message: 'This verification link was already used',
};

// Better Auth's session cookie. When BETTER_AUTH_URL is https, Better Auth
// prefixes it with __Secure-.
export const SESSION_COOKIE_NAME = 'better-auth.session_token';
