import { LOCALE_NAMES, routing } from '@/i18n/routing';
import { SIGN_IN_PATH } from '@/lib/routes';

const DEFAULT_SIGN_IN_PATH = `/${routing.defaultLocale}${SIGN_IN_PATH}`;

export default function RootPage() {
  return (
    <>
      <meta httpEquiv="refresh" content={`0;url=${DEFAULT_SIGN_IN_PATH}`} />
      <main className="flex min-h-screen flex-col items-center justify-center gap-6">
        <h1 className="font-semibold text-3xl">AREA</h1>
        <ul className="flex gap-4">
          {routing.locales.map((locale) => (
            <li key={locale}>
              <a
                href={`/${locale}${SIGN_IN_PATH}`}
                lang={locale}
                hrefLang={locale}
                className="underline"
              >
                {LOCALE_NAMES[locale]}
              </a>
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}
