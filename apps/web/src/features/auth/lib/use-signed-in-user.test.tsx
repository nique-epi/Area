import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, test } from 'vitest';
import DashboardPage from '@/app/[locale]/dashboard/page';
import { setApiBaseUrl } from '@/lib/api-client';
import { type ApiServer, type Reply, startApiServer } from '@/test/api-server';
import { renderAtPath } from '@/test/routed';

const SESSION: Reply = {
  status: 200,
  body: {
    session: { id: 's1', userId: 'u1' },
    user: { id: 'u1', name: 'Léa Martin', email: 'lea@example.test' },
  },
};
const SERVER_ERROR: Reply = {
  status: 500,
  body: { code: 'FAILED_TO_GET_SESSION', message: 'Failed to get session' },
};
const RATE_LIMITED: Reply = {
  status: 429,
  body: { message: 'Too many requests. Please try again later.' },
};
const UNAUTHORIZED: Reply = {
  status: 401,
  body: { code: 'FAILED_TO_GET_SESSION', message: 'Failed to get session' },
};

let server: ApiServer;
let answer: Reply;

async function startServer() {
  server = await startApiServer({
    'GET /api/auth/get-session': () => answer,
    'GET /workflows': () => ({ status: 200, body: [] }),
  });
  setApiBaseUrl(server.url);
}

beforeEach(async () => {
  answer = SESSION;
  await startServer();
});

afterEach(() => server.close());

function openDashboard() {
  return renderAtPath(<DashboardPage />, '/fr/dashboard');
}

test.each([
  ['a server error', SERVER_ERROR, 'Une erreur est survenue. Réessayez.'],
  [
    'the rate limit',
    RATE_LIMITED,
    'Trop de tentatives. Réessayez dans un instant.',
  ],
])('does not take %s for a signed-out user', async (_case, reply, message) => {
  answer = reply;
  const { visits } = openDashboard();

  expect((await screen.findByRole('alert')).textContent).toBe(message);
  expect(visits).toEqual([]);
});

test.each([
  ['no session', { status: 200, body: null }],
  ['an explicit refusal', UNAUTHORIZED],
])('goes to sign-in on %s', async (_case, reply) => {
  answer = reply;
  const { visits } = openDashboard();

  await waitFor(() => expect(visits).toEqual(['/fr/sign-in']));
  expect(screen.queryByRole('alert')).toBeNull();
});

test('reads the session again on demand once the server answers', async () => {
  answer = SERVER_ERROR;
  openDashboard();
  const retry = await screen.findByRole('button', { name: 'Réessayer' });
  expect(screen.queryByRole('button', { name: 'Se déconnecter' })).toBeNull();

  answer = SESSION;
  fireEvent.click(retry);

  expect((await screen.findByRole('heading', { level: 1 })).textContent).toBe(
    'Bonjour Léa Martin',
  );
  expect(screen.queryByText('Une erreur est survenue. Réessayez.')).toBeNull();
  expect(screen.queryByRole('button', { name: 'Réessayer' })).toBeNull();
});

test('recovers from an unreachable server without reloading the page', async () => {
  await server.close();
  openDashboard();
  expect((await screen.findByRole('alert')).textContent).toBe(
    'Serveur injoignable. Réessayez plus tard.',
  );

  await startServer();
  fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }));

  expect((await screen.findByRole('heading', { level: 1 })).textContent).toBe(
    'Bonjour Léa Martin',
  );
});
