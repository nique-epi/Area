import { screen, within } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import { LocaleSwitcher } from '@/components/locale-switcher';
import { renderInLocale } from '@/test/support';

vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  usePathname: () => '/fr/sign-in',
  useSearchParams: () => new URLSearchParams(),
}));

describe('language switcher', () => {
  test('names the navigation in the page language', () => {
    renderInLocale(<LocaleSwitcher />);

    expect(screen.getByRole('navigation', { name: 'Langue' })).toBeDefined();
  });

  test('links each language to the same page under its own prefix', () => {
    renderInLocale(<LocaleSwitcher />);
    const nav = screen.getByRole('navigation', { name: 'Langue' });

    expect(
      within(nav).getByRole('link', { name: 'English' }).getAttribute('href'),
    ).toBe('/en/sign-in');
    expect(
      within(nav).getByRole('link', { name: 'Français' }).getAttribute('href'),
    ).toBe('/fr/sign-in');
  });

  test('marks the current language and tags each link with its language', () => {
    renderInLocale(<LocaleSwitcher />);
    const french = screen.getByRole('link', { name: 'Français' });
    const english = screen.getByRole('link', { name: 'English' });

    expect(french.getAttribute('aria-current')).toBe('page');
    expect(english.getAttribute('aria-current')).toBeNull();
    expect(english.getAttribute('lang')).toBe('en');
  });
});
