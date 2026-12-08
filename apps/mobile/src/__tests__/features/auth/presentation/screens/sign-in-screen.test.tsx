import { fireEvent, render, screen } from '@testing-library/react-native';

import { SignInScreen } from '@/features/auth/presentation/screens/sign-in-screen';

const mockSignIn = jest.fn();
const mockSignUp = jest.fn();
const mockEditServer = jest.fn();
jest.mock('@/core/network/server-provider', () => ({
  useServer: () => ({
    authClient: {
      signIn: { email: mockSignIn },
      signUp: { email: mockSignUp },
    },
    editServer: mockEditServer,
  }),
}));

beforeEach(() => jest.clearAllMocks());

async function fill(label: string, value: string) {
  await fireEvent.changeText(screen.getByLabelText(label), value);
}

test('signs in with the email and the password', async () => {
  mockSignIn.mockResolvedValue({ error: null });
  await render(<SignInScreen />);

  await fill('Email', 'lea@example.test');
  await fill('Mot de passe', 'secret-password');
  await fireEvent.press(screen.getByText('Se connecter'));

  expect(mockSignIn).toHaveBeenCalledWith({
    email: 'lea@example.test',
    password: 'secret-password',
  });
});

test('explains that an unconfirmed account must open its email link', async () => {
  mockSignIn.mockResolvedValue({
    error: { status: 403, code: 'EMAIL_NOT_VERIFIED' },
  });
  await render(<SignInScreen />);

  await fireEvent.press(screen.getByText('Se connecter'));

  expect(await screen.findByText(/pas encore confirmé/)).toBeOnTheScreen();
});

test('creates an account with a name', async () => {
  mockSignUp.mockResolvedValue({ error: null });
  await render(<SignInScreen />);

  await fireEvent.press(screen.getByText('Créer un compte'));
  await fill('Nom', 'Léa');
  await fill('Email', 'lea@example.test');
  await fill('Mot de passe', 'secret-password');
  await fireEvent.press(screen.getByText('Créer le compte'));

  expect(mockSignUp).toHaveBeenCalledWith({
    name: 'Léa',
    email: 'lea@example.test',
    password: 'secret-password',
  });
  expect(await screen.findByText(/Compte créé/)).toBeOnTheScreen();
});

test('reports an unreachable server', async () => {
  mockSignIn.mockRejectedValue(new TypeError('Network request failed'));
  await render(<SignInScreen />);

  await fireEvent.press(screen.getByText('Se connecter'));

  expect(await screen.findByText('Serveur injoignable.')).toBeOnTheScreen();
});

test('opens the server screen to change the address', async () => {
  await render(<SignInScreen />);

  await fireEvent.press(screen.getByText('Changer de serveur'));

  expect(mockEditServer).toHaveBeenCalled();
});

test('asks to wait after too many attempts', async () => {
  mockSignIn.mockResolvedValue({ error: { status: 429 } });
  await render(<SignInScreen />);

  await fireEvent.press(screen.getByText('Se connecter'));

  expect(await screen.findByText(/Trop de tentatives/)).toBeOnTheScreen();
});
