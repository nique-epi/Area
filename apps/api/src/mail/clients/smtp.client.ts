import { Injectable, type OnModuleDestroy } from '@nestjs/common';
import { createTransport, type Transporter } from 'nodemailer';
import {
  DEFAULT_SMTP_PORT,
  IMPLICIT_TLS_SMTP_PORT,
} from '@/mail/constants/mail.constants.ts';

export type MailMessage = {
  to: string;
  subject: string;
  text: string;
  html: string;
};

export class SmtpConfigError extends Error {
  override name = 'SmtpConfigError';
}

function readPort(value: string | undefined): number {
  if (!value) return DEFAULT_SMTP_PORT;
  const port = Number(value);
  if (!Number.isInteger(port) || port <= 0) {
    throw new SmtpConfigError(`SMTP_PORT is not a port number: "${value}"`);
  }
  return port;
}

@Injectable()
export class SmtpClient implements OnModuleDestroy {
  private readonly transporter: Transporter;
  private readonly from: string;

  constructor() {
    const host = process.env.SMTP_HOST;
    const from = process.env.MAIL_FROM;
    if (!host || !from) {
      throw new SmtpConfigError(
        'SMTP_HOST and MAIL_FROM must be set to send emails',
      );
    }
    const port = readPort(process.env.SMTP_PORT);
    const user = process.env.SMTP_USER;
    const secure = port === IMPLICIT_TLS_SMTP_PORT;
    this.transporter = createTransport({
      host,
      port,
      secure,
      // Credentials never leave before the STARTTLS upgrade.
      requireTLS: Boolean(user) && !secure,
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
