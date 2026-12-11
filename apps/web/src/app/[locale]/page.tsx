import { useTranslations } from 'next-intl';
import { LocaleSwitcher } from '@/components/locale-switcher';
import { TextLink } from '@/components/text-link';
import { SIGN_IN_PATH, SIGN_UP_PATH } from '@/lib/routes';

export default function HomePage() {
  const t = useTranslations('HomePage');

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6">
      <h1 className="font-semibold text-3xl">{t('title')}</h1>
      <div className="flex gap-6">
        <TextLink href={SIGN_IN_PATH}>{t('signIn')}</TextLink>
        <TextLink href={SIGN_UP_PATH}>{t('signUp')}</TextLink>
      </div>
      <LocaleSwitcher />
    </main>
  );
}
