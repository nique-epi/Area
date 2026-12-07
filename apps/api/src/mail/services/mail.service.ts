import { Injectable } from '@nestjs/common';
import { SmtpClient } from '../clients/smtp.client.ts';
import { buildVerificationEmail } from './helpers/verification-email.helper.ts';

@Injectable()
export class MailService {
  constructor(private readonly smtp: SmtpClient) {}

  sendVerificationLink(to: string, url: string): Promise<void> {
    return this.smtp.send({ to, ...buildVerificationEmail(url) });
  }
}
