import { defineRouting } from 'next-intl/routing';

// Static export: no proxy runs, so every URL carries its locale prefix.
export const routing = defineRouting({
  locales: ['en', 'fr'],
  defaultLocale: 'en',
  localePrefix: 'always',
});

// Each language is named in itself, so a reader finds theirs whatever the page language.
export const LOCALE_NAMES = {
  en: 'English',
  fr: 'Français',
} as const satisfies Record<(typeof routing.locales)[number], string>;
