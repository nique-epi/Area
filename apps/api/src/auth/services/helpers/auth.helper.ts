import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import {
  addOAuthServerContext,
  APIError,
  createAuthMiddleware,
  getOAuthState,
} from 'better-auth/api';
import { openAPI } from 'better-auth/plugins';
import { genericOAuth } from 'better-auth/plugins/generic-oauth';
import {
  type ConnectionsService,
  OAUTH_SERVICE_CONTEXT_KEY,
  resolveLinkRequest,
  UNKNOWN_OAUTH_SERVICE_ERROR,
} from '@/connections/index.ts';
import type { PrismaService } from '@/database/index.ts';
import type { MailService } from '@/mail/index.ts';
import {
  AUTH_BASE_PATH,
  CLIENT_IP_HEADER,
  DISABLED_AUTH_PATHS,
  LINK_SOCIAL_PATH,
  SIGN_IN_PATHS,
  SIGN_IN_RATE_LIMIT,
  USED_VERIFICATION_LINK_ERROR,
  VERIFICATION_LINK_TTL_SECONDS,
  VERIFY_EMAIL_PATH,
} from '@/auth/constants/auth.constants.ts';
import { readAuthSecret } from '@/auth/services/helpers/auth-secret.helper.ts';
import { discordProvider } from '@/auth/services/helpers/discord-provider.helper.ts';
import {
  appendErrorParam,
  readVerifiedTokenEmail,
} from '@/auth/services/helpers/verification-link.helper.ts';

type HookContext = Parameters<Parameters<typeof createAuthMiddleware>[0]>[0];
type VerifyEmailQuery = { token?: string; callbackURL?: string } | undefined;
type LinkSocialBody = {
  provider?: unknown;
  additionalData?: Record<string, unknown>;
};

// The verification token is a stateless JWT: Better Auth accepts it again
// once the email is verified. A verified email means the link was used, so
// it is refused the way Better Auth refuses an invalid link.
async function rejectUsedVerificationLink(ctx: HookContext) {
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
}

// The client names the service; the server picks what the provider is asked
// for, and keeps the service id in the state, out of the client's reach.
async function pinLinkedService(ctx: HookContext) {
  const body = ctx.body as LinkSocialBody;
  const serviceId = body.additionalData?.[OAUTH_SERVICE_CONTEXT_KEY];
  const settings = resolveLinkRequest(serviceId, body.provider);
  if (!settings) {
    throw new APIError('BAD_REQUEST', UNKNOWN_OAUTH_SERVICE_ERROR);
  }
  await addOAuthServerContext({ [OAUTH_SERVICE_CONTEXT_KEY]: serviceId });
  return {
    context: {
      body: {
        ...body,
        scopes: settings.scopes,
        additionalParams: settings.authorizationParams,
      },
    },
  };
}

const beforeHooks = createAuthMiddleware(async (ctx) => {
  if (ctx.path === VERIFY_EMAIL_PATH) return rejectUsedVerificationLink(ctx);
  if (ctx.path === LINK_SOCIAL_PATH) return pinLinkedService(ctx);
});

export function createAuth(
  prisma: PrismaService,
  mail: MailService,
  connections: ConnectionsService,
) {
  // Runs inside the OAuth callback, where the state carries the service id
  // pinned by pinLinkedService. A token refresh has no OAuth state: skipped.
  const recordConnection = async (account: { id: string; userId: string }) => {
    const state = await getOAuthState();
    const serviceId = state?.serverContext?.[OAUTH_SERVICE_CONTEXT_KEY];
    if (!state?.link || typeof serviceId !== 'string') return;
    await connections.connect(account.userId, serviceId, account.id);
  };

  return betterAuth({
    database: prismaAdapter(prisma, { provider: 'postgresql' }),
    secret: readAuthSecret(process.env.BETTER_AUTH_SECRET),
    baseURL: process.env.BETTER_AUTH_URL,
    basePath: AUTH_BASE_PATH,
    disabledPaths: DISABLED_AUTH_PATHS,
    trustedOrigins: process.env.WEB_CLIENT_URL
      ? [process.env.WEB_CLIENT_URL]
      : [],
    emailAndPassword: { enabled: true, requireEmailVerification: true },
    emailVerification: {
      sendOnSignUp: true,
      expiresIn: VERIFICATION_LINK_TTL_SECONDS,
      sendVerificationEmail: ({ user, url }) =>
        mail.sendVerificationLink(user.email, url),
    },
    socialProviders: {
      github: {
        clientId: process.env.GITHUB_CLIENT_ID ?? '',
        clientSecret: process.env.GITHUB_CLIENT_SECRET ?? '',
        disableSignUp: true,
      },
      google: {
        clientId: process.env.GOOGLE_CLIENT_ID ?? '',
        clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? '',
        accessType: 'offline',
        prompt: 'consent',
        disableSignUp: true,
      },
    },
    plugins: [
      genericOAuth({ config: [discordProvider()] }),
      // Describes the routes for /docs; its own Scalar page would be a second,
      // partial reference.
      openAPI({ disableDefaultReference: true }),
    ],
    account: {
      // XChaCha20-Poly1305 with a key derived from the secret: the access and
      // refresh tokens are ciphertext in the database, clear once Better Auth
      // reads them back. The id token is not covered (see SEC-CRYPTO.md).
      encryptOAuthTokens: true,
      accountLinking: {
        enabled: true,
        // The session proves who links, and nobody signs in through a
        // provider: its email may differ from the account's or be unverified.
        allowDifferentEmails: true,
        trustedProviders: ['github', 'discord', 'google'],
      },
    },
    databaseHooks: {
      account: {
        create: { after: recordConnection },
        update: { after: recordConnection },
      },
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
    hooks: { before: beforeHooks },
  });
}

export type Auth = ReturnType<typeof createAuth>;
