import { screen, within } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { LocaleSwitcher } from '@/components/locale-switcher';
import { renderAtPath } from '@/test/routed';

function openSwitcher() {
  return renderAtPath(<LocaleSwitcher />, '/fr/sign-in');
}

describe('language switcher', () => {
  test('names the navigation in the page language', () => {
    openSwitcher();

    expect(screen.getByRole('navigation', { name: 'Langue' })).toBeDefined();
  });

  test('links each language to the same page under its own prefix', () => {
    openSwitcher();
    const nav = screen.getByRole('navigation', { name: 'Langue' });

    expect(
      within(nav).getByRole('link', { name: 'English' }).getAttribute('href'),
    ).toBe('/en/sign-in');
    expect(
      within(nav).getByRole('link', { name: 'Français' }).getAttribute('href'),
    ).toBe('/fr/sign-in');
  });

  test('marks the current language and tags each link with its language', () => {
    openSwitcher();
    const french = screen.getByRole('link', { name: 'Français' });
    const english = screen.getByRole('link', { name: 'English' });

    expect(french.getAttribute('aria-current')).toBe('page');
    expect(english.getAttribute('aria-current')).toBeNull();
    expect(english.getAttribute('lang')).toBe('en');
  });
});
