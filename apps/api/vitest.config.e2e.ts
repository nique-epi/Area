import 'dotenv/config';
import { defineConfig } from 'vitest/config';

const E2E_REDIS_DATABASE = '/15';
const e2eRedisUrl = new URL(process.env.REDIS_URL ?? 'redis://localhost:6379');
e2eRedisUrl.pathname = E2E_REDIS_DATABASE;

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    include: ['test/**/*.e2e-spec.ts'],
    fileParallelism: false,
    env: { REDIS_URL: e2eRedisUrl.toString() },
  },
});
