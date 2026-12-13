import type * as ApiClient from '@/core/network/api-client';

const API_URL = 'http://api.test';

function loadApiClient(): typeof ApiClient {
  let apiClient: typeof ApiClient | undefined;
  jest.isolateModules(() => {
    apiClient = require('@/core/network/api-client');
  });
  if (!apiClient) throw new Error('api-client did not load');
  return apiClient;
}

afterEach(() => {
  delete process.env.EXPO_PUBLIC_API_URL;
  jest.restoreAllMocks();
});

test('calls the API set by EXPO_PUBLIC_API_URL', async () => {
  process.env.EXPO_PUBLIC_API_URL = API_URL;
  const fetchMock = jest.spyOn(globalThis, 'fetch').mockResolvedValue(
    new Response(JSON.stringify({ status: 'ok' }), {
      headers: { 'content-type': 'application/json' },
    }),
  );
  const { healthLive } = loadApiClient();

  const response = await healthLive();

  expect(fetchMock).toHaveBeenCalledWith(
    `${API_URL}/health/live`,
    expect.objectContaining({ method: 'GET' }),
  );
  expect(response.data).toEqual({ status: 'ok' });
});
