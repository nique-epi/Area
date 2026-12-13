import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import HomePage from '@/app/[locale]/page';
import { renderInLocale } from '@/test/support';

test('sends the visitor straight to the sign-in page of their language', () => {
  renderInLocale(<HomePage />);

  expect(
    document
      .querySelector('meta[http-equiv="refresh"]')
      ?.getAttribute('content'),
  ).toBe('0;url=/fr/sign-in');
});

test('offers a link to sign-in for a browser that does not follow the refresh', () => {
  renderInLocale(<HomePage />, 'en');

  expect(
    screen.getByRole('link', { name: 'Sign in' }).getAttribute('href'),
  ).toBe('/en/sign-in');
});
