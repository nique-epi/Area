import type { Metadata } from 'next';
import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { AuthShell } from '@/features/auth/components/auth-shell';
import { SignUpForm } from '@/features/auth/components/sign-up-form';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('SignUp');

  return { title: t('metaTitle') };
}

export default function SignUpPage() {
  const t = useTranslations('SignUp');

  return (
    <AuthShell tone="blue" headline={t('headline')}>
      <SignUpForm />
    </AuthShell>
  );
}
