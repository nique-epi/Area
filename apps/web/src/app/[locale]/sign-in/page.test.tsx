import { fireEvent, screen, waitFor } from '@testing-library/react';
import type { Locale } from 'next-intl';
import { afterEach, beforeEach, expect, test } from 'vitest';
import SignInPage from '@/app/[locale]/sign-in/page';
import { setApiBaseUrl } from '@/lib/api-client';
import { type ApiServer, type Reply, startApiServer } from '@/test/api-server';
import { renderAtPath } from '@/test/routed';

const CREDENTIALS = { email: 'lea@example.test', password: 'correct horse' };
const SIGNED_IN: Reply = {
  status: 200,
  body: {
    redirect: false,
    token: 't',
    user: { id: 'u1', name: 'Léa Martin', email: CREDENTIALS.email },
  },
};
const NOT_VERIFIED: Reply = {
  status: 403,
  body: { code: 'EMAIL_NOT_VERIFIED', message: 'Email not verified' },
};
const WRONG_CREDENTIALS: Reply = {
  status: 401,
  body: {
    code: 'INVALID_EMAIL_OR_PASSWORD',
    message: 'Invalid email or password',
  },
};
const RATE_LIMITED: Reply = {
  status: 429,
  body: { message: 'Too many requests. Please try again later.' },
};

let server: ApiServer;
let answer: Reply;

beforeEach(async () => {
  answer = SIGNED_IN;
  server = await startApiServer({
    'POST /api/auth/sign-in/email': () => answer,
  });
  setApiBaseUrl(server.url);
});

afterEach(() => server.close());

function openPage(locale: Locale = 'fr') {
  return renderAtPath(<SignInPage />, `/${locale}/sign-in`, locale);
}

function submit(name = 'Se connecter') {
  fireEvent.click(screen.getByRole('button', { name }));
}

function fillAndSubmit() {
  fireEvent.change(screen.getByLabelText('Email'), {
    target: { value: CREDENTIALS.email },
  });
  fireEvent.change(screen.getByLabelText('Mot de passe'), {
    target: { value: CREDENTIALS.password },
  });
  submit();
}

test('signs in through the sign-in route and opens the signed-in page', async () => {
  const { visits } = openPage();

  fillAndSubmit();

  await waitFor(() => expect(visits).toEqual(['/fr/dashboard']));
  expect(server.requests).toEqual([
    {
      method: 'POST',
      path: '/api/auth/sign-in/email',
      body: CREDENTIALS,
    },
  ]);
});

test('refuses an unconfirmed account and offers a new link', async () => {
  answer = NOT_VERIFIED;
  const { visits } = openPage();

  fillAndSubmit();

  expect((await screen.findByRole('alert')).textContent).toBe(
    "Ce compte n'est pas encore confirmé. Ouvrez le lien reçu par email, puis reconnectez-vous.",
  );
  expect(
    screen
      .getByRole('link', { name: 'Recevoir un nouveau lien' })
      .getAttribute('href'),
  ).toBe('/fr/verify-email');
  expect(visits).toEqual([]);
});

test('sends nothing while a required field is empty', async () => {
  const { visits } = openPage();

  submit();
  fillAndSubmit();

  await waitFor(() => expect(visits).toEqual(['/fr/dashboard']));
  expect(server.requests.map((request) => request.body)).toEqual([CREDENTIALS]);
});

test.each([
  [
    'the email or the password is wrong',
    WRONG_CREDENTIALS,
    'Email ou mot de passe incorrect.',
  ],
  [
    'the rate limit is reached',
    RATE_LIMITED,
    'Trop de tentatives. Réessayez dans un instant.',
  ],
])('says so when %s', async (_case, reply, message) => {
  answer = reply;
  const { visits } = openPage();

  fillAndSubmit();

  expect((await screen.findByRole('alert')).textContent).toBe(message);
  expect(visits).toEqual([]);
});

test('links to the sign-up page', () => {
  openPage();

  expect(
    screen.getByRole('link', { name: 'Créer un compte' }).getAttribute('href'),
  ).toBe('/fr/sign-up');
});

test('renders the page and its errors in English', async () => {
  answer = NOT_VERIFIED;
  openPage('en');

  fireEvent.change(screen.getByLabelText('Email'), {
    target: { value: CREDENTIALS.email },
  });
  fireEvent.change(screen.getByLabelText('Password'), {
    target: { value: CREDENTIALS.password },
  });
  submit('Sign in');

  expect((await screen.findByRole('alert')).textContent).toBe(
    'This account is not confirmed yet. Open the link we emailed you, then sign in again.',
  );
});
