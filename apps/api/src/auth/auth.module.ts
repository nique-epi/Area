import { Global, Module } from '@nestjs/common';
import { PrismaService } from '../database/index.js';
import { AUTH } from './constants/auth.constants.js';
import { createAuth } from './services/helpers/auth.helper.js';

@Global()
@Module({
  providers: [
    {
      provide: AUTH,
      inject: [PrismaService],
      useFactory: async (prisma: PrismaService) => {
        const auth = createAuth(prisma);
        // Fails the boot on an invalid config (missing secret in production).
        await auth.$context;
        return auth;
      },
    },
  ],
  exports: [AUTH],
})
export class AuthModule {}
