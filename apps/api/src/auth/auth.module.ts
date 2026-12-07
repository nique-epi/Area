import { Global, Module } from '@nestjs/common';
import { PrismaService } from '../database/index.js';
import { MailModule, MailService } from '../mail/index.js';
import { AUTH } from './constants/auth.constants.js';
import { createAuth } from './services/helpers/auth.helper.js';

@Global()
@Module({
  imports: [MailModule],
  providers: [
    {
      provide: AUTH,
      inject: [PrismaService, MailService],
      useFactory: async (prisma: PrismaService, mail: MailService) => {
        const auth = createAuth(prisma, mail);
        // Fails the boot on an invalid config (missing secret in production).
        await auth.$context;
        return auth;
      },
    },
  ],
  exports: [AUTH],
})
export class AuthModule {}
