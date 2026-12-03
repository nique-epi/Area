import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import type { PrismaClient } from '../../generated/prisma/client.js';

export const AUTH = Symbol('AUTH');

export const AUTH_BASE_PATH = '/api/auth';

// Express 5 wildcard syntax: every path under the base path.
export const AUTH_ROUTES = `${AUTH_BASE_PATH}/{*splat}`;

export function createAuth(prisma: PrismaClient) {
  return betterAuth({
    database: prismaAdapter(prisma, { provider: 'postgresql' }),
    secret: process.env.BETTER_AUTH_SECRET,
    baseURL: process.env.BETTER_AUTH_URL,
    basePath: AUTH_BASE_PATH,
    emailAndPassword: { enabled: true },
  });
}

export type Auth = ReturnType<typeof createAuth>;
