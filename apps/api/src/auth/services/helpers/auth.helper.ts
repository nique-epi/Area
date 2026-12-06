import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import type { PrismaService } from '../../../database/index.js';
import {
  AUTH_BASE_PATH,
  CLIENT_IP_HEADER,
  SIGN_IN_PATHS,
  SIGN_IN_RATE_LIMIT,
} from '../../constants/auth.constants.js';

export function createAuth(prisma: PrismaService) {
  return betterAuth({
    database: prismaAdapter(prisma, { provider: 'postgresql' }),
    secret: process.env.BETTER_AUTH_SECRET,
    baseURL: process.env.BETTER_AUTH_URL,
    basePath: AUTH_BASE_PATH,
    emailAndPassword: { enabled: true },
    // On in every environment: Better Auth enables it in production only.
    rateLimit: {
      enabled: true,
      customRules: { [SIGN_IN_PATHS]: SIGN_IN_RATE_LIMIT },
    },
    advanced: { ipAddress: { ipAddressHeaders: [CLIENT_IP_HEADER] } },
  });
}

export type Auth = ReturnType<typeof createAuth>;
