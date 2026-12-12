import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import SignUpPage from '@/app/[locale]/sign-up/page';
import { API_URL, renderInLocale, requestOf, stubApi } from '@/test/support';

vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  usePathname: () => '/fr/sign-up',
}));

let fetchMock: ReturnType<typeof stubApi>;

beforeEach(() => {
  fetchMock = stubApi();
});

function fillAndSubmit() {
  fireEvent.change(screen.getByLabelText('Nom'), {
    target: { value: 'Léa Martin' },
  });
  fireEvent.change(screen.getByLabelText('Email'), {
    target: { value: 'lea@example.com' },
  });
  fireEvent.change(screen.getByLabelText('Mot de passe'), {
    target: { value: 'correct horse' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Créer mon compte' }));
}

test('sends the account to the sign-up route with the confirmation page as callback', async () => {
  fetchMock.mockResolvedValue(
    Response.json({ token: null, user: {} }, { status: 200 }),
  );
  renderInLocale(<SignUpPage />);

  fillAndSubmit();
  await screen.findByRole('heading', { name: 'Vérifiez vos emails' });

  const request = requestOf(fetchMock);
  expect(request.url).toBe(`${API_URL}/api/auth/sign-up/email`);
  expect(request.init?.method).toBe('POST');
  expect(request.init?.credentials).toBe('include');
  expect(request.body).toEqual({
    name: 'Léa Martin',
    email: 'lea@example.com',
    password: 'correct horse',
    callbackURL: `${window.location.origin}/fr/verify-email?verified=1`,
  });
});

test('tells the user where the confirmation link was sent', async () => {
  fetchMock.mockResolvedValue(
    Response.json({ token: null, user: {} }, { status: 200 }),
  );
  renderInLocale(<SignUpPage />);

  fillAndSubmit();

  expect((await screen.findByRole('status')).textContent).toContain(
    'lea@example.com',
  );
  expect(
    screen.getByRole('link', { name: 'Se connecter' }).getAttribute('href'),
  ).toBe('/fr/sign-in');
  expect(
    screen
      .getByRole('link', { name: 'Recevoir un nouveau lien' })
      .getAttribute('href'),
  ).toBe('/fr/verify-email');
});

test('moves focus to the confirmation so keyboard and screen reader users land on it', async () => {
  fetchMock.mockResolvedValue(
    Response.json({ token: null, user: {} }, { status: 200 }),
  );
  renderInLocale(<SignUpPage />);

  fillAndSubmit();

  const heading = await screen.findByRole('heading', {
    name: 'Vérifiez vos emails',
  });
  expect(document.activeElement).toBe(heading);
});

test('shows a password error from the API under the password field', async () => {
  fetchMock.mockResolvedValue(
    Response.json(
      {
        code: 'PASSWORD_TOO_SHORT',
        message: 'Password too short',
      },
      { status: 400 },
    ),
  );
  renderInLocale(<SignUpPage />);

  fillAndSubmit();

  const error = await screen.findByRole('alert');
  expect(error.textContent).toBe('Ce mot de passe est trop court.');
  const password = screen.getByLabelText('Mot de passe');
  expect(password.getAttribute('aria-invalid')).toBe('true');
  expect(password.getAttribute('aria-describedby')).toBe(error.id);
});

test('shows an alert when the server cannot be reached', async () => {
  fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
  renderInLocale(<SignUpPage />);

  fillAndSubmit();

  expect((await screen.findByRole('alert')).textContent).toBe(
    'Serveur injoignable. Réessayez plus tard.',
  );
});

test('renders the page in English', () => {
  renderInLocale(<SignUpPage />, 'en');

  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
    'Create an account',
  );
  expect(screen.getByLabelText('Password')).toBeDefined();
  expect(
    screen.getByRole('button', { name: 'Create my account' }),
  ).toBeDefined();
});
