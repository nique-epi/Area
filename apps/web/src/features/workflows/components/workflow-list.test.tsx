import { fireEvent, screen, within } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import { WorkflowList } from '@/features/workflows/components/workflow-list';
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

const MAIL = WORKFLOW;
const ISSUE = {
  ...MAIL,
  id: 'w2',
  name: 'Issue vers Drive',
  enabled: false,
};

let fetchMock: ReturnType<typeof stubApi>;
let routerMock: ReturnType<typeof mockRouter>;

beforeEach(() => {
  fetchMock = stubApi();
  routerMock = mockRouter();
  router.current = routerMock;
});

function isOn(name: string) {
  return screen.getByRole('switch', { name }).getAttribute('aria-checked');
}

async function renderList() {
  fetchMock.mockResolvedValueOnce(Response.json([MAIL, ISSUE]));
  renderInLocale(<WorkflowList />);
  await screen.findByRole('switch', { name: MAIL.name });
}

test('lists the workflows of the API with their name and state', async () => {
  await renderList();

  const [mail, issue] = screen.getAllByRole('listitem');
  expect(within(mail).getByText('Mail vers Discord')).toBeDefined();
  expect(within(mail).getByText('Actif')).toBeDefined();
  expect(isOn(MAIL.name)).toBe('true');
  expect(within(issue).getByText('Issue vers Drive')).toBeDefined();
  expect(within(issue).getByText('Inactif')).toBeDefined();
  expect(isOn(ISSUE.name)).toBe('false');

  const request = requestOf(fetchMock);
  expect(request.url).toBe(`${API_URL}/workflows`);
  expect(request.init?.credentials).toBe('include');
});

test('says so when the user has no workflow', async () => {
  fetchMock.mockResolvedValueOnce(Response.json([]));
  renderInLocale(<WorkflowList />);

  expect(
    await screen.findByText("Vous n'avez pas encore de workflow."),
  ).toBeDefined();
  expect(screen.queryByRole('list')).toBeNull();
});

test.each([
  [
    'a server error',
    () => Promise.resolve(new Response(null, { status: 500 })),
    'Une erreur est survenue. Réessayez.',
  ],
  [
    'an unreachable server',
    () => Promise.reject(new TypeError('Failed to fetch')),
    'Serveur injoignable. Réessayez plus tard.',
  ],
])('shows %s instead of an empty list', async (_case, answer, message) => {
  fetchMock.mockImplementationOnce(answer);
  renderInLocale(<WorkflowList />);

  expect((await screen.findByRole('alert')).textContent).toBe(message);
  expect(screen.queryByText("Vous n'avez pas encore de workflow.")).toBeNull();
  expect(screen.queryByRole('status')).toBeNull();
});

test.each([
  [MAIL, false],
  [ISSUE, true],
])('changes the state of $name through the API', async (workflow, enabled) => {
  await renderList();
  fetchMock.mockResolvedValueOnce(Response.json({ ...workflow, enabled }));

  fireEvent.click(screen.getByRole('switch', { name: workflow.name }));

  await vi.waitFor(() => expect(isOn(workflow.name)).toBe(String(enabled)));
  const request = requestOf(fetchMock, 1);
  expect(request.url).toBe(`${API_URL}/workflows/${workflow.id}`);
  expect(request.init?.method).toBe('PATCH');
  expect(request.init?.credentials).toBe('include');
  expect(request.body).toEqual({ enabled });
});

test('keeps the server state until the API answers, and sends one request', async () => {
  await renderList();
  let answer: (response: Response) => void = () => {};
  fetchMock.mockReturnValueOnce(
    new Promise((resolve) => {
      answer = resolve;
    }),
  );
  const mailSwitch = screen.getByRole('switch', { name: MAIL.name });

  fireEvent.click(mailSwitch);
  fireEvent.click(mailSwitch);

  expect(isOn(MAIL.name)).toBe('true');
  expect(mailSwitch.getAttribute('aria-disabled')).toBe('true');
  expect(fetchMock).toHaveBeenCalledTimes(2);

  answer(Response.json({ ...MAIL, enabled: false }));
  await vi.waitFor(() => expect(isOn(MAIL.name)).toBe('false'));
  expect(mailSwitch.getAttribute('aria-disabled')).toBeNull();
});

test.each([
  ['was not applied', true],
  ['was applied before the failure', false],
])(
  'shows the failure and the state of the server when the change %s',
  async (_case, saved) => {
    await renderList();
    fetchMock
      .mockResolvedValueOnce(new Response(null, { status: 500 }))
      .mockResolvedValueOnce(Response.json({ ...MAIL, enabled: saved }));

    fireEvent.click(screen.getByRole('switch', { name: MAIL.name }));

    const [mail, issue] = screen.getAllByRole('listitem');
    expect((await within(mail).findByRole('alert')).textContent).toBe(
      'Une erreur est survenue. Réessayez.',
    );
    expect(within(issue).queryByRole('alert')).toBeNull();
    await vi.waitFor(() => expect(isOn(MAIL.name)).toBe(String(saved)));
    expect(requestOf(fetchMock, 2).url).toBe(`${API_URL}/workflows/${MAIL.id}`);
    expect(requestOf(fetchMock, 2).init?.method).toBe('GET');
  },
);

test('keeps the last known state when the server cannot be reached', async () => {
  await renderList();
  fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));

  fireEvent.click(screen.getByRole('switch', { name: MAIL.name }));

  expect((await screen.findByRole('alert')).textContent).toBe(
    'Serveur injoignable. Réessayez plus tard.',
  );
  expect(isOn(MAIL.name)).toBe('true');
});

test('goes to the sign-in page when the session has expired', async () => {
  await renderList();
  fetchMock.mockResolvedValueOnce(new Response(null, { status: 401 }));

  fireEvent.click(screen.getByRole('switch', { name: MAIL.name }));

  await vi.waitFor(() =>
    expect(routerMock.replace).toHaveBeenCalledWith('/fr/sign-in'),
  );
  expect(isOn(MAIL.name)).toBe('true');
});

test('goes to the sign-in page when the list is refused without a session', async () => {
  fetchMock.mockResolvedValueOnce(new Response(null, { status: 401 }));
  renderInLocale(<WorkflowList />);

  await vi.waitFor(() =>
    expect(routerMock.replace).toHaveBeenCalledWith('/fr/sign-in'),
  );
});

test('renders the list in English', async () => {
  fetchMock.mockResolvedValueOnce(Response.json([MAIL, ISSUE]));
  renderInLocale(<WorkflowList />, 'en');

  expect(screen.getByRole('heading', { name: 'Your workflows' })).toBeDefined();
  expect(await screen.findByText('On')).toBeDefined();
  expect(screen.getByText('Off')).toBeDefined();
});
