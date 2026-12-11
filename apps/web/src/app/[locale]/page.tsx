import { useLocale, useTranslations } from 'next-intl';
import { TextLink } from '@/components/text-link';
import { getPathname } from '@/i18n/navigation';
import { SIGN_IN_PATH } from '@/lib/routes';

export default function HomePage() {
  const t = useTranslations('HomePage');
  const locale = useLocale();
  const signInPath = getPathname({ href: SIGN_IN_PATH, locale });

  return (
    <>
      <meta httpEquiv="refresh" content={`0;url=${signInPath}`} />
      <main className="flex min-h-dvh items-center justify-center bg-coconut">
        <TextLink href={SIGN_IN_PATH}>{t('signIn')}</TextLink>
      </main>
    </>
  );
}
