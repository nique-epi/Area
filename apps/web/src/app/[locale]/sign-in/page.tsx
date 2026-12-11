import type { Metadata } from 'next';
import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { AuthShell } from '@/features/auth/components/auth-shell';
import { SignInForm } from '@/features/auth/components/sign-in-form';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('SignIn');

  return { title: t('metaTitle') };
}

export default function SignInPage() {
  const t = useTranslations('SignIn');

  return (
    <AuthShell tone="graphite" headline={t('headline')}>
      <SignInForm />
    </AuthShell>
  );
}
