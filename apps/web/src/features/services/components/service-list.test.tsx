import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import type { Locale } from 'next-intl';
import { afterEach, beforeEach, expect, test } from 'vitest';
import DashboardPage from '@/app/[locale]/dashboard/page';
import ServicesPage from '@/app/[locale]/services/page';
import {
  type CatalogServiceDto,
  type ServiceConnectionDto,
  setApiBaseUrl,
} from '@/lib/api-client';
import { type ApiServer, type Reply, startApiServer } from '@/test/api-server';
import { SERVICES } from '@/test/catalogue';
import { renderAtPath } from '@/test/routed';
import { SESSION } from '@/test/session';

const TIMER: CatalogServiceDto = {
  id: 'timer',
  name: 'Timer',
  description: 'Starts a workflow at a set time.',
  oauthProvider: null,
  actions: [],
  reactions: [],
};
const AUTHORIZATION_URL =
  'https://discord.com/oauth2/authorize?state=s1&code_challenge=c1';
const LINK_PATH = '/api/auth/link-social';
const OK_STATUS = 200;
const FAILED_TEXT = 'Une erreur est survenue. Réessayez.';
const SERVER_ERROR: Reply = {
  status: 500,
  body: { statusCode: 500, message: 'Internal server error' },
};
const NO_SESSION: Reply = {
  status: 401,
  body: { statusCode: 401, message: 'Unauthorized' },
};
const UNKNOWN_SERVICE: Reply = {
  status: 400,
  body: {
    code: 'UNKNOWN_OAUTH_SERVICE',
    message: 'This service cannot be connected through this provider',
  },
};

let server: ApiServer;
let connections: ServiceConnectionDto[];
let answerConnections: () => Reply;
let answerLink: Reply;

beforeEach(async () => {
  connections = [{ serviceId: 'github', status: 'CONNECTED' }];
  answerConnections = () => ({ status: OK_STATUS, body: connections });
  answerLink = {
    status: OK_STATUS,
    body: { url: AUTHORIZATION_URL, redirect: false },
  };
  server = await startApiServer({
    'GET /api/auth/get-session': () => SESSION,
    'GET /services': () => ({
      status: OK_STATUS,
      body: { services: [...SERVICES, TIMER] },
    }),
    'GET /connections': () => answerConnections(),
    [`POST ${LINK_PATH}`]: () => answerLink,
    'GET /workflows': () => ({ status: OK_STATUS, body: [] }),
  });
  setApiBaseUrl(server.url);
});

afterEach(() => server.close());

function openPage(locale: Locale = 'fr', query = '') {
  return renderAtPath(<ServicesPage />, `/${locale}/services${query}`, locale);
}

async function rowOf(name: string) {
  const heading = await screen.findByRole('heading', { name });
  const row = heading.closest('li');
  if (!row) throw new Error(`no row for ${name}`);
  return within(row);
}

function linkRequests() {
  return server.requests.filter(({ path }) => path === LINK_PATH);
}

test('shows each service of the catalogue with the state of its connection', async () => {
  openPage();

  const github = await rowOf('GitHub');
  const discord = await rowOf('Discord');
  const timer = await rowOf('Timer');
  expect(github.getByText('Connecté')).toBeDefined();
  expect(github.queryByRole('button')).toBeNull();
  expect(discord.getByText('Non connecté')).toBeDefined();
  expect(
    discord.getByRole('button', { name: 'Connecter Discord' }),
  ).toBeDefined();
  expect(timer.getByText('Aucune connexion nécessaire')).toBeDefined();
  expect(timer.queryByRole('button')).toBeNull();
});

test('offers to reconnect a service whose connection needs it', async () => {
  connections = [{ serviceId: 'github', status: 'NEEDS_RECONNECT' }];
  openPage();

  const github = await rowOf('GitHub');
  expect(github.getByText('À reconnecter')).toBeDefined();
  expect(
    github.getByRole('button', { name: 'Reconnecter GitHub' }),
  ).toBeDefined();
});

test('starts the OAuth flow of the API and sends the browser to the provider', async () => {
  const { visits } = openPage();
  const discord = await rowOf('Discord');

  fireEvent.click(discord.getByRole('button', { name: 'Connecter Discord' }));

  await waitFor(() => expect(visits).toEqual([AUTHORIZATION_URL]));
  const returnUrl = `${window.location.origin}/fr/services`;
  expect(linkRequests()).toEqual([
    {
      method: 'POST',
      path: LINK_PATH,
      body: {
        provider: 'discord',
        callbackURL: returnUrl,
        errorCallbackURL: returnUrl,
        disableRedirect: true,
        additionalData: { serviceId: 'discord' },
      },
    },
  ]);
});

test('shows a refusal of the API on the row and stays on the page', async () => {
  answerLink = UNKNOWN_SERVICE;
  const { visits } = openPage();
  const discord = await rowOf('Discord');

  fireEvent.click(discord.getByRole('button', { name: 'Connecter Discord' }));

  expect((await discord.findByRole('alert')).textContent).toBe(FAILED_TEXT);
  expect((await rowOf('GitHub')).queryByRole('alert')).toBeNull();
  expect(visits).toEqual([]);
});

test.each([
  [
    'access_denied',
    "Vous avez refusé l'accès : le service n'est pas connecté.",
  ],
  [
    'account_already_linked_to_different_user',
    "Ce compte est déjà connecté à un autre utilisateur d'AREA.",
  ],
  ['state_mismatch', "La connexion n'a pas abouti. Réessayez."],
])(
  'explains a return from the provider with the error %s',
  async (code, text) => {
    openPage('fr', `?error=${code}`);

    expect((await screen.findByRole('alert')).textContent).toBe(text);
  },
);

test('shows no message when the browser comes back without an error', async () => {
  openPage();
  await rowOf('GitHub');

  expect(screen.queryByRole('alert')).toBeNull();
});

test('shows a failure to load, then loads again on demand', async () => {
  answerConnections = () => SERVER_ERROR;
  openPage();
  expect((await screen.findByRole('alert')).textContent).toBe(FAILED_TEXT);

  answerConnections = () => ({ status: OK_STATUS, body: connections });
  fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }));

  expect(await rowOf('GitHub')).toBeDefined();
  expect(screen.queryByRole('alert')).toBeNull();
});

test('goes to the sign-in page when the connections are refused without a session', async () => {
  answerConnections = () => NO_SESSION;
  const { visits } = openPage();

  await waitFor(() => expect(visits).toEqual(['/fr/sign-in']));
});

test('renders the page in English', async () => {
  openPage('en');

  const discord = await rowOf('Discord');
  expect(screen.getByRole('heading', { name: 'Your services' })).toBeDefined();
  expect((await rowOf('GitHub')).getByText('Connected')).toBeDefined();
  expect(
    discord.getByRole('button', { name: 'Connect Discord' }),
  ).toBeDefined();
  expect(
    (await rowOf('Timer')).getByText('No connection needed'),
  ).toBeDefined();
});

test('is reached from the dashboard', async () => {
  renderAtPath(<DashboardPage />, '/fr/dashboard', 'fr');

  const link = await screen.findByRole('link', { name: 'Gérer vos services' });
  expect(link.getAttribute('href')).toBe('/fr/services');
});
