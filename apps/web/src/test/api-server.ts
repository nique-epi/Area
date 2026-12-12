import { createServer, type IncomingMessage } from 'node:http';
import type { AddressInfo } from 'node:net';

export type Reply = { status: number; body?: unknown };
export type ApiRequest = { method: string; path: string; body: unknown };
type Routes = Record<string, (body: unknown) => Reply | Promise<Reply>>;

export type ApiServer = {
  url: string;
  requests: ApiRequest[];
  close: () => Promise<void>;
};

async function readJson(request: IncomingMessage): Promise<unknown> {
  let text = '';
  for await (const chunk of request) {
    text += chunk;
  }
  return text ? JSON.parse(text) : null;
}

export async function startApiServer(routes: Routes): Promise<ApiServer> {
  const requests: ApiRequest[] = [];
  const server = createServer(async (request, response) => {
    const method = request.method ?? '';
    const path = request.url ?? '';
    const body = await readJson(request);
    requests.push({ method, path, body });
    const route = routes[`${method} ${path}`];
    const reply = route ? await route(body) : { status: 404 };
    response.writeHead(reply.status, { 'content-type': 'application/json' });
    response.end(JSON.stringify(reply.body ?? null));
  });
  await new Promise<void>((resolve) =>
    server.listen(0, '127.0.0.1', () => resolve()),
  );
  const { port } = server.address() as AddressInfo;
  return {
    url: `http://127.0.0.1:${port}`,
    requests,
    close: () =>
      new Promise<void>((resolve) => {
        server.closeAllConnections();
        server.close(() => resolve());
      }),
  };
}
