export const AUTH = Symbol('AUTH');

export const AUTH_BASE_PATH = '/api/auth';

// Express 5 wildcard syntax: every path under the base path.
export const AUTH_ROUTES = `${AUTH_BASE_PATH}/{*splat}`;

// Better Auth matches it relative to AUTH_BASE_PATH: /sign-in/email, /sign-in/social.
export const SIGN_IN_PATHS = '/sign-in/*';

// Sign-in requests allowed per client IP, successful or not, within the
// window (seconds). The next one gets a 429.
export const SIGN_IN_RATE_LIMIT = { window: 60, max: 5 };

// Written by the API from the socket address; Better Auth reads the client
// IP from it.
export const CLIENT_IP_HEADER = 'x-area-client-ip';
