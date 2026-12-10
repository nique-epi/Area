import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { APIError, createAuthMiddleware } from 'better-auth/api';
import { openAPI } from 'better-auth/plugins';
import type { PrismaService } from '@/database/index.ts';
import type { MailService } from '@/mail/index.ts';
import {
  AUTH_BASE_PATH,
  CLIENT_IP_HEADER,
  SIGN_IN_PATHS,
  SIGN_IN_RATE_LIMIT,
  USED_VERIFICATION_LINK_ERROR,
  VERIFICATION_LINK_TTL_SECONDS,
  VERIFY_EMAIL_PATH,
} from '@/auth/constants/auth.constants.ts';
import {
  appendErrorParam,
  readVerifiedTokenEmail,
} from '@/auth/services/helpers/verification-link.helper.ts';

type VerifyEmailQuery = { token?: string; callbackURL?: string } | undefined;

// The verification token is a stateless JWT: Better Auth accepts it again
// once the email is verified. A verified email means the link was used, so
// it is refused the way Better Auth refuses an invalid link.
const rejectUsedVerificationLink = createAuthMiddleware(async (ctx) => {
  if (ctx.path !== VERIFY_EMAIL_PATH) return;
  const query = ctx.query as VerifyEmailQuery;
  const email = query?.token
    ? await readVerifiedTokenEmail(query.token, ctx.context.secret)
    : null;
  if (!email) return;
  const found = await ctx.context.internalAdapter.findUserByEmail(email);
  if (!found?.user.emailVerified) return;
  const callbackURL = query?.callbackURL;
  if (
    callbackURL &&
    ctx.context.isTrustedOrigin(callbackURL, { allowRelativePaths: true })
  ) {
    throw ctx.redirect(
      appendErrorParam(callbackURL, USED_VERIFICATION_LINK_ERROR.code),
    );
  }
  throw new APIError('UNAUTHORIZED', USED_VERIFICATION_LINK_ERROR);
});

export function createAuth(prisma: PrismaService, mail: MailService) {
  return betterAuth({
    database: prismaAdapter(prisma, { provider: 'postgresql' }),
    secret: process.env.BETTER_AUTH_SECRET,
    baseURL: process.env.BETTER_AUTH_URL,
    basePath: AUTH_BASE_PATH,
    emailAndPassword: { enabled: true, requireEmailVerification: true },
    emailVerification: {
      sendOnSignUp: true,
      expiresIn: VERIFICATION_LINK_TTL_SECONDS,
      sendVerificationEmail: ({ user, url }) =>
        mail.sendVerificationLink(user.email, url),
    },
    // On in every environment: Better Auth enables it in production only.
    rateLimit: {
      enabled: true,
      customRules: { [SIGN_IN_PATHS]: SIGN_IN_RATE_LIMIT },
    },
    advanced: {
      ipAddress: { ipAddressHeaders: [CLIENT_IP_HEADER] },
      // A long-lived server: the email is sent after the response, so sign-up
      // does not wait for the SMTP relay. Better Auth logs a failed send.
      backgroundTasks: { handler: (task) => void task },
    },
    hooks: { before: rejectUsedVerificationLink },
    // Describes the routes for /docs; its own Scalar page would be a second,
    // partial reference.
    plugins: [openAPI({ disableDefaultReference: true })],
  });
}

export type Auth = ReturnType<typeof createAuth>;
