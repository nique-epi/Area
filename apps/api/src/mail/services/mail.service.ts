import { Injectable } from '@nestjs/common';
import { SmtpClient } from '@/mail/clients/smtp.client.ts';
import { buildVerificationEmail } from '@/mail/services/helpers/verification-email.helper.ts';

@Injectable()
export class MailService {
  constructor(private readonly smtp: SmtpClient) {}

  sendVerificationLink(to: string, url: string): Promise<void> {
    return this.smtp.send({ to, ...buildVerificationEmail(url) });
  }
}
