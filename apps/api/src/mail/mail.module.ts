import { Module } from '@nestjs/common';
import { SmtpClient } from './clients/smtp.client.js';
import { MailService } from './services/mail.service.js';

@Module({
  providers: [MailService, SmtpClient],
  exports: [MailService],
})
export class MailModule {}
