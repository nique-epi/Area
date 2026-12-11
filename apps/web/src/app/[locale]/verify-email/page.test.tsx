import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import VerifyEmailPage from '@/app/[locale]/verify-email/page';
import { API_URL, renderInLocale, requestOf, stubApi } from '@/test/support';

const search = vi.hoisted(() => ({ params: new URLSearchParams() }));

vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  usePathname: () => '/fr/verify-email',
  useSearchParams: () => search.params,
}));

let fetchMock: ReturnType<typeof stubApi>;

beforeEach(() => {
  fetchMock = stubApi();
  search.params = new URLSearchParams();
});

test('confirms the account when the API redirects to the callback without an error', () => {
  search.params = new URLSearchParams({ verified: '1' });
  renderInLocale(<VerifyEmailPage />);

  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
    'Compte confirmé',
  );
  expect(screen.getByRole('status').textContent).toBe(
    'Votre adresse email est confirmée. Vous pouvez maintenant vous connecter.',
  );
  expect(
    screen.getByRole('link', { name: 'Se connecter' }).getAttribute('href'),
  ).toBe('/fr/sign-in');
});

test('keeps the confirmation when the language is switched', () => {
  search.params = new URLSearchParams({ verified: '1' });
  renderInLocale(<VerifyEmailPage />);

  expect(
    screen.getByRole('link', { name: 'English' }).getAttribute('href'),
  ).toBe('/en/verify-email?verified=1');
});

test('treats a link used twice as a confirmed account', () => {
  search.params = new URLSearchParams({
    verified: '1',
    error: 'EMAIL_ALREADY_VERIFIED',
  });
  renderInLocale(<VerifyEmailPage />);

  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
    'Compte confirmé',
  );
});

test('does not claim a confirmation when the page is opened directly', () => {
  renderInLocale(<VerifyEmailPage />);

  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
    'Recevoir un lien de confirmation',
  );
  expect(screen.queryByText('Compte confirmé')).toBeNull();
  expect(screen.queryByRole('alert')).toBeNull();
});

test('explains an expired link', () => {
  search.params = new URLSearchParams({
    verified: '1',
    error: 'TOKEN_EXPIRED',
  });
  renderInLocale(<VerifyEmailPage />);

  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
    'Lien invalide',
  );
  expect(screen.getByRole('alert').textContent).toBe(
    'Ce lien de confirmation a expiré.',
  );
});

test('falls back to a generic message for an unknown error code', () => {
  search.params = new URLSearchParams({ error: 'SOMETHING_NEW' });
  renderInLocale(<VerifyEmailPage />);

  expect(screen.getByRole('alert').textContent).toBe(
    'Une erreur est survenue. Réessayez.',
  );
});

test('sends a new link back to the confirmation page', async () => {
  search.params = new URLSearchParams({ error: 'INVALID_TOKEN' });
  fetchMock.mockResolvedValue(Response.json({ status: true }, { status: 200 }));
  renderInLocale(<VerifyEmailPage />);

  fireEvent.change(screen.getByLabelText('Email'), {
    target: { value: 'lea@example.com' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Renvoyer le lien' }));

  expect((await screen.findByRole('status')).textContent).toBe(
    'Si un compte non confirmé existe pour cette adresse, un nouveau lien vient de partir.',
  );
  const request = requestOf(fetchMock);
  expect(request.url).toBe(`${API_URL}/api/auth/send-verification-email`);
  expect(request.init?.credentials).toBe('include');
  expect(request.body).toEqual({
    email: 'lea@example.com',
    callbackURL: `${window.location.origin}/fr/verify-email?verified=1`,
  });
});

test('renders the page in English', () => {
  search.params = new URLSearchParams({ verified: '1' });
  renderInLocale(<VerifyEmailPage />, 'en');

  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
    'Account confirmed',
  );
});
