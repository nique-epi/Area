import { Module } from '@nestjs/common';
import { SmtpClient } from '@/mail/clients/smtp.client.ts';
import { MailService } from '@/mail/services/mail.service.ts';

@Module({
  providers: [MailService, SmtpClient],
  exports: [MailService],
})
export class MailModule {}
