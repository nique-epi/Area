import { render } from '@testing-library/react';
import type { Locale } from 'next-intl';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { type Mock, vi } from 'vitest';
import { setApiBaseUrl } from '@/lib/api-client';
import en from '@/messages/en.json';
import fr from '@/messages/fr.json';

export const API_URL = 'http://api.test';

const MESSAGES = { en, fr } as const satisfies Record<Locale, typeof en>;

export function renderInLocale(ui: ReactNode, locale: Locale = 'fr') {
  return render(
    <NextIntlClientProvider locale={locale} messages={MESSAGES[locale]}>
      {ui}
    </NextIntlClientProvider>,
  );
}

export function stubApi(): Mock<typeof fetch> {
  setApiBaseUrl(API_URL);
  const fetchMock = vi.fn<typeof fetch>();
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

export function requestOf(fetchMock: Mock<typeof fetch>, call = 0) {
  const [url, init] = fetchMock.mock.calls[call];
  return {
    url: String(url),
    init,
    body: init?.body ? JSON.parse(String(init.body)) : undefined,
  };
}

export function mockRouter() {
  return { replace: vi.fn() };
}
