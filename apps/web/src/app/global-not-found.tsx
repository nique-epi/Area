import type { Metadata } from 'next';
import type { Locale } from 'next-intl';
import { LOCALE_NAMES, routing } from '@/i18n/routing';
import en from '@/messages/en.json';
import fr from '@/messages/fr.json';
import '@/app/globals.css';

const MESSAGES = { en, fr } as const satisfies Record<Locale, typeof en>;

const DEFAULT_MESSAGES = MESSAGES[routing.defaultLocale];

const OTHER_LOCALES = routing.locales.filter(
  (locale) => locale !== routing.defaultLocale,
);

export const metadata: Metadata = {
  title: `${DEFAULT_MESSAGES.NotFound.title} · ${DEFAULT_MESSAGES.Metadata.title}`,
};

export default function GlobalNotFound() {
  return (
    <html lang={routing.defaultLocale}>
      <body>
        <main className="flex min-h-screen flex-col items-center justify-center gap-6">
          <h1 className="font-semibold text-3xl">
            {DEFAULT_MESSAGES.NotFound.title}
          </h1>
          {OTHER_LOCALES.map((locale) => (
            <p key={locale} lang={locale} className="text-xl">
              {MESSAGES[locale].NotFound.title}
            </p>
          ))}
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
