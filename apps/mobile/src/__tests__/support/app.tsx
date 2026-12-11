import { fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';

export async function openApp() {
  await renderRouter('src/app');
  jest.useRealTimers();
  await screen.findByText('Où se trouve votre serveur AREA ?');
}

export async function fill(label: string, value: string) {
  await fireEvent.changeText(screen.getByLabelText(label), value);
}

export async function submitServerUrl(address: string) {
  await fill('Adresse du serveur', address);
  await fireEvent.press(screen.getByText('Tester et continuer'));
}
