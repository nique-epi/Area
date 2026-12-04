export const AUTH = Symbol('AUTH');

export const AUTH_BASE_PATH = '/api/auth';

// Express 5 wildcard syntax: every path under the base path.
export const AUTH_ROUTES = `${AUTH_BASE_PATH}/{*splat}`;
