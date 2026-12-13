'use client';

import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { BrandMark } from '@/components/brand-mark';
import { Button } from '@/components/button';
import { LocaleSwitcher } from '@/components/locale-switcher';
import { AuthErrorNotice } from '@/features/auth/components/auth-error-notice';
import { useAuthRequest } from '@/features/auth/lib/use-auth-request';
import { useSignedInUser } from '@/features/auth/lib/use-signed-in-user';
import { useRouter } from '@/i18n/navigation';
import { signOut, type User } from '@/lib/api-client';
import { SIGN_IN_PATH } from '@/lib/routes';

export function SignedInShell({
  children,
}: {
  children: (user: User) => ReactNode;
}) {
  const t = useTranslations('Session');
  const tMetadata = useTranslations('Metadata');
  const router = useRouter();
  const { user, error: sessionError, retry } = useSignedInUser();
  const { error, isPending, run } = useAuthRequest();

  async function leave() {
    if (await run((options) => signOut({}, options))) {
      router.replace(SIGN_IN_PATH);
    }
  }

  return (
    <div className="min-h-dvh bg-coconut">
      <header className="flex flex-wrap items-center justify-between gap-4 border-input/30 border-b bg-background px-6 py-4 md:px-12">
        <span className="flex items-center gap-2 font-semibold">
          <BrandMark className="bg-primary" />
          {tMetadata('title')}
        </span>
        <div className="flex items-center gap-6">
          <LocaleSwitcher />
          {user ? (
            <Button variant="outline" onClick={leave} isPending={isPending}>
              {t('signOut')}
            </Button>
          ) : null}
        </div>
      </header>
      <main className="mx-auto grid max-w-3xl gap-4 px-6 py-10 md:px-12">
        {!user && !sessionError ? (
          <p role="status" className="text-muted-foreground">
            {t('loading')}
          </p>
        ) : null}
        <AuthErrorNotice error={sessionError ?? error} />
        {sessionError ? (
          <Button
            variant="outline"
            className="justify-self-start"
            onClick={retry}
          >
            {t('retry')}
          </Button>
        ) : null}
        {user ? children(user) : null}
      </main>
    </div>
  );
}
