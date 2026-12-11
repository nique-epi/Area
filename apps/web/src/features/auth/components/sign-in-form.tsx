'use client';

import { useTranslations } from 'next-intl';
import type { FormEvent } from 'react';
import { Button } from '@/components/button';
import { PasswordField } from '@/components/password-field';
import { TextField } from '@/components/text-field';
import { TextLink } from '@/components/text-link';
import {
  AuthErrorNotice,
  useFieldError,
} from '@/features/auth/components/auth-error-notice';
import { AuthHeading } from '@/features/auth/components/auth-heading';
import { WITH_SESSION_COOKIE } from '@/features/auth/lib/session';
import { useAuthRequest } from '@/features/auth/lib/use-auth-request';
import { useRouter } from '@/i18n/navigation';
import { signInEmail } from '@/lib/api-client';
import { DASHBOARD_PATH, SIGN_UP_PATH, VERIFY_EMAIL_PATH } from '@/lib/routes';

export function SignInForm() {
  const t = useTranslations('SignIn');
  const tAuth = useTranslations('Auth');
  const router = useRouter();
  const { error, isPending, run } = useAuthRequest();
  const fieldError = useFieldError(error);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const response = await run(() =>
      signInEmail(
        {
          email: String(form.get('email')),
          password: String(form.get('password')),
        },
        WITH_SESSION_COOKIE,
      ),
    );
    if (response) router.replace(DASHBOARD_PATH);
  }

  return (
    <form onSubmit={submit} className="grid gap-4">
      <AuthHeading title={t('title')} subtitle={t('subtitle')} />
      <TextField
        label={tAuth('email')}
        name="email"
        type="email"
        autoComplete="email"
        required
        error={fieldError('email')}
      />
      <PasswordField
        label={tAuth('password')}
        name="password"
        autoComplete="current-password"
        required
        error={fieldError('password')}
      />
      <AuthErrorNotice error={error} />
      {error === 'EMAIL_NOT_VERIFIED' ? (
        <TextLink href={VERIFY_EMAIL_PATH}>{t('resendLink')}</TextLink>
      ) : null}
      <Button type="submit" isPending={isPending}>
        {t('submit')}
      </Button>
      <p className="text-muted-foreground text-sm">
        {t('noAccount')} <TextLink href={SIGN_UP_PATH}>{t('signUp')}</TextLink>
      </p>
    </form>
  );
}
