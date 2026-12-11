'use client';

import { useLocale, useTranslations } from 'next-intl';
import { type FormEvent, useLayoutEffect, useRef, useState } from 'react';
import { Button } from '@/components/button';
import { Notice } from '@/components/notice';
import { PasswordField } from '@/components/password-field';
import { TextField } from '@/components/text-field';
import { TextLink } from '@/components/text-link';
import {
  AuthErrorNotice,
  useFieldError,
} from '@/features/auth/components/auth-error-notice';
import { AuthHeading } from '@/features/auth/components/auth-heading';
import {
  verifyEmailCallbackUrl,
  WITH_SESSION_COOKIE,
} from '@/features/auth/lib/session';
import { useAuthRequest } from '@/features/auth/lib/use-auth-request';
import { signUpWithEmailAndPassword } from '@/lib/api-client';
import { slideIn, slideOut } from '@/lib/motion';
import { SIGN_IN_PATH, VERIFY_EMAIL_PATH } from '@/lib/routes';

export function SignUpForm() {
  const t = useTranslations('SignUp');
  const tAuth = useTranslations('Auth');
  const locale = useLocale();
  const { error, isPending, run } = useAuthRequest();
  const fieldError = useFieldError(error);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const frame = useRef<HTMLDivElement>(null);
  const sentHeading = useRef<HTMLHeadingElement>(null);
  const heightBefore = useRef(0);

  useLayoutEffect(() => {
    if (!sentTo || !frame.current) return;
    frame.current.inert = false;
    sentHeading.current?.focus();
    slideIn(frame.current, heightBefore.current);
  }, [sentTo]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get('email'));
    const response = await run(() =>
      signUpWithEmailAndPassword(
        {
          name: String(form.get('name')),
          email,
          password: String(form.get('password')),
          callbackURL: verifyEmailCallbackUrl(locale),
        },
        WITH_SESSION_COOKIE,
      ),
    );
    if (!response) return;
    if (frame.current) {
      frame.current.inert = true;
      heightBefore.current = frame.current.offsetHeight;
      await slideOut(frame.current);
    }
    setSentTo(email);
  }

  return (
    <div ref={frame}>
      {sentTo ? (
        <div className="grid gap-4">
          <AuthHeading ref={sentHeading} title={t('sentTitle')} />
          <Notice tone="success">{t('sentBody', { email: sentTo })}</Notice>
          <p className="text-muted-foreground text-sm">{t('sentHint')}</p>
          <TextLink href={VERIFY_EMAIL_PATH}>{t('resendLink')}</TextLink>
          <TextLink href={SIGN_IN_PATH}>{t('signIn')}</TextLink>
        </div>
      ) : (
        <form onSubmit={submit} className="grid gap-4">
          <AuthHeading title={t('title')} subtitle={t('subtitle')} />
          <TextField
            label={tAuth('name')}
            name="name"
            autoComplete="name"
            required
          />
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
            autoComplete="new-password"
            required
            error={fieldError('password')}
          />
          <AuthErrorNotice error={error} />
          <Button type="submit" isPending={isPending}>
            {t('submit')}
          </Button>
          <p className="text-muted-foreground text-sm">
            {t('haveAccount')}{' '}
            <TextLink href={SIGN_IN_PATH}>{t('signIn')}</TextLink>
          </p>
        </form>
      )}
    </div>
  );
}
