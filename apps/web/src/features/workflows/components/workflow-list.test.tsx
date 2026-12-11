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
import { setApiBaseUrl } from '@/lib/api-client';
import { type ApiServer, type Reply, startApiServer } from '@/test/api-server';
import { renderAtPath } from '@/test/routed';
import { WORKFLOW } from '@/test/support';

const MAIL = WORKFLOW;
const ISSUE = {
  ...MAIL,
  id: '7d2e4a10-8f35-4c6b-a1d9-2e3f4a5b6c02',
  name: 'Issue vers Drive',
  enabled: false,
};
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
    status: 200,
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
  answerList = () => ({ status: 200, body: saved });
  answerChange = (save) => save();
  server = await startApiServer({
    'GET /api/auth/get-session': () => ({
      status: 200,
      body: {
        session: { id: 's1', userId: 'u1' },
        user: { id: 'u1', name: 'Léa Martin', email: 'lea@example.test' },
      },
    }),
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

async function findSwitch(name: string) {
  return screen.findByRole('switch', { name });
}

function isOn(name: string) {
  return screen.getByRole('switch', { name }).getAttribute('aria-checked');
}

function rowOf(name: string) {
  const row = screen.getByText(name).closest('li');
  if (!row) throw new Error(`no row for ${name}`);
  return within(row);
}

function changes() {
  return server.requests.filter(({ method }) => method === 'PATCH');
}

test('lists the workflows of the API with their name and state', async () => {
  openPage();
  await findSwitch(MAIL.name);

  expect(rowOf(MAIL.name).getByText('Actif')).toBeDefined();
  expect(isOn(MAIL.name)).toBe('true');
  expect(rowOf(ISSUE.name).getByText('Inactif')).toBeDefined();
  expect(isOn(ISSUE.name)).toBe('false');
});

test('says so when the user has no workflow', async () => {
  saved = [];
  openPage();

  expect(await screen.findByText(EMPTY_TEXT)).toBeDefined();
  expect(screen.queryAllByRole('switch')).toEqual([]);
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

test.each([
  [MAIL, false, 'Inactif'],
  [ISSUE, true, 'Actif'],
])(
  'switches $name, and the new state survives a reload',
  async (workflow, enabled, label) => {
    openPage();
    fireEvent.click(await findSwitch(workflow.name));

    await waitFor(() => expect(isOn(workflow.name)).toBe(String(enabled)));
    expect(rowOf(workflow.name).getByText(label)).toBeDefined();
    expect(changes()).toEqual([
      {
        method: 'PATCH',
        path: `/workflows/${workflow.id}`,
        body: { enabled },
      },
    ]);

    cleanup();
    openPage();
    await findSwitch(workflow.name);
    expect(isOn(workflow.name)).toBe(String(enabled));
  },
);

test('shows the state the server answers, not the one that was asked for', async () => {
  answerChange = () => ({ status: 200, body: MAIL });
  openPage();
  const mailSwitch = await findSwitch(MAIL.name);
  fireEvent.click(mailSwitch);

  expect(mailSwitch.getAttribute('aria-disabled')).toBe('true');
  await waitFor(() =>
    expect(mailSwitch.getAttribute('aria-disabled')).toBeNull(),
  );
  expect(isOn(MAIL.name)).toBe('true');
});

test('keeps the server state and the focus until the API answers, and sends one request', async () => {
  let release = () => {};
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  answerChange = async (save) => {
    await released;
    return save();
  };
  openPage();
  const mailSwitch = await findSwitch(MAIL.name);
  mailSwitch.focus();

  fireEvent.click(mailSwitch);
  fireEvent.click(mailSwitch);
  await waitFor(() => expect(changes()).not.toEqual([]));

  expect(isOn(MAIL.name)).toBe('true');
  expect(mailSwitch.getAttribute('aria-disabled')).toBe('true');
  expect(mailSwitch.hasAttribute('disabled')).toBe(false);
  expect(document.activeElement).toBe(mailSwitch);

  release();
  await waitFor(() => expect(isOn(MAIL.name)).toBe('false'));
  await waitFor(() =>
    expect(mailSwitch.getAttribute('aria-disabled')).toBeNull(),
  );
  expect(changes()).toHaveLength(1);
});

test.each([
  ['was not saved', false, 'true'],
  ['was saved before the failure', true, 'false'],
])(
  'shows the failure and the state of the server when the change %s',
  async (_case, isSaved, state) => {
    answerChange = (save) => {
      if (isSaved) save();
      return SERVER_ERROR;
    };
    openPage();
    fireEvent.click(await findSwitch(MAIL.name));

    await screen.findByRole('alert');
    expect(rowOf(MAIL.name).getByRole('alert').textContent).toBe(
      'Une erreur est survenue. Réessayez.',
    );
    expect(rowOf(ISSUE.name).queryByRole('alert')).toBeNull();
    await waitFor(() =>
      expect(
        screen
          .getByRole('switch', { name: MAIL.name })
          .getAttribute('aria-disabled'),
      ).toBeNull(),
    );
    expect(isOn(MAIL.name)).toBe(state);
  },
);

test('keeps the last known state when the server cannot be reached', async () => {
  openPage();
  const mailSwitch = await findSwitch(MAIL.name);
  await server.close();
  fireEvent.click(mailSwitch);

  expect((await screen.findByRole('alert')).textContent).toBe(
    'Serveur injoignable. Réessayez plus tard.',
  );
  expect(isOn(MAIL.name)).toBe('true');
});

test('goes to the sign-in page when the session ends before a change', async () => {
  answerChange = () => NO_SESSION;
  const { visits } = openPage();
  fireEvent.click(await findSwitch(MAIL.name));

  await waitFor(() => expect(visits).toEqual(['/fr/sign-in']));
  expect(isOn(MAIL.name)).toBe('true');
});

test('goes to the sign-in page when the list is refused without a session', async () => {
  answerList = () => NO_SESSION;
  const { visits } = openPage();

  await waitFor(() => expect(visits).toEqual(['/fr/sign-in']));
});

test('renders the list in English', async () => {
  openPage('en');
  await findSwitch(MAIL.name);

  expect(screen.getByRole('heading', { name: 'Your workflows' })).toBeDefined();
  expect(rowOf(MAIL.name).getByText('On')).toBeDefined();
  expect(rowOf(ISSUE.name).getByText('Off')).toBeDefined();
});
