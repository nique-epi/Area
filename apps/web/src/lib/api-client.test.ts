import { afterEach, expect, test, vi } from 'vitest';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetModules();
});

test('calls the API set by NEXT_PUBLIC_API_URL', async () => {
  vi.stubEnv('NEXT_PUBLIC_API_URL', 'http://api.test');
  const fetchMock = vi.fn().mockResolvedValue(
    new Response(JSON.stringify({ status: 'ok' }), {
      headers: { 'content-type': 'application/json' },
    }),
  );
  vi.stubGlobal('fetch', fetchMock);
  const { healthLive } = await import('@/lib/api-client');

  const response = await healthLive();

  expect(fetchMock).toHaveBeenCalledWith(
    'http://api.test/health/live',
    expect.objectContaining({ method: 'GET' }),
  );
  expect(response.data).toEqual({ status: 'ok' });
});
