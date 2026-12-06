import { Injectable, type OnModuleDestroy } from '@nestjs/common';
import { createTransport, type Transporter } from 'nodemailer';
import {
  DEFAULT_SMTP_PORT,
  IMPLICIT_TLS_SMTP_PORT,
} from '../constants/mail.constants.js';

export type MailMessage = {
  to: string;
  subject: string;
  text: string;
  html: string;
};

@Injectable()
export class SmtpClient implements OnModuleDestroy {
  private readonly transporter: Transporter;
  private readonly from: string;

  constructor() {
    const host = process.env.SMTP_HOST;
    const from = process.env.MAIL_FROM;
    if (!host || !from) {
      throw new Error('SMTP_HOST and MAIL_FROM must be set to send emails');
    }
    const port = Number(process.env.SMTP_PORT ?? DEFAULT_SMTP_PORT);
    const user = process.env.SMTP_USER;
    this.transporter = createTransport({
      host,
      port,
      secure: port === IMPLICIT_TLS_SMTP_PORT,
      auth: user ? { user, pass: process.env.SMTP_PASSWORD } : undefined,
    });
    this.from = from;
  }

  async send(message: MailMessage): Promise<void> {
    await this.transporter.sendMail({ from: this.from, ...message });
  }

  onModuleDestroy(): void {
    this.transporter.close();
  }
}
