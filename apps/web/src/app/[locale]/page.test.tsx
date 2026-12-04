import { cleanup, render, screen, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, test, vi } from 'vitest';
import en from '../../../messages/en.json';
import fr from '../../../messages/fr.json';
import HomePage from './page';

vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  usePathname: () => '/fr',
}));

afterEach(cleanup);

function renderHome(locale: 'en' | 'fr', messages: typeof en) {
  return render(
    <NextIntlClientProvider locale={locale} messages={messages}>
      <HomePage />
    </NextIntlClientProvider>,
  );
}

test('renders the application name as the main heading', () => {
  renderHome('en', en);

  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('AREA');
});

describe('language switcher', () => {
  test('names the navigation in the page language', () => {
    renderHome('fr', fr);

    expect(screen.getByRole('navigation', { name: 'Langue' })).toBeDefined();
  });

  test('links each language to the same page under its own prefix', () => {
    renderHome('fr', fr);
    const nav = screen.getByRole('navigation', { name: 'Langue' });

    expect(
      within(nav).getByRole('link', { name: 'English' }).getAttribute('href'),
    ).toBe('/en');
    expect(
      within(nav).getByRole('link', { name: 'Français' }).getAttribute('href'),
    ).toBe('/fr');
  });

  test('marks the current language and tags each link with its language', () => {
    renderHome('fr', fr);
    const french = screen.getByRole('link', { name: 'Français' });
    const english = screen.getByRole('link', { name: 'English' });

    expect(french.getAttribute('aria-current')).toBe('page');
    expect(english.getAttribute('aria-current')).toBeNull();
    expect(english.getAttribute('lang')).toBe('en');
  });
});
