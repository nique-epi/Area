import { Inject, Injectable } from '@nestjs/common';
import { SmtpClient } from '../clients/smtp.client.js';
import { buildVerificationEmail } from './helpers/verification-email.helper.js';

@Injectable()
export class MailService {
  // Explicit token: the injection does not rely on decorator metadata, which
  // the Vitest transform may not emit.
  constructor(@Inject(SmtpClient) private readonly smtp: SmtpClient) {}

  sendVerificationLink(to: string, url: string): Promise<void> {
    return this.smtp.send({ to, ...buildVerificationEmail(url) });
  }
}
