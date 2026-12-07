import { useTranslations } from 'next-intl';
import { LocaleSwitcher } from '@/components/locale-switcher';

export default function HomePage() {
  const t = useTranslations('HomePage');

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6">
      <h1 className="font-semibold text-3xl">{t('title')}</h1>
      <LocaleSwitcher />
    </main>
  );
}
