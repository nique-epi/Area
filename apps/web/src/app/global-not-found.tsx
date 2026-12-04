import type { Metadata } from 'next';
import { LOCALE_NAMES, routing } from '@/i18n/routing';
import './globals.css';

export const metadata: Metadata = {
  title: 'Page not found · AREA',
};

// An unmatched URL carries no known locale, so the page offers every language.
export default function GlobalNotFound() {
  return (
    <html lang={routing.defaultLocale}>
      <body>
        <main className="flex min-h-screen flex-col items-center justify-center gap-6">
          <h1 className="font-semibold text-3xl">Page not found</h1>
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
      </body>
    </html>
  );
}
