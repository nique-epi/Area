import { fireEvent, screen } from '@testing-library/react-native';

import {
  type ApiServer,
  type Reply,
  startApiServer,
} from '@/__tests__/support/api-server';
import { fill, openApp, submitServerUrl } from '@/__tests__/support/app';
import {
  emailNotVerified,
  internalServerError,
  invalidCredentials,
  leaSession,
  noSession,
  signedIn,
  signedUp,
  tooManyRequests,
} from '@/__tests__/support/better-auth-replies';

let api: ApiServer;

async function openSignIn(routes: Record<string, () => Reply> = {}) {
  api = await startApiServer({
    'GET /health/live': () => ({ status: 200 }),
    'GET /api/auth/get-session': () => noSession,
    ...routes,
  });
  await openApp();
  await submitServerUrl(api.url);
  await screen.findByText('Connexion');
}

async function signIn() {
  await fill('Email', 'lea@example.test');
  await fill('Mot de passe', 'secret-password');
  await fireEvent.press(screen.getByText('Se connecter'));
}

function bodiesOf(path: string) {
  return api.requests
    .filter((request) => request.path === path)
    .map((request) => request.body);
}

afterEach(() => api.close());

test('signs in and opens the home screen', async () => {
  let session = noSession;
  await openSignIn({
    'POST /api/auth/sign-in/email': () => {
      session = leaSession;
      return signedIn;
    },
    'GET /api/auth/get-session': () => session,
  });

  await signIn();

  expect(await screen.findByText('Bonjour Léa')).toBeOnTheScreen();
  expect(bodiesOf('/api/auth/sign-in/email')).toEqual([
    { email: 'lea@example.test', password: 'secret-password' },
  ]);
});

test('explains that an unconfirmed account must open its email link', async () => {
  await openSignIn({
    'POST /api/auth/sign-in/email': () => emailNotVerified,
  });

  await signIn();

  expect(await screen.findByText(/pas encore confirmé/)).toBeOnTheScreen();
});

test('reports a wrong email or password', async () => {
  await openSignIn({
    'POST /api/auth/sign-in/email': () => invalidCredentials,
  });

  await signIn();

  expect(await screen.findByText(/Échec/)).toBeOnTheScreen();
});

test('asks to wait after too many attempts', async () => {
  await openSignIn({
    'POST /api/auth/sign-in/email': () => tooManyRequests,
  });

  await signIn();

  expect(await screen.findByText(/Trop de tentatives/)).toBeOnTheScreen();
});

test('reports a server error without blaming the email or the password', async () => {
  await openSignIn({
    'POST /api/auth/sign-in/email': () => internalServerError,
  });

  await signIn();

  expect(
    await screen.findByText(/Le serveur a rencontré une erreur/),
  ).toBeOnTheScreen();
  expect(screen.queryByText(/Vérifiez votre email/)).not.toBeOnTheScreen();
});

test('creates an account with a name', async () => {
  await openSignIn({ 'POST /api/auth/sign-up/email': () => signedUp });

  await fireEvent.press(screen.getByText('Créer un compte'));
  await fill('Nom', 'Léa');
  await fill('Email', 'lea@example.test');
  await fill('Mot de passe', 'secret-password');
  await fireEvent.press(screen.getByText('Créer le compte'));

  expect(await screen.findByText(/Compte créé/)).toBeOnTheScreen();
  expect(bodiesOf('/api/auth/sign-up/email')).toEqual([
    {
      name: 'Léa',
      email: 'lea@example.test',
      password: 'secret-password',
    },
  ]);
});

test('reports an unreachable server', async () => {
  await openSignIn();
  await api.close();

  await signIn();

  expect(await screen.findByText('Serveur injoignable.')).toBeOnTheScreen();
});

test('opens the server screen to change the address', async () => {
  await openSignIn();

  await fireEvent.press(screen.getByText('Changer de serveur'));

  expect(
    await screen.findByText('Où se trouve votre serveur AREA ?'),
  ).toBeOnTheScreen();
  expect(screen.getByLabelText('Adresse du serveur').props.value).toBe(api.url);
});
