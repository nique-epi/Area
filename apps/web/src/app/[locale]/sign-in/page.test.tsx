import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import SignInPage from '@/app/[locale]/sign-in/page';
import {
  API_URL,
  mockRouter,
  renderInLocale,
  requestOf,
  stubApi,
} from '@/test/support';

const router = vi.hoisted(() => ({ current: null as unknown }));

vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  usePathname: () => '/fr/sign-in',
  useRouter: () => router.current,
}));

let fetchMock: ReturnType<typeof stubApi>;
let routerMock: ReturnType<typeof mockRouter>;

beforeEach(() => {
  fetchMock = stubApi();
  routerMock = mockRouter();
  router.current = routerMock;
});

function fillAndSubmit() {
  fireEvent.change(screen.getByLabelText('Email'), {
    target: { value: 'lea@example.com' },
  });
  fireEvent.change(screen.getByLabelText('Mot de passe'), {
    target: { value: 'correct horse' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Se connecter' }));
}

test('signs in through the sign-in route and opens the signed-in page', async () => {
  fetchMock.mockResolvedValue(
    Response.json({ redirect: false, token: 't', user: {} }, { status: 200 }),
  );
  renderInLocale(<SignInPage />);

  fillAndSubmit();

  await vi.waitFor(() =>
    expect(routerMock.replace).toHaveBeenCalledWith('/fr/dashboard'),
  );
  const request = requestOf(fetchMock);
  expect(request.url).toBe(`${API_URL}/api/auth/sign-in/email`);
  expect(request.init?.credentials).toBe('include');
  expect(request.body).toEqual({
    email: 'lea@example.com',
    password: 'correct horse',
  });
});

test('refuses an unconfirmed account with a message', async () => {
  fetchMock.mockResolvedValue(
    Response.json(
      {
        code: 'EMAIL_NOT_VERIFIED',
        message: 'Email not verified',
      },
      { status: 403 },
    ),
  );
  renderInLocale(<SignInPage />);

  fillAndSubmit();

  expect((await screen.findByRole('alert')).textContent).toBe(
    "Ce compte n'est pas encore confirmé. Ouvrez le lien reçu par email, puis reconnectez-vous.",
  );
  expect(routerMock.replace).not.toHaveBeenCalled();
  expect(
    screen
      .getByRole('link', { name: 'Recevoir un nouveau lien' })
      .getAttribute('href'),
  ).toBe('/fr/verify-email');
});

test('does not submit while a required field is empty', () => {
  renderInLocale(<SignInPage />);

  fireEvent.click(screen.getByRole('button', { name: 'Se connecter' }));

  expect(fetchMock).not.toHaveBeenCalled();
});

test('says the email or the password is wrong', async () => {
  fetchMock.mockResolvedValue(
    Response.json(
      {
        code: 'INVALID_EMAIL_OR_PASSWORD',
        message: 'Invalid email or password',
      },
      { status: 401 },
    ),
  );
  renderInLocale(<SignInPage />);

  fillAndSubmit();

  expect((await screen.findByRole('alert')).textContent).toBe(
    'Email ou mot de passe incorrect.',
  );
});

test('asks to wait once the sign-in rate limit is reached', async () => {
  fetchMock.mockResolvedValue(
    Response.json(
      {
        message: 'Too many requests. Please try again later.',
      },
      { status: 429 },
    ),
  );
  renderInLocale(<SignInPage />);

  fillAndSubmit();

  expect((await screen.findByRole('alert')).textContent).toBe(
    'Trop de tentatives. Réessayez dans un instant.',
  );
});

test('links to the sign-up page', () => {
  renderInLocale(<SignInPage />);

  expect(
    screen.getByRole('link', { name: 'Créer un compte' }).getAttribute('href'),
  ).toBe('/fr/sign-up');
});

test('renders the page and its errors in English', async () => {
  fetchMock.mockResolvedValue(
    Response.json(
      {
        code: 'EMAIL_NOT_VERIFIED',
        message: 'Email not verified',
      },
      { status: 403 },
    ),
  );
  renderInLocale(<SignInPage />, 'en');

  fireEvent.change(screen.getByLabelText('Email'), {
    target: { value: 'lea@example.com' },
  });
  fireEvent.change(screen.getByLabelText('Password'), {
    target: { value: 'correct horse' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

  expect((await screen.findByRole('alert')).textContent).toBe(
    'This account is not confirmed yet. Open the link we emailed you, then sign in again.',
  );
});
