'use client';

import { useTranslations } from 'next-intl';
import { TextLink } from '@/components/text-link';
import { AuthHeading } from '@/features/auth/components/auth-heading';
import { SignedInShell } from '@/features/auth/components/signed-in-shell';
import { WorkflowList } from '@/features/workflows/components/workflow-list';
import { SERVICES_PATH } from '@/lib/routes';

export function DashboardView() {
  const t = useTranslations('Dashboard');

  return (
    <SignedInShell>
      {(user) => (
        <>
          <AuthHeading
            title={t('greeting', { name: user.name })}
            subtitle={t('subtitle')}
          />
          <TextLink href={SERVICES_PATH}>{t('services')}</TextLink>
          <WorkflowList />
        </>
      )}
    </SignedInShell>
  );
}
