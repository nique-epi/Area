'use client';

import { useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { type FormEvent, useState } from 'react';
import { Button } from '@/components/button';
import { Notice } from '@/components/notice';
import { TextField } from '@/components/text-field';
import { TextLink } from '@/components/text-link';
import {
  AuthErrorNotice,
  useFieldError,
} from '@/features/auth/components/auth-error-notice';
import { AuthHeading } from '@/features/auth/components/auth-heading';
import { authErrorFromCode } from '@/features/auth/lib/auth-errors';
import {
  VERIFIED_PARAM,
  VERIFIED_VALUE,
  verifyEmailCallbackUrl,
  WITH_SESSION_COOKIE,
} from '@/features/auth/lib/session';
import { useAuthRequest } from '@/features/auth/lib/use-auth-request';
import { sendVerificationEmail } from '@/lib/api-client';
import { SIGN_IN_PATH } from '@/lib/routes';

const ERROR_PARAM = 'error';

export function VerifyEmailPanel() {
  const t = useTranslations('VerifyEmail');
  const tAuth = useTranslations('Auth');
  const locale = useLocale();
  const params = useSearchParams();
  const linkError = authErrorFromCode(params.get(ERROR_PARAM));
  const isConfirmed =
    params.get(VERIFIED_PARAM) === VERIFIED_VALUE &&
    (!linkError || linkError === 'EMAIL_ALREADY_VERIFIED');
  const { error, isPending, run } = useAuthRequest(linkError);
  const fieldError = useFieldError(error);
  const [isResent, setIsResent] = useState(false);

  async function resend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const response = await run(() =>
      sendVerificationEmail(
        {
          email: String(form.get('email')),
          callbackURL: verifyEmailCallbackUrl(locale),
        },
        WITH_SESSION_COOKIE,
      ),
    );
    setIsResent(response !== null);
  }

  if (isConfirmed) {
    return (
      <div className="grid gap-4">
        <AuthHeading title={t('confirmedTitle')} />
        <Notice tone="success">{t('confirmedBody')}</Notice>
        <TextLink href={SIGN_IN_PATH}>{t('signIn')}</TextLink>
      </div>
    );
  }

  return (
    <form onSubmit={resend} className="grid gap-4">
      <AuthHeading
        title={linkError ? t('failedTitle') : t('requestTitle')}
        subtitle={t('resendBody')}
      />
      <AuthErrorNotice error={error} />
      {isResent ? <Notice tone="success">{t('resent')}</Notice> : null}
      <TextField
        label={tAuth('email')}
        name="email"
        type="email"
        autoComplete="email"
        required
        error={fieldError('email')}
      />
      <Button type="submit" isPending={isPending}>
        {t('resend')}
      </Button>
      <TextLink href={SIGN_IN_PATH}>{t('signIn')}</TextLink>
    </form>
  );
}
