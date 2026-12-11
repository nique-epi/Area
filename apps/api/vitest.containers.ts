import type { InlineConfig } from 'vitest/node';

/** Vitest options of the suites that run against the disposable containers. */
export const containersTest = {
  globals: true,
  globalSetup: ['test/containers/global-setup.ts'],
  setupFiles: ['test/containers/env.setup.ts'],
  env: {
    BETTER_AUTH_SECRET: 'test-only-secret-not-used-anywhere-else-0123456789',
    BETTER_AUTH_URL: 'http://localhost:8080',
    MAIL_FROM: 'AREA <no-reply@area.test>',
  },
} satisfies InlineConfig;
