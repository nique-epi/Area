const TRAILING_SLASHES = /\/+$/;

export class ApiBaseUrlNotSetError extends Error {
  override name = 'ApiBaseUrlNotSetError';

  constructor() {
    super('Call setApiBaseUrl before calling the API');
  }
}

let baseUrl: string | undefined;

/** Sets the address of the AREA API that every generated call targets. */
export function setApiBaseUrl(url: string): void {
  baseUrl = url.replace(TRAILING_SLASHES, '');
}

async function readBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return undefined;
  const isJson = response.headers
    .get('content-type')
    ?.includes('application/json');
  return isJson ? JSON.parse(text) : text;
}

// Orval's fetch client calls this with the path of the route and the request;
// it expects { data, status, headers } back, and never a thrown error for an
// HTTP status: the caller branches on `status`.
export async function apiFetch<T>(path: string, init: RequestInit): Promise<T> {
  if (baseUrl === undefined) throw new ApiBaseUrlNotSetError();
  const response = await fetch(`${baseUrl}${path}`, init);
  const data = await readBody(response);
  return { data, status: response.status, headers: response.headers } as T;
}
