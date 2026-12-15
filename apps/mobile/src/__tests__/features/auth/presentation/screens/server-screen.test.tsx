import { screen } from '@testing-library/react-native';

import { type ApiServer, startApiServer } from '@/__tests__/support/api-server';
import { openApp, submitServerUrl } from '@/__tests__/support/app';

const SERVICE_UNAVAILABLE = 503;

let api: ApiServer;
let liveStatus: number;

beforeEach(async () => {
  liveStatus = 200;
  api = await startApiServer({
    'GET /health/live': () => ({ status: liveStatus }),
    'GET /api/auth/get-session': () => ({ status: 200, body: null }),
  });
});

afterEach(() => api.close());

test('opens the sign-in screen once the server answers', async () => {
  await openApp();

  await submitServerUrl(` ${api.url}/ `);

  expect(await screen.findByText('Connexion')).toBeOnTheScreen();
  expect(api.requests.map((request) => request.path)).toEqual([
    '/health/live',
    '/api/auth/get-session',
  ]);
});

test('reports an unreachable server and stays on the address screen', async () => {
  await openApp();
  await api.close();

  await submitServerUrl(api.url);

  expect(await screen.findByText(/Serveur injoignable/)).toBeOnTheScreen();
  expect(
    screen.getByText('Où se trouve votre serveur AREA ?'),
  ).toBeOnTheScreen();
});

test('keeps the address screen when the server answers its liveness check with an error', async () => {
  liveStatus = SERVICE_UNAVAILABLE;
  await openApp();

  await submitServerUrl(api.url);

  expect(await screen.findByText(/Serveur injoignable/)).toBeOnTheScreen();
  expect(
    screen.getByText('Où se trouve votre serveur AREA ?'),
  ).toBeOnTheScreen();
  expect(api.requests.map((request) => request.path)).toEqual(['/health/live']);
});
