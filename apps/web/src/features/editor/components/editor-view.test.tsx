import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import type { Locale } from 'next-intl';
import { afterEach, beforeEach, expect, test } from 'vitest';
import EditWorkflowPage from '@/app/[locale]/workflows/edit/page';
import NewWorkflowPage from '@/app/[locale]/workflows/new/page';
import {
  type CatalogServiceDto,
  type LibraryCreateBodyDefinition,
  setApiBaseUrl,
  type WorkflowDto,
} from '@/lib/api-client';
import { type ApiServer, type Reply, startApiServer } from '@/test/api-server';
import { SERVICES } from '@/test/catalogue';
import { renderAtPath } from '@/test/routed';
import { SESSION } from '@/test/session';

const DEFINITION: LibraryCreateBodyDefinition = {
  nodes: [
    {
      id: 'trigger',
      type: 'trigger',
      service: 'github',
      action: 'issue_opened',
      parameters: { repository: 'nique-epi/Area' },
      next: 'node_4',
    },
    {
      id: 'node_4',
      type: 'condition',
      reference: { node: 'trigger', key: 'title' },
      operator: 'contains',
      value: 'urgent',
      then: 'node_2',
      else: null,
    },
    {
      id: 'node_2',
      type: 'reaction',
      service: 'discord',
      reaction: 'send_message',
      parameters: { text: 'Issue {{ trigger.title }}' },
      next: 'node_3',
    },
    {
      id: 'node_3',
      type: 'reaction',
      service: 'github',
      reaction: 'comment_issue',
      parameters: { body: 'Sent' },
      next: null,
    },
  ],
};
const WORKFLOW: WorkflowDto = {
  id: '0b9c1f6e-3c1d-4a53-9d0e-5f6a7b8c9d01',
  name: 'Issue urgente',
  definition: DEFINITION,
  enabled: true,
  createdAt: '2026-12-10T10:00:00.000Z',
  updatedAt: '2026-12-10T10:00:00.000Z',
};

let server: ApiServer;
let services: CatalogServiceDto[];
let answerRead: () => Reply;
let answerSave: (status: number) => Reply;

beforeEach(async () => {
  services = SERVICES;
  answerRead = () => ({ status: 200, body: WORKFLOW });
  answerSave = (status) => ({ status, body: WORKFLOW });
  server = await startApiServer({
    'GET /api/auth/get-session': () => SESSION,
    'GET /services': () => ({ status: 200, body: { services } }),
    'POST /workflows': () => answerSave(201),
    [`GET /workflows/${WORKFLOW.id}`]: () => answerRead(),
    [`PATCH /workflows/${WORKFLOW.id}`]: () => answerSave(200),
  });
  setApiBaseUrl(server.url);
});

afterEach(() => server.close());

function refusal(...problems: { path: string; message: string }[]): Reply {
  return {
    status: 400,
    body: {
      statusCode: 400,
      error: 'Bad Request',
      message: 'the workflow definition is invalid',
      problems,
    },
  };
}

async function openNew(locale: Locale = 'fr') {
  const view = renderAtPath(
    <NewWorkflowPage />,
    `/${locale}/workflows/new`,
    locale,
  );
  await screen.findByRole('textbox', { name: /^(Nom du|Workflow) / });
  return view;
}

function openSaved(query = `?id=${WORKFLOW.id}`) {
  return renderAtPath(<EditWorkflowPage />, `/fr/workflows/edit${query}`);
}

async function openSavedForm() {
  const view = openSaved();
  await screen.findByRole('textbox', { name: 'Nom du workflow' });
  return view;
}

const REPEAT = '{{ trigger.number }}';

function openSavedWithRepeat() {
  const [trigger, condition, message, comment] = DEFINITION.nodes;
  answerRead = () => ({
    status: 200,
    body: {
      ...WORKFLOW,
      definition: {
        nodes: [
          trigger,
          condition,
          { ...message, parameters: { text: 'Hello', repeat: REPEAT } },
          comment,
        ],
      },
    },
  });
  return openSavedForm();
}

function write(field: HTMLElement, value: string) {
  fireEvent.change(field, { target: { value } });
}

function choose(select: HTMLElement, option: string) {
  const { value } = within(select).getByRole<HTMLOptionElement>('option', {
    name: option,
  });
  write(select, value);
}

function reaction(number: number) {
  return within(screen.getByRole('listitem', { name: `Réaction ${number}` }));
}

function list(name: string) {
  return within(screen.getByRole('region', { name }));
}

function press(name: string) {
  const button = screen.getByRole('button', { name });
  button.focus();
  fireEvent.click(button);
}

function sent(method: string) {
  return server.requests.filter((request) => request.method === method);
}

function sentNodes(method: string) {
  const [{ body }] = sent(method);
  return (body as { definition: LibraryCreateBodyDefinition }).definition.nodes;
}

function settle() {
  return new Promise((resolve) => setTimeout(resolve, 100));
}

function fillTrigger() {
  choose(
    screen.getByRole('combobox', { name: 'Action qui déclenche le workflow' }),
    'Issue opened',
  );
  write(screen.getByRole('textbox', { name: 'Repository' }), 'nique-epi/Area');
}

function fillMessage(number: number, text: string) {
  choose(
    reaction(number).getByRole('combobox', { name: 'Réaction à exécuter' }),
    'Send a message',
  );
  write(reaction(number).getByRole('textbox', { name: 'Text' }), text);
}

test('creates a workflow with a condition and a reaction in each branch', async () => {
  const { visits } = await openNew();
  write(screen.getByRole('textbox', { name: 'Nom du workflow' }), 'Alerte');
  fillTrigger();
  fillMessage(1, 'Urgent');
  choose(reaction(1).getByRole('combobox', { name: /^Mood/ }), 'urgent');
  write(reaction(1).getByRole('spinbutton', { name: /^Repeat/ }), '2');
  choose(reaction(1).getByRole('combobox', { name: /^Silent/ }), 'Faux');
  press('Ajouter une condition');
  choose(
    screen.getByRole('combobox', { name: 'Donnée à comparer' }),
    'Quand : Issue number',
  );
  choose(
    screen.getByRole('combobox', { name: 'Comparaison' }),
    'Est supérieur à',
  );
  write(screen.getByRole('spinbutton', { name: 'Valeur' }), '42');
  fireEvent.click(
    list('Sinon').getByRole('button', { name: 'Ajouter une réaction' }),
  );
  fillMessage(2, 'Calme');
  press('Enregistrer');

  await waitFor(() => expect(visits).toEqual(['/fr/dashboard']));
  expect(sent('POST')).toEqual([
    {
      method: 'POST',
      path: '/workflows',
      body: {
        name: 'Alerte',
        definition: {
          nodes: [
            {
              id: 'trigger',
              type: 'trigger',
              service: 'github',
              action: 'issue_opened',
              parameters: { repository: 'nique-epi/Area' },
              next: 'node_3',
            },
            {
              id: 'node_3',
              type: 'condition',
              reference: { node: 'trigger', key: 'number' },
              operator: 'greater_than',
              value: 42,
              then: 'node_2',
              else: 'node_4',
            },
            {
              id: 'node_2',
              type: 'reaction',
              service: 'discord',
              reaction: 'send_message',
              parameters: {
                text: 'Urgent',
                mood: 'urgent',
                repeat: 2,
                silent: false,
              },
              next: null,
            },
            {
              id: 'node_4',
              type: 'reaction',
              service: 'discord',
              reaction: 'send_message',
              parameters: { text: 'Calme' },
              next: null,
            },
          ],
        },
      },
    },
  ]);
});

test('sends nothing while a required field is empty', async () => {
  await openNew();
  write(screen.getByRole('textbox', { name: 'Nom du workflow' }), 'Alerte');
  press('Enregistrer');
  await settle();

  expect(sent('POST')).toEqual([]);
  expect(
    screen
      .getByRole('combobox', { name: 'Action qui déclenche le workflow' })
      .matches(':invalid'),
  ).toBe(true);
});

test('reopens a saved workflow and saves it unchanged', async () => {
  const { visits } = await openSavedForm();

  expect(
    reaction(1).getByRole<HTMLTextAreaElement>('textbox', { name: 'Text' })
      .value,
  ).toBe('Issue {{ trigger.title }}');
  expect(
    screen.getByRole<HTMLInputElement>('textbox', { name: 'Valeur' }).value,
  ).toBe('urgent');
  press('Enregistrer');

  await waitFor(() => expect(visits).toEqual(['/fr/dashboard']));
  expect(sent('PATCH')).toEqual([
    {
      method: 'PATCH',
      path: `/workflows/${WORKFLOW.id}`,
      body: { name: WORKFLOW.name, definition: DEFINITION },
    },
  ]);
});

test('shows a number fed by a reference as text', async () => {
  await openSavedWithRepeat();

  expect(
    reaction(1).getByRole<HTMLTextAreaElement>('textbox', { name: /^Repeat/ })
      .value,
  ).toBe(REPEAT);
});

test('feeds a number and a boolean of a new workflow with references', async () => {
  const { visits } = await openNew();
  write(screen.getByRole('textbox', { name: 'Nom du workflow' }), 'Alerte');
  fillTrigger();
  fillMessage(1, 'Issue {{ trigger.title }}');
  press('Utiliser une référence pour « Repeat »');
  write(
    reaction(1).getByRole('textbox', { name: /^Repeat/ }),
    '{{ trigger.number }}',
  );
  press('Utiliser une référence pour « Silent »');
  write(
    reaction(1).getByRole('textbox', { name: /^Silent/ }),
    '{{ trigger.locked }}',
  );

  expect(
    reaction(1).getAllByText(
      /Reprend une donnée d'une étape précédente, par exemple \{\{ trigger\.number \}\}\./,
    ),
  ).toHaveLength(2);
  press('Enregistrer');

  await waitFor(() => expect(visits).toEqual(['/fr/dashboard']));
  expect(sentNodes('POST')[1]).toEqual(
    expect.objectContaining({
      parameters: {
        text: 'Issue {{ trigger.title }}',
        repeat: '{{ trigger.number }}',
        silent: '{{ trigger.locked }}',
      },
    }),
  );
});

test('goes back to a fixed value and drops the reference it cannot show', async () => {
  const { visits } = await openSavedWithRepeat();
  press('Saisir une valeur pour « Repeat »');

  const field = reaction(1).getByRole<HTMLInputElement>('spinbutton', {
    name: /^Repeat/,
  });
  expect(field.value).toBe('');
  expect(document.activeElement).toBe(
    screen.getByRole('button', {
      name: 'Utiliser une référence pour « Repeat »',
    }),
  );
  press('Enregistrer');

  await waitFor(() => expect(visits).toEqual(['/fr/dashboard']));
  expect(sentNodes('PATCH')[2]).toEqual(
    expect.objectContaining({ parameters: { text: 'Hello' } }),
  );
});

test('keeps a number written in reference mode when going back to a fixed value', async () => {
  await openNew();
  fillTrigger();
  fillMessage(1, 'Hello');
  press('Utiliser une référence pour « Repeat »');
  write(reaction(1).getByRole('textbox', { name: /^Repeat/ }), '3');
  press('Saisir une valeur pour « Repeat »');

  expect(
    reaction(1).getByRole<HTMLInputElement>('spinbutton', { name: /^Repeat/ })
      .value,
  ).toBe('3');
});

test('moves a reaction from the keyboard, keeps the focus and says where it went', async () => {
  await openSavedForm();
  press('Descendre la réaction 1');

  expect(list('Si oui').getAllByRole('listitem')).toHaveLength(2);
  expect(reaction(2).getByRole('textbox', { name: 'Text' })).toBeDefined();
  expect(document.activeElement).toBe(
    screen.getByRole('button', { name: 'Descendre la réaction 2' }),
  );
  expect(
    screen.getByText('Réaction déplacée en position 2, dans « Si oui ».'),
  ).toBeDefined();

  press('Descendre la réaction 2');
  expect(list('Sinon').getAllByRole('listitem')).toHaveLength(1);
  const last = screen.getByRole('button', { name: 'Descendre la réaction 2' });
  expect(document.activeElement).toBe(last);
  expect(last.getAttribute('aria-disabled')).toBe('true');
});

test('never loses the focus when the condition or a reaction is added or removed', async () => {
  await openNew();
  press('Ajouter une condition');
  expect(document.activeElement).toBe(
    screen.getByRole('heading', { name: 'Condition' }),
  );

  press('Supprimer la condition');
  expect(document.activeElement).toBe(
    screen.getByRole('button', { name: 'Ajouter une condition' }),
  );

  press('Ajouter une réaction');
  expect(document.activeElement).toBe(
    screen.getByRole('heading', { name: 'Réaction 2' }),
  );
});

test('names the step each compared value comes from', async () => {
  await openNew();
  fillTrigger();
  fillMessage(1, 'Un');
  press('Ajouter une réaction');
  fillMessage(2, 'Deux');
  press('Ajouter une condition');
  press('Monter la réaction 1');
  press('Monter la réaction 2');

  const compared = screen.getByRole('combobox', { name: 'Donnée à comparer' });
  expect(
    within(compared)
      .getAllByRole('option')
      .map((option) => option.textContent),
  ).toEqual([
    'Choisir…',
    'Quand : Issue title',
    'Quand : Issue number',
    'Quand : Issue is locked',
    'Réaction 1 : Message id',
    'Réaction 2 : Message id',
  ]);
});

test('gives the focus to the add button when a reaction is removed', async () => {
  await openSavedForm();
  press('Supprimer la réaction 2');

  expect(list('Si oui').getAllByRole('listitem')).toHaveLength(1);
  expect(document.activeElement).toBe(
    list('Si oui').getByRole('button', { name: 'Ajouter une réaction' }),
  );
});

test('leaves the drag handle out of the keyboard and screen reader path', async () => {
  const { container } = await openSavedForm();
  await settle();
  const handles = container.querySelectorAll('.cursor-grab');

  expect(handles).toHaveLength(2);
  for (const handle of handles) {
    expect(handle.getAttribute('tabindex')).toBeNull();
    expect(handle.getAttribute('role')).toBeNull();
  }
});

test('shows each refusal of the server next to what it is about', async () => {
  answerSave = () =>
    refusal(
      {
        path: 'definition.nodes.2.parameters.text',
        message: '"trigger" does not publish "author"',
      },
      { path: 'definition.nodes.1.operator', message: 'wrong operator' },
      { path: 'definition.nodes', message: 'too many nodes' },
      { path: 'name', message: 'too long' },
    );
  const { visits } = await openSavedForm();
  press('Enregistrer');

  expect(
    await screen.findByText(/^Le workflow n'est pas enregistré/),
  ).toBeDefined();
  const text = reaction(1).getByRole('textbox', { name: 'Text' });
  expect(text.getAttribute('aria-invalid')).toBe('true');
  expect(reaction(1).getByRole('alert').textContent).toBe(
    'Refusé par le serveur : "trigger" does not publish "author"',
  );
  expect(reaction(2).queryByRole('alert')).toBeNull();
  expect(list('Condition').getByText('wrong operator')).toBeDefined();
  expect(screen.getByText('too many nodes')).toBeDefined();
  expect(
    screen
      .getByRole('textbox', { name: 'Nom du workflow' })
      .getAttribute('aria-invalid'),
  ).toBe('true');
  expect(visits).toEqual([]);
});

test('gives the focus back to the save button after a refusal', async () => {
  answerSave = () => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    return refusal({ path: 'name', message: 'too long' });
  };
  await openSavedForm();
  press('Enregistrer');
  await screen.findByText(/^Le workflow n'est pas enregistré/);

  expect(document.activeElement).toBe(
    screen.getByRole('button', { name: 'Enregistrer' }),
  );
});

test('keeps what was typed when the server cannot be reached', async () => {
  await openSavedForm();
  const name = screen.getByRole<HTMLInputElement>('textbox', {
    name: 'Nom du workflow',
  });
  write(name, 'Autre nom');
  await server.close();
  press('Enregistrer');

  expect((await screen.findByRole('alert')).textContent).toBe(
    'Serveur injoignable. Réessayez plus tard.',
  );
  expect(name.value).toBe('Autre nom');
});

test.each([
  [
    'an unknown workflow',
    () => ({ status: 404 }),
    undefined,
    'Ce workflow est introuvable.',
  ],
  ['a missing id', () => ({ status: 404 }), '', 'Ce workflow est introuvable.'],
  [
    'a definition it cannot read',
    () => ({
      status: 200,
      body: { ...WORKFLOW, definition: { trigger: null, reactions: [] } },
    }),
    undefined,
    "Ce workflow est enregistré dans un format que l'éditeur ne sait pas lire.",
  ],
])('shows no form for %s', async (_case, read, query, message) => {
  answerRead = read;
  openSaved(query);

  expect((await screen.findByRole('alert')).textContent).toBe(message);
  expect(screen.queryByRole('textbox')).toBeNull();
  expect(
    screen
      .getByRole('link', { name: 'Revenir à vos workflows' })
      .getAttribute('href'),
  ).toBe('/fr/dashboard');
});

test('asks for the id as it is written, whatever it holds', async () => {
  openSaved('?id=x%2F..%2Fservices');

  expect((await screen.findByRole('alert')).textContent).toBe(
    'Ce workflow est introuvable.',
  );
  expect(server.requests).toContainEqual({
    method: 'GET',
    path: '/workflows/x%2F..%2Fservices',
    body: null,
  });
});

test('says so when the server offers no service', async () => {
  services = [];
  await openNew();

  expect(screen.getByRole('alert').textContent).toBe(
    "Aucun service n'est disponible pour le moment.",
  );
});

test('renders the editor in English', async () => {
  await openNew('en');

  expect(
    screen.getByRole('heading', { level: 1, name: 'New workflow' }),
  ).toBeDefined();
  expect(screen.getByRole('button', { name: 'Add a condition' })).toBeDefined();
});
