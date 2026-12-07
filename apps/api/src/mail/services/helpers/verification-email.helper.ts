import { VERIFICATION_EMAIL_SUBJECT } from '@/mail/constants/mail.constants.ts';

export type VerificationEmail = {
  subject: string;
  text: string;
  html: string;
};

const HTML_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => HTML_ESCAPES[char]);
}

export function buildVerificationEmail(url: string): VerificationEmail {
  return {
    subject: VERIFICATION_EMAIL_SUBJECT,
    text: `Welcome to AREA.\n\nConfirm your email address by opening this link:\n${url}\n\nIf you did not create an account, ignore this email.`,
    html: `<p>Welcome to AREA.</p><p><a href="${escapeHtml(url)}">Confirm your email address</a></p><p>If you did not create an account, ignore this email.</p>`,
  };
}
