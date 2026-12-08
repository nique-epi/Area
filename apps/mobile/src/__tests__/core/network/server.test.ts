import { type ApiServer, startApiServer } from '@/__tests__/support/api-server';
import { isServerReachable } from '@/core/network/server';

let api: ApiServer;

afterEach(() => api.close());

test('calls the liveness route of the address', async () => {
  api = await startApiServer({ 'GET /health/live': () => ({ status: 200 }) });

  expect(await isServerReachable(api.url)).toBe(true);
  expect(api.requests.map((request) => request.path)).toEqual(['/health/live']);
});

test('treats an error status as unreachable', async () => {
  api = await startApiServer({ 'GET /health/live': () => ({ status: 503 }) });

  expect(await isServerReachable(api.url)).toBe(false);
});

test('treats a closed port as unreachable', async () => {
  api = await startApiServer({});
  await api.close();

  expect(await isServerReachable(api.url)).toBe(false);
});
