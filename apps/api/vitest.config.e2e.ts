import { defineConfig } from 'vitest/config';
import { containersTest } from './vitest.containers.ts';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    ...containersTest,
    include: ['test/**/*.e2e-spec.ts'],
    fileParallelism: false,
    env: {
      ...containersTest.env,
      // The providers' HTTP calls are faked in the specs; these only let
      // Better Auth build the authorization URLs.
      GITHUB_CLIENT_ID: 'e2e-github-client',
      GITHUB_CLIENT_SECRET: 'e2e-github-secret',
      DISCORD_CLIENT_ID: 'e2e-discord-client',
      DISCORD_CLIENT_SECRET: 'e2e-discord-secret',
    },
  },
});
