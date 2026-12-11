import * as SecureStore from 'expo-secure-store';

const SERVER_URL_KEY = 'area.server_url';
const SERVER_CHECK_TIMEOUT_MS = 5000;
const HEALTH_LIVE_PATH = '/health/live';

export async function readServerUrl(): Promise<string | null> {
  return (await SecureStore.getItemAsync(SERVER_URL_KEY)) ?? null;
}

export function saveServerUrl(url: string): Promise<void> {
  return SecureStore.setItemAsync(SERVER_URL_KEY, url);
}

export async function isServerReachable(url: string): Promise<boolean> {
  try {
    const response = await fetch(`${url}${HEALTH_LIVE_PATH}`, {
      signal: AbortSignal.timeout(SERVER_CHECK_TIMEOUT_MS),
    });
    return response.ok;
  } catch {
    return false;
  }
}
