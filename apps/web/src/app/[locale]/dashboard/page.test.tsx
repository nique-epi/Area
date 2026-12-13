import { fireEvent, screen, waitFor } from '@testing-library/react';
import type { Locale } from 'next-intl';
import { afterEach, beforeEach, expect, test } from 'vitest';
import DashboardPage from '@/app/[locale]/dashboard/page';
import { setApiBaseUrl } from '@/lib/api-client';
import { type ApiServer, type Reply, startApiServer } from '@/test/api-server';
import { renderAtPath } from '@/test/routed';
import { SESSION } from '@/test/session';

let server: ApiServer;
let signOut: Reply;

beforeEach(async () => {
  signOut = { status: 200, body: { success: true } };
  server = await startApiServer({
    'GET /api/auth/get-session': () => SESSION,
    'POST /api/auth/sign-out': () => signOut,
    'GET /workflows': () => ({ status: 200, body: { workflows: [] } }),
  });
  setApiBaseUrl(server.url);
});

afterEach(() => server.close());

function openPage(locale: Locale = 'fr') {
  return renderAtPath(<DashboardPage />, `/${locale}/dashboard`, locale);
}

test('greets the signed-in user from the session', async () => {
  const { visits } = openPage();

  expect((await screen.findByRole('heading', { level: 1 })).textContent).toBe(
    'Bonjour Léa Martin',
  );
  expect(visits).toEqual([]);
});

test('signs out and goes back to the sign-in page', async () => {
  const { visits } = openPage();

  fireEvent.click(
    await screen.findByRole('button', { name: 'Se déconnecter' }),
  );

  await waitFor(() => expect(visits).toEqual(['/fr/sign-in']));
  expect(server.requests).toContainEqual({
    method: 'POST',
    path: '/api/auth/sign-out',
    body: {},
  });
});

test('stays on the page with a message when the sign-out fails', async () => {
  signOut = { status: 500 };
  const { visits } = openPage();

  fireEvent.click(
    await screen.findByRole('button', { name: 'Se déconnecter' }),
  );

  expect(
    await screen.findByText('Une erreur est survenue. Réessayez.'),
  ).toBeDefined();
  expect(visits).toEqual([]);
});

test('renders the page in English', async () => {
  openPage('en');

  expect((await screen.findByRole('heading', { level: 1 })).textContent).toBe(
    'Hello Léa Martin',
  );
  expect(screen.getByRole('button', { name: 'Sign out' })).toBeDefined();
});
