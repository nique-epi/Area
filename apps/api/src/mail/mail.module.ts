import { Module } from '@nestjs/common';
import { SmtpClient } from './clients/smtp.client.ts';
import { MailService } from './services/mail.service.ts';

@Module({
  providers: [MailService, SmtpClient],
  exports: [MailService],
})
export class MailModule {}
