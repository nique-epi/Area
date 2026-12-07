import type { MailMessage } from '../../src/mail/clients/smtp.client.ts';

const VERIFICATION_URL = /https?:\/\/\S+\/verify-email\?\S+/;

// Stands in for the SMTP relay: the tests read the sent emails here.
export class SmtpCapture {
  readonly sent: MailMessage[] = [];

  send(message: MailMessage): Promise<void> {
    this.sent.push(message);
    return Promise.resolve();
  }

  close(): void {}

  // The email leaves after the response, so this waits for it.
  async lastTo(to: string): Promise<MailMessage> {
    return vi.waitFor(() => {
      const message = this.sent.findLast((sent) => sent.to === to);
      if (!message) throw new Error(`no email sent to ${to}`);
      return message;
    });
  }

  async verificationPath(to: string): Promise<string> {
    const { text } = await this.lastTo(to);
    const url = VERIFICATION_URL.exec(text)?.[0];
    if (!url) throw new Error(`no verification link in the email to ${to}`);
    const { pathname, search } = new URL(url);
    return `${pathname}${search}`;
  }
}
