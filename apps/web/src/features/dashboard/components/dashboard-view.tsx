'use client';

import { useTranslations } from 'next-intl';
import { BrandMark } from '@/components/brand-mark';
import { Button } from '@/components/button';
import { LocaleSwitcher } from '@/components/locale-switcher';
import { AuthErrorNotice } from '@/features/auth/components/auth-error-notice';
import { AuthHeading } from '@/features/auth/components/auth-heading';
import { WITH_SESSION_COOKIE } from '@/features/auth/lib/session';
import { useAuthRequest } from '@/features/auth/lib/use-auth-request';
import { useSignedInUser } from '@/features/auth/lib/use-signed-in-user';
import { WorkflowList } from '@/features/workflows/components/workflow-list';
import { useRouter } from '@/i18n/navigation';
import { signOut } from '@/lib/api-client';
import { SIGN_IN_PATH } from '@/lib/routes';

export function DashboardView() {
  const t = useTranslations('Dashboard');
  const tMetadata = useTranslations('Metadata');
  const router = useRouter();
  const { user, error: sessionError, retry } = useSignedInUser();
  const { error, isPending, run } = useAuthRequest();

  async function leave() {
    if (await run(() => signOut({}, WITH_SESSION_COOKIE))) {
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
        {user ? (
          <AuthHeading
            title={t('greeting', { name: user.name })}
            subtitle={t('subtitle')}
          />
        ) : null}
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
        {user ? <WorkflowList /> : null}
      </main>
    </div>
  );
}
