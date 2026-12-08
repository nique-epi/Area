import { isServerReachable } from '@/core/network/server';

const fetchMock = jest.fn();

beforeEach(() => {
  fetchMock.mockReset();
  globalThis.fetch = fetchMock;
});

test('calls the liveness route of the address', async () => {
  fetchMock.mockResolvedValue({ ok: true });

  expect(await isServerReachable('http://10.0.2.2:8080')).toBe(true);
  expect(fetchMock).toHaveBeenCalledWith(
    'http://10.0.2.2:8080/health/live',
    expect.anything(),
  );
});

test('treats an error status as unreachable', async () => {
  fetchMock.mockResolvedValue({ ok: false });

  expect(await isServerReachable('http://10.0.2.2:8080')).toBe(false);
});

test('treats a network error or a timeout as unreachable', async () => {
  fetchMock.mockRejectedValue(new Error('Network request failed'));

  expect(await isServerReachable('http://10.0.2.2:8080')).toBe(false);
});
