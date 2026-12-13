import {
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import type { Locale } from 'next-intl';
import { afterEach, beforeEach, expect, test } from 'vitest';
import DashboardPage from '@/app/[locale]/dashboard/page';
import { setApiBaseUrl, type WorkflowDto } from '@/lib/api-client';
import { type ApiServer, type Reply, startApiServer } from '@/test/api-server';
import { renderAtPath } from '@/test/routed';
import { SESSION } from '@/test/session';

const MAIL: WorkflowDto = {
  id: '0b9c1f6e-3c1d-4a53-9d0e-5f6a7b8c9d01',
  name: 'Mail vers Discord',
  definition: { nodes: [] },
  enabled: true,
  createdAt: '2026-12-10T10:00:00.000Z',
  updatedAt: '2026-12-10T10:00:00.000Z',
};
const ISSUE = {
  ...MAIL,
  id: '7d2e4a10-8f35-4c6b-a1d9-2e3f4a5b6c02',
  name: 'Issue vers Drive',
  enabled: false,
};
const OK_STATUS = 200;
const CHANGE_METHOD = 'PATCH';
const ONE_HOUR_MS = 3_600_000;
const STATE_LABEL = /^(Actif|Inactif)$/;
const EMPTY_TEXT = "Vous n'avez pas encore de workflow.";
const SERVER_ERROR: Reply = {
  status: 500,
  body: { statusCode: 500, message: 'Internal server error' },
};
const NO_SESSION: Reply = {
  status: 401,
  body: { statusCode: 401, message: 'Unauthorized' },
};

let server: ApiServer;
let saved: (typeof MAIL)[];
let answerList: () => Reply;
let answerChange: (save: () => Reply) => Reply | Promise<Reply>;

function routesOf(id: string) {
  const read = () => ({
    status: OK_STATUS,
    body: saved.find((workflow) => workflow.id === id),
  });
  return {
    [`GET /workflows/${id}`]: read,
    [`PATCH /workflows/${id}`]: (change: unknown) =>
      answerChange(() => {
        saved = saved.map((workflow) =>
          workflow.id === id
            ? { ...workflow, ...(change as { enabled: boolean }) }
            : workflow,
        );
        return read();
      }),
  };
}

beforeEach(async () => {
  saved = [MAIL, ISSUE];
  answerList = () => ({ status: OK_STATUS, body: { workflows: saved } });
  answerChange = (save) => save();
  server = await startApiServer({
    'GET /api/auth/get-session': () => SESSION,
    'GET /workflows': () => answerList(),
    ...routesOf(MAIL.id),
    ...routesOf(ISSUE.id),
  });
  setApiBaseUrl(server.url);
});

afterEach(() => server.close());

function openPage(locale: Locale = 'fr') {
  return renderAtPath(<DashboardPage />, `/${locale}/dashboard`, locale);
}

async function findMenuButton(name: string) {
  return screen.findByRole('button', { name: `Actions pour ${name}` });
}

async function openMenu(name: string) {
  const button = await findMenuButton(name);
  button.focus();
  fireEvent.keyDown(button, { key: 'Enter' });
  return screen.findByRole('menuitem');
}

async function choose(name: string, action: string) {
  const item = await openMenu(name);
  expect(item.textContent).toBe(action);
  fireEvent.click(item);
}

async function waitUntilAnswered(name: string) {
  const button = await findMenuButton(name);
  await waitFor(() => expect(button.getAttribute('aria-busy')).toBeNull());
}

function rowOf(name: string) {
  const row = screen.getByText(name).closest('li');
  if (!row) throw new Error(`no row for ${name}`);
  return within(row);
}

function stateOf(name: string) {
  return rowOf(name).getByText(STATE_LABEL).textContent;
}

function changes() {
  return server.requests.filter(({ method }) => method === CHANGE_METHOD);
}

test('lists the workflows of the API with their name, state and dates', async () => {
  openPage();
  await findMenuButton(MAIL.name);

  expect(stateOf(MAIL.name)).toBe('Actif');
  expect(stateOf(ISSUE.name)).toBe('Inactif');
  expect(rowOf(MAIL.name).getByText('Créé le 10 décembre 2026')).toBeDefined();
});

test('links each workflow to the editor, and offers to create one', async () => {
  openPage();
  await findMenuButton(MAIL.name);

  expect(
    screen.getByRole('link', { name: MAIL.name }).getAttribute('href'),
  ).toBe(`/fr/workflows/edit?id=${MAIL.id}`);
  expect(
    screen.getByRole('link', { name: 'Nouveau workflow' }).getAttribute('href'),
  ).toBe('/fr/workflows/new');
});

test('says so when the user has no workflow', async () => {
  saved = [];
  openPage();

  expect(await screen.findByText(EMPTY_TEXT)).toBeDefined();
  expect(screen.queryByRole('button', { name: /^Actions/ })).toBeNull();
});

test('shows a failure to load instead of an empty list', async () => {
  answerList = () => SERVER_ERROR;
  openPage();

  expect((await screen.findByRole('alert')).textContent).toBe(
    'Une erreur est survenue. Réessayez.',
  );
  expect(screen.queryByText(EMPTY_TEXT)).toBeNull();
  expect(screen.queryByRole('status')).toBeNull();
});

test('loads the list again on demand once the server answers', async () => {
  answerList = () => SERVER_ERROR;
  openPage();
  const retry = await screen.findByRole('button', { name: 'Réessayer' });

  answerList = () => ({ status: OK_STATUS, body: { workflows: saved } });
  fireEvent.click(retry);

  expect(await findMenuButton(MAIL.name)).toBeDefined();
  expect(screen.queryByRole('alert')).toBeNull();
  expect(screen.queryByRole('button', { name: 'Réessayer' })).toBeNull();
});

test('deactivates then activates a workflow from its menu', async () => {
  openPage();
  await choose(MAIL.name, 'Désactiver');
  await waitFor(() => expect(stateOf(MAIL.name)).toBe('Inactif'));
  await waitUntilAnswered(MAIL.name);

  await choose(MAIL.name, 'Activer');
  await waitFor(() => expect(stateOf(MAIL.name)).toBe('Actif'));

  expect(stateOf(ISSUE.name)).toBe('Inactif');
  expect(changes()).toEqual(
    [false, true].map((enabled) => ({
      method: 'PATCH',
      path: `/workflows/${MAIL.id}`,
      body: { enabled },
    })),
  );
});

test('keeps the new state after a reload', async () => {
  openPage();
  await choose(MAIL.name, 'Désactiver');
  await waitFor(() => expect(stateOf(MAIL.name)).toBe('Inactif'));

  cleanup();
  openPage();
  await findMenuButton(MAIL.name);
  expect(stateOf(MAIL.name)).toBe('Inactif');
});

test('reads a modification date ahead of the browser clock as now', async () => {
  const oneHourAhead = new Date(Date.now() + ONE_HOUR_MS).toISOString();
  saved = [{ ...MAIL, updatedAt: oneHourAhead }];
  openPage();
  await findMenuButton(MAIL.name);

  expect(rowOf(MAIL.name).getByText('Modifié maintenant')).toBeDefined();
});

test('shows the dates in the menu, under a separator, as plain text', async () => {
  saved = [{ ...MAIL, updatedAt: new Date().toISOString() }];
  openPage();
  await openMenu(MAIL.name);

  const menu = within(screen.getByRole('menu'));
  const dates = menu.getByText('Créé le 10 déc. 2026');
  expect(menu.getByText('Modifié maintenant')).toBeDefined();
  expect(
    menu.getByRole('separator').compareDocumentPosition(dates) &
      Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
  expect(menu.getAllByRole('menuitem').map((item) => item.textContent)).toEqual(
    ['Désactiver'],
  );
});

test('shows the state the server answers, not the one that was asked for', async () => {
  answerChange = () => ({ status: OK_STATUS, body: MAIL });
  openPage();
  await choose(MAIL.name, 'Désactiver');

  await waitFor(() => expect(changes()).toHaveLength(1));
  await waitUntilAnswered(MAIL.name);
  expect(stateOf(MAIL.name)).toBe('Actif');
});

test('keeps the server state until the API answers, and sends one request', async () => {
  let release = () => {};
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  answerChange = async (save) => {
    await released;
    return save();
  };
  openPage();
  await choose(MAIL.name, 'Désactiver');
  await waitFor(() => expect(changes()).toHaveLength(1));
  expect(stateOf(MAIL.name)).toBe('Actif');

  const item = await openMenu(MAIL.name);
  expect(item.getAttribute('aria-disabled')).toBe('true');
  fireEvent.click(item);

  release();
  await waitFor(() => expect(stateOf(MAIL.name)).toBe('Inactif'));
  expect(changes()).toHaveLength(1);
});

test('gives the focus back to the menu button once an action is chosen', async () => {
  openPage();
  await choose(MAIL.name, 'Désactiver');

  const button = await findMenuButton(MAIL.name);
  await waitFor(() => expect(document.activeElement).toBe(button));
  expect(screen.queryByRole('menu')).toBeNull();
});

test.each([
  ['was not saved', false, 'Actif'],
  ['was saved before the failure', true, 'Inactif'],
])(
  'shows the failure and the state of the server when the change %s',
  async (_case, isSaved, state) => {
    answerChange = (save) => {
      if (isSaved) save();
      return SERVER_ERROR;
    };
    openPage();
    await choose(MAIL.name, 'Désactiver');

    await screen.findByRole('alert');
    expect(rowOf(MAIL.name).getByRole('alert').textContent).toBe(
      'Une erreur est survenue. Réessayez.',
    );
    expect(rowOf(ISSUE.name).queryByRole('alert')).toBeNull();
    await waitUntilAnswered(MAIL.name);
    expect(stateOf(MAIL.name)).toBe(state);
  },
);

test('keeps the last known state when the server cannot be reached', async () => {
  openPage();
  await findMenuButton(MAIL.name);
  await server.close();
  await choose(MAIL.name, 'Désactiver');

  expect((await screen.findByRole('alert')).textContent).toBe(
    'Serveur injoignable. Réessayez plus tard.',
  );
  expect(stateOf(MAIL.name)).toBe('Actif');
});

test('goes to the sign-in page when the session ends before a change', async () => {
  answerChange = () => NO_SESSION;
  const { visits } = openPage();
  await choose(MAIL.name, 'Désactiver');

  await waitFor(() => expect(visits).toEqual(['/fr/sign-in']));
  expect(stateOf(MAIL.name)).toBe('Actif');
});

test('goes to the sign-in page when the list is refused without a session', async () => {
  answerList = () => NO_SESSION;
  const { visits } = openPage();

  await waitFor(() => expect(visits).toEqual(['/fr/sign-in']));
});

test('renders the list and its menu in English', async () => {
  openPage('en');
  const button = await screen.findByRole('button', {
    name: `Actions for ${MAIL.name}`,
  });

  expect(screen.getByRole('heading', { name: 'Your workflows' })).toBeDefined();
  expect(rowOf(MAIL.name).getByText('Active')).toBeDefined();
  expect(rowOf(ISSUE.name).getByText('Inactive')).toBeDefined();
  expect(rowOf(MAIL.name).getByText('Created December 10, 2026')).toBeDefined();
  fireEvent.keyDown(button, { key: 'Enter' });
  expect((await screen.findByRole('menuitem')).textContent).toBe('Deactivate');
});
