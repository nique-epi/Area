import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import DashboardPage from '@/app/[locale]/dashboard/page';
import {
  API_URL,
  mockRouter,
  renderInLocale,
  requestOf,
  stubApi,
  WORKFLOW,
} from '@/test/support';

const router = vi.hoisted(() => ({ current: null as unknown }));

vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  usePathname: () => '/fr/dashboard',
  useRouter: () => router.current,
}));

const SESSION = {
  session: { id: 's1', userId: 'u1' },
  user: { id: 'u1', name: 'Léa Martin', email: 'lea@example.com' },
};

let fetchMock: ReturnType<typeof stubApi>;
let routerMock: ReturnType<typeof mockRouter>;

beforeEach(() => {
  fetchMock = stubApi();
  routerMock = mockRouter();
  router.current = routerMock;
});

function answerSessionAndWorkflows() {
  fetchMock
    .mockResolvedValueOnce(Response.json(SESSION))
    .mockResolvedValueOnce(Response.json([WORKFLOW]));
}

test('greets the signed-in user from the session', async () => {
  answerSessionAndWorkflows();
  renderInLocale(<DashboardPage />);

  expect((await screen.findByRole('heading', { level: 1 })).textContent).toBe(
    'Bonjour Léa Martin',
  );
  const request = requestOf(fetchMock);
  expect(request.url).toBe(`${API_URL}/api/auth/get-session`);
  expect(request.init?.credentials).toBe('include');
});

test('lists the workflows once the session is known', async () => {
  answerSessionAndWorkflows();
  renderInLocale(<DashboardPage />);

  expect(await screen.findByText(WORKFLOW.name)).toBeDefined();
  const request = requestOf(fetchMock, 1);
  expect(request.url).toBe(`${API_URL}/workflows`);
  expect(request.init?.credentials).toBe('include');
});

test('sends a visitor without a session to the sign-in page', async () => {
  fetchMock.mockResolvedValue(Response.json(null, { status: 200 }));
  renderInLocale(<DashboardPage />);

  await vi.waitFor(() =>
    expect(routerMock.replace).toHaveBeenCalledWith('/fr/sign-in'),
  );
  expect(screen.queryByRole('heading', { level: 1 })).toBeNull();
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

test('signs out and goes back to the sign-in page', async () => {
  answerSessionAndWorkflows();
  renderInLocale(<DashboardPage />);
  await screen.findByText(WORKFLOW.name);
  fetchMock.mockResolvedValueOnce(Response.json({ success: true }));

  fireEvent.click(
    await screen.findByRole('button', { name: 'Se déconnecter' }),
  );

  await vi.waitFor(() =>
    expect(routerMock.replace).toHaveBeenCalledWith('/fr/sign-in'),
  );
  const request = requestOf(fetchMock, 2);
  expect(request.url).toBe(`${API_URL}/api/auth/sign-out`);
  expect(request.init?.method).toBe('POST');
  expect(request.init?.credentials).toBe('include');
});

test('stays on the page and says so when the server cannot be reached', async () => {
  fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
  renderInLocale(<DashboardPage />);

  expect((await screen.findByRole('alert')).textContent).toBe(
    'Serveur injoignable. Réessayez plus tard.',
  );
  expect(routerMock.replace).not.toHaveBeenCalled();
});

test('renders the page in English', async () => {
  answerSessionAndWorkflows();
  renderInLocale(<DashboardPage />, 'en');

  expect((await screen.findByRole('heading', { level: 1 })).textContent).toBe(
    'Hello Léa Martin',
  );
  expect(screen.getByRole('button', { name: 'Sign out' })).toBeDefined();
});
