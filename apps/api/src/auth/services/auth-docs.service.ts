import { Injectable } from '@nestjs/common';
import { AuthService } from '@thallesp/nestjs-better-auth';
import type { Auth } from '@/auth/services/helpers/auth.helper.ts';
import {
  type AuthDocumentPart,
  toAuthDocumentPart,
} from '@/auth/services/helpers/auth-docs.helper.ts';

@Injectable()
export class AuthDocsService {
  constructor(private readonly authService: AuthService<Auth>) {}

  async describeRoutes(): Promise<AuthDocumentPart> {
    const generated = await this.authService.api.generateOpenAPISchema();
    return toAuthDocumentPart(generated);
  }
}
