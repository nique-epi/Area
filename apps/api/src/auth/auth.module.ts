import { Module } from '@nestjs/common';
import { AuthModule as BetterAuthModule } from '@thallesp/nestjs-better-auth';
import { ConnectionsModule, ConnectionsService } from '@/connections/index.ts';
import { PrismaService } from '@/database/index.ts';
import { MailModule, MailService } from '@/mail/index.ts';
import { AuthDocsService } from '@/auth/services/auth-docs.service.ts';
import { createAuth } from '@/auth/services/helpers/auth.helper.ts';
import { forwardClientIp } from '@/auth/services/helpers/client-ip.helper.ts';

// The library mounts Better Auth on its basePath, re-adds the body parsers
// for every other route, and registers a global guard: every route needs a
// session unless it is marked @AllowAnonymous(). The app must be created with
// `bodyParser: false`.
// Better Auth's routes keep the library's RPC-style paths (/sign-in/email,
// /sign-out): a recorded deviation from the REST rule, which covers only our
// controllers.
@Module({
  imports: [
    BetterAuthModule.forRootAsync({
      imports: [MailModule, ConnectionsModule],
      inject: [PrismaService, MailService, ConnectionsService],
      useFactory: async (
        prisma: PrismaService,
        mail: MailService,
        connections: ConnectionsService,
      ) => {
        const auth = createAuth(prisma, mail, connections);
        // Fails the boot on an invalid config (missing secret in production).
        await auth.$context;
        return {
          auth,
          middleware: forwardClientIp,
          disableTrustedOriginsCors: true,
        };
      },
    }),
  ],
  providers: [AuthDocsService],
  exports: [BetterAuthModule, AuthDocsService],
})
export class AuthModule {}
