import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';
import { AuthShell } from '@/features/auth/components/auth-shell';
import { VerifyEmailPanel } from '@/features/auth/components/verify-email-panel';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('VerifyEmail');

  return { title: t('metaTitle') };
}

export default function VerifyEmailPage() {
  return (
    <AuthShell>
      <Suspense>
        <VerifyEmailPanel />
      </Suspense>
    </AuthShell>
  );
}
