import { setApiBaseUrl } from '@area/api-client';

// Expo inlines EXPO_PUBLIC_ variables when it bundles the app. The server
// address screen will call setApiBaseUrl again with the user's choice.
const apiUrl = process.env.EXPO_PUBLIC_API_URL;
if (apiUrl) setApiBaseUrl(apiUrl);

export * from '@area/api-client';
