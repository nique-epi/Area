import { fireEvent, screen } from '@testing-library/react';
import type { Locale } from 'next-intl';
import { afterEach, beforeEach, expect, test } from 'vitest';
import SignUpPage from '@/app/[locale]/sign-up/page';
import { setApiBaseUrl } from '@/lib/api-client';
import { type ApiServer, type Reply, startApiServer } from '@/test/api-server';
import { renderAtPath } from '@/test/routed';

const ACCOUNT = {
  name: 'Léa Martin',
  email: 'lea@example.test',
  password: 'correct horse',
};
const CREATED: Reply = {
  status: 200,
  body: {
    token: null,
    user: {
      id: 'u1',
      name: ACCOUNT.name,
      email: ACCOUNT.email,
      emailVerified: false,
    },
  },
};
const PASSWORD_TOO_SHORT: Reply = {
  status: 400,
  body: { code: 'PASSWORD_TOO_SHORT', message: 'Password too short' },
};

let server: ApiServer;
let answer: Reply;

beforeEach(async () => {
  answer = CREATED;
  server = await startApiServer({
    'POST /api/auth/sign-up/email': () => answer,
  });
  setApiBaseUrl(server.url);
});

afterEach(() => server.close());

function openPage(locale: Locale = 'fr') {
  return renderAtPath(<SignUpPage />, `/${locale}/sign-up`, locale);
}

function fillAndSubmit() {
  fireEvent.change(screen.getByLabelText('Nom'), {
    target: { value: ACCOUNT.name },
  });
  fireEvent.change(screen.getByLabelText('Email'), {
    target: { value: ACCOUNT.email },
  });
  fireEvent.change(screen.getByLabelText('Mot de passe'), {
    target: { value: ACCOUNT.password },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Créer mon compte' }));
}

function findConfirmation() {
  return screen.findByRole('heading', { name: 'Vérifiez vos emails' });
}

test('sends the account to the sign-up route with the confirmation page as callback', async () => {
  openPage();

  fillAndSubmit();
  await findConfirmation();

  expect(server.requests).toEqual([
    {
      method: 'POST',
      path: '/api/auth/sign-up/email',
      body: {
        ...ACCOUNT,
        callbackURL: `${window.location.origin}/fr/verify-email?verified=1`,
      },
    },
  ]);
});

test('tells the user where the confirmation link was sent', async () => {
  openPage();

  fillAndSubmit();

  expect((await screen.findByRole('status')).textContent).toContain(
    ACCOUNT.email,
  );
  expect(
    screen.getByRole('link', { name: 'Se connecter' }).getAttribute('href'),
  ).toBe('/fr/sign-in');
  expect(
    screen
      .getByRole('link', { name: 'Recevoir un nouveau lien' })
      .getAttribute('href'),
  ).toBe('/fr/verify-email');
});

test('moves focus to the confirmation so keyboard and screen reader users land on it', async () => {
  openPage();

  fillAndSubmit();

  const heading = await findConfirmation();
  expect(document.activeElement).toBe(heading);
});

test('shows a password error from the API under the password field', async () => {
  answer = PASSWORD_TOO_SHORT;
  openPage();

  fillAndSubmit();

  const error = await screen.findByRole('alert');
  expect(error.textContent).toBe('Ce mot de passe est trop court.');
  const password = screen.getByLabelText('Mot de passe');
  expect(password.getAttribute('aria-invalid')).toBe('true');
  expect(password.getAttribute('aria-describedby')).toBe(error.id);
});

test('shows an alert when the server cannot be reached', async () => {
  await server.close();
  openPage();

  fillAndSubmit();

  expect((await screen.findByRole('alert')).textContent).toBe(
    'Serveur injoignable. Réessayez plus tard.',
  );
});

test('renders the page in English', () => {
  openPage('en');

  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
    'Create an account',
  );
  expect(screen.getByLabelText('Password')).toBeDefined();
  expect(
    screen.getByRole('button', { name: 'Create my account' }),
  ).toBeDefined();
});
