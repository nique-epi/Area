'use client';

import { useTranslations } from 'next-intl';
import { Suspense } from 'react';
import { TextLink } from '@/components/text-link';
import { AuthHeading } from '@/features/auth/components/auth-heading';
import { SignedInShell } from '@/features/auth/components/signed-in-shell';
import { ServiceList } from '@/features/services/components/service-list';
import { DASHBOARD_PATH } from '@/lib/routes';

export function ServicesView() {
  const t = useTranslations('Services');

  return (
    <SignedInShell>
      {() => (
        <>
          <TextLink href={DASHBOARD_PATH}>{t('back')}</TextLink>
          <AuthHeading title={t('title')} subtitle={t('subtitle')} />
          <Suspense>
            <ServiceList />
          </Suspense>
        </>
      )}
    </SignedInShell>
  );
}
