import { afterEach, describe, expect, spyOn, test } from 'bun:test';
import { ApiBaseUrlNotSetError, healthLive, setApiBaseUrl } from './index';

const BASE_URL = 'http://api.test';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

afterEach(() => {
  spyOn(globalThis, 'fetch').mockRestore();
});

describe('apiFetch', () => {
  test('refuses to call before the base URL is set', async () => {
    const fetchSpy = spyOn(globalThis, 'fetch');

    await expect(healthLive()).rejects.toBeInstanceOf(ApiBaseUrlNotSetError);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  test('calls the route on the base URL, without a doubled slash', async () => {
    setApiBaseUrl(`${BASE_URL}/`);
    const fetchSpy = spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse({ status: 'ok' }),
    );

    await healthLive();

    expect(fetchSpy.mock.calls[0]?.[0]).toBe(`${BASE_URL}/health/live`);
    expect(fetchSpy.mock.calls[0]?.[1]?.method).toBe('GET');
  });

  test('returns the parsed body with its status and headers', async () => {
    setApiBaseUrl(BASE_URL);
    spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse({ status: 'ok' }),
    );

    const response = await healthLive();

    expect(response.status).toBe(200);
    expect(response.data).toEqual({ status: 'ok' });
    expect(response.headers.get('content-type')).toBe('application/json');
  });

  test('returns an error status instead of throwing', async () => {
    setApiBaseUrl(BASE_URL);
    spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse({ message: 'Unauthorized' }, 401),
    );

    const response = await healthLive();

    expect(response.status as number).toBe(401);
  });

  test('leaves the data empty on a 204', async () => {
    setApiBaseUrl(BASE_URL);
    spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(null, { status: 204 }),
    );

    const response = await healthLive();

    expect(response.data).toBeUndefined();
  });
});
