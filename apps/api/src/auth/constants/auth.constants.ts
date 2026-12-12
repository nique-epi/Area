export const AUTH_BASE_PATH = '/api/auth';

// Tag of every Better Auth route in /docs; orval writes them to endpoints/auth/.
export const AUTH_DOCS_TAG = 'auth';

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

export const SESSION_COOKIE_NAME = 'better-auth.session_token';

// Path of Better Auth's route, relative to AUTH_BASE_PATH, as hooks see it.
export const LINK_SOCIAL_PATH = '/link-social';

// Services are plugged in with link-social only: nobody signs in to AREA
// through a provider.
export const DISABLED_AUTH_PATHS = ['/sign-in/social'];

export const DISCORD_API_URL = 'https://discord.com/api';
export const DISCORD_AUTHORIZATION_URL = 'https://discord.com/oauth2/authorize';
export const DISCORD_TOKEN_URL = 'https://discord.com/api/oauth2/token';

// The secret signs the sessions and is the key of the stored service tokens.
// Better Auth asks for 32 characters at least, as openssl rand -base64 32 writes.
export const AUTH_SECRET_MIN_LENGTH = 32;

export const MISSING_AUTH_SECRET_MESSAGE = `BETTER_AUTH_SECRET must hold at least ${AUTH_SECRET_MIN_LENGTH} characters: it signs the sessions and encrypts the service tokens (openssl rand -base64 32)`;
