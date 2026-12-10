import { defineConfig } from 'vitest/config';
import { containersTest } from './vitest.containers.ts';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    ...containersTest,
    include: ['test/**/*.e2e-spec.ts'],
    fileParallelism: false,
  },
});
