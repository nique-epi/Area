import { fireEvent, screen } from '@testing-library/react';
import { SearchParamsContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime';
import type { Locale } from 'next-intl';
import { afterEach, beforeEach, expect, test } from 'vitest';
import VerifyEmailPage from '@/app/[locale]/verify-email/page';
import { setApiBaseUrl } from '@/lib/api-client';
import { type ApiServer, startApiServer } from '@/test/api-server';
import { renderAtPath } from '@/test/routed';

let server: ApiServer;

beforeEach(async () => {
  server = await startApiServer({
    'POST /api/auth/send-verification-email': () => ({
      status: 200,
      body: { status: true },
    }),
  });
  setApiBaseUrl(server.url);
});

afterEach(() => server.close());

function openPage(query: string, locale: Locale = 'fr') {
  return renderAtPath(
    <SearchParamsContext.Provider value={new URLSearchParams(query)}>
      <VerifyEmailPage />
    </SearchParamsContext.Provider>,
    `/${locale}/verify-email`,
    locale,
  );
}

function title() {
  return screen.getByRole('heading', { level: 1 }).textContent;
}

test('confirms the account when the API redirects to the callback without an error', () => {
  openPage('verified=1');

  expect(title()).toBe('Compte confirmé');
  expect(screen.getByRole('status').textContent).toBe(
    'Votre adresse email est confirmée. Vous pouvez maintenant vous connecter.',
  );
  expect(
    screen.getByRole('link', { name: 'Se connecter' }).getAttribute('href'),
  ).toBe('/fr/sign-in');
});

test('keeps the confirmation when the language is switched', () => {
  openPage('verified=1');

  expect(
    screen.getByRole('link', { name: 'English' }).getAttribute('href'),
  ).toBe('/en/verify-email?verified=1');
});

test('treats a link used twice as a confirmed account', () => {
  openPage('verified=1&error=EMAIL_ALREADY_VERIFIED');

  expect(title()).toBe('Compte confirmé');
});

test('does not claim a confirmation when the page is opened directly', () => {
  openPage('');

  expect(title()).toBe('Recevoir un lien de confirmation');
  expect(screen.queryByText('Compte confirmé')).toBeNull();
  expect(screen.queryByRole('alert')).toBeNull();
});

test('explains an expired link', () => {
  openPage('verified=1&error=TOKEN_EXPIRED');

  expect(title()).toBe('Lien invalide');
  expect(screen.getByRole('alert').textContent).toBe(
    'Ce lien de confirmation a expiré.',
  );
});

test('falls back to a generic message for an unknown error code', () => {
  openPage('error=SOMETHING_NEW');

  expect(screen.getByRole('alert').textContent).toBe(
    'Une erreur est survenue. Réessayez.',
  );
});

test('sends a new link back to the confirmation page', async () => {
  openPage('error=INVALID_TOKEN');

  fireEvent.change(screen.getByLabelText('Email'), {
    target: { value: 'lea@example.test' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Renvoyer le lien' }));

  expect((await screen.findByRole('status')).textContent).toBe(
    'Si un compte non confirmé existe pour cette adresse, un nouveau lien vient de partir.',
  );
  expect(server.requests).toEqual([
    {
      method: 'POST',
      path: '/api/auth/send-verification-email',
      body: {
        email: 'lea@example.test',
        callbackURL: `${window.location.origin}/fr/verify-email?verified=1`,
      },
    },
  ]);
});

test('renders the page in English', () => {
  openPage('verified=1', 'en');

  expect(title()).toBe('Account confirmed');
});
