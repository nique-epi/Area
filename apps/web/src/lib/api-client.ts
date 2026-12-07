import { setApiBaseUrl } from '@area/api-client';

// Next.js inlines NEXT_PUBLIC_ variables when it builds the static export:
// the value is the one set at build time.
const apiUrl = process.env.NEXT_PUBLIC_API_URL;
if (apiUrl) setApiBaseUrl(apiUrl);

export * from '@area/api-client';
