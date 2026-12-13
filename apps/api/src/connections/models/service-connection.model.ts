export type { ServiceConnection } from '@generated/prisma/client.ts';
export { ServiceConnectionStatus } from '@generated/prisma/client.ts';

/** What AREA holds for a user on a service they plugged in. */
export type ConnectedService = {
  resourceIds: string[];
  account: { accessToken: string | null } | null;
};
