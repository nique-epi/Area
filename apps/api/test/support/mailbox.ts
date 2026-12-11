import { inject } from 'vitest';

const VERIFICATION_URL = /https?:\/\/\S+\/verify-email\?\S+/;
const DELIVERY_TIMEOUT_MS = 5_000;
const DELIVERY_POLL_MS = 50;

type MailpitSearch = { messages: { ID: string }[] };
type MailpitMessage = { Subject: string; Text: string; HTML: string };

export type ReceivedEmail = { subject: string; text: string; html: string };

export class MailboxError extends Error {
  override name = 'MailboxError';
}

async function readMailpit<T>(path: string): Promise<T> {
  const response = await fetch(`${inject('mailpitUrl')}${path}`);
  if (!response.ok) {
    throw new MailboxError(`Mailpit answered ${response.status} on ${path}`);
  }
  return (await response.json()) as T;
}

/** Waits for the latest email the SMTP server received for an address. */
export async function lastEmailTo(to: string): Promise<ReceivedEmail> {
  const query = encodeURIComponent(`to:"${to}"`);
  return vi.waitFor(
    async () => {
      const { messages } = await readMailpit<MailpitSearch>(
        `/api/v1/search?query=${query}`,
      );
      if (messages.length === 0) {
        throw new MailboxError(`no email received for ${to}`);
      }
      const message = await readMailpit<MailpitMessage>(
        `/api/v1/message/${messages[0].ID}`,
      );
      return {
        subject: message.Subject,
        text: message.Text,
        html: message.HTML,
      };
    },
    { timeout: DELIVERY_TIMEOUT_MS, interval: DELIVERY_POLL_MS },
  );
}

/** Reads the path of the verification link emailed to an address. */
export async function verificationPath(to: string): Promise<string> {
  const { text } = await lastEmailTo(to);
  const url = VERIFICATION_URL.exec(text)?.[0];
  if (!url) {
    throw new MailboxError(`no verification link in the email to ${to}`);
  }
  const { pathname, search } = new URL(url);
  return `${pathname}${search}`;
}
