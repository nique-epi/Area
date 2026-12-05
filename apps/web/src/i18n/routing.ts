import { defineRouting } from 'next-intl/routing';

export const routing = defineRouting({
  locales: ['en', 'fr'],
  defaultLocale: 'en',
  localePrefix: 'always',
});

export const LOCALE_NAMES = {
  en: 'English',
  fr: 'Français',
} as const satisfies Record<(typeof routing.locales)[number], string>;
