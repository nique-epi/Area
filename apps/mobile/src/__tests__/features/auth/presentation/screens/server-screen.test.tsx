import { fireEvent, render, screen } from '@testing-library/react-native';

import { isServerReachable } from '@/core/network/server';
import { ServerScreen } from '@/features/auth/presentation/screens/server-screen';

jest.mock('@/core/network/server', () => ({ isServerReachable: jest.fn() }));

const mockSetServerUrl = jest.fn();
jest.mock('@/core/network/server-provider', () => ({
  useServer: () => ({ serverUrl: null, setServerUrl: mockSetServerUrl }),
}));
jest.mock('expo-router', () => ({ useRouter: () => ({ replace: jest.fn() }) }));

beforeEach(() => jest.clearAllMocks());

async function submit(address: string) {
  await render(<ServerScreen />);
  await fireEvent.changeText(
    screen.getByLabelText('Adresse du serveur'),
    address,
  );
  await fireEvent.press(screen.getByText('Tester et continuer'));
}

test('saves a reachable address without its trailing slash', async () => {
  jest.mocked(isServerReachable).mockResolvedValue(true);

  await submit(' http://10.0.2.2:8080/ ');

  expect(mockSetServerUrl).toHaveBeenCalledWith('http://10.0.2.2:8080');
});

test('reports an unreachable server and saves nothing', async () => {
  jest.mocked(isServerReachable).mockResolvedValue(false);

  await submit('http://10.0.2.99:8080');

  expect(await screen.findByText(/Serveur injoignable/)).toBeOnTheScreen();
  expect(mockSetServerUrl).not.toHaveBeenCalled();
});
