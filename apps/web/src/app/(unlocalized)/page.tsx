import { LOCALE_NAMES, routing } from '@/i18n/routing';

const DEFAULT_LOCALE_PATH = `/${routing.defaultLocale}`;

// A static export has no server to redirect `/`: the browser follows the meta refresh,
// and the links stay for agents that ignore it.
export default function RootPage() {
  return (
    <>
      <meta httpEquiv="refresh" content={`0;url=${DEFAULT_LOCALE_PATH}`} />
      <main className="flex min-h-screen flex-col items-center justify-center gap-6">
        <h1 className="font-semibold text-3xl">AREA</h1>
        <ul className="flex gap-4">
          {routing.locales.map((locale) => (
            <li key={locale}>
              <a
                href={`/${locale}`}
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
