'use client';

import { useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { Suspense } from 'react';
import { Link, usePathname } from '@/i18n/navigation';
import { LOCALE_NAMES, routing } from '@/i18n/routing';

function LocaleLinks({ query }: { query: string }) {
  const t = useTranslations('LocaleSwitcher');
  const currentLocale = useLocale();
  const pathname = usePathname();

  return (
    <nav aria-label={t('label')}>
      <ul className="flex gap-4">
        {routing.locales.map((locale) => (
          <li key={locale}>
            <Link
              href={query ? { pathname, query } : pathname}
              locale={locale}
              lang={locale}
              hrefLang={locale}
              aria-current={locale === currentLocale ? 'page' : undefined}
              className="underline aria-[current=page]:font-semibold aria-[current=page]:no-underline"
            >
              {LOCALE_NAMES[locale]}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function LocaleLinksKeepingQuery() {
  const searchParams = useSearchParams();

  return <LocaleLinks query={searchParams?.toString() ?? ''} />;
}

export function LocaleSwitcher() {
  return (
    <Suspense fallback={<LocaleLinks query="" />}>
      <LocaleLinksKeepingQuery />
    </Suspense>
  );
}
