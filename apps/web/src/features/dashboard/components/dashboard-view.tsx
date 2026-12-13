'use client';

import { useTranslations } from 'next-intl';
import { AuthHeading } from '@/features/auth/components/auth-heading';
import { SignedInShell } from '@/features/auth/components/signed-in-shell';
import { WorkflowList } from '@/features/workflows/components/workflow-list';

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
          <WorkflowList />
        </>
      )}
    </SignedInShell>
  );
}
