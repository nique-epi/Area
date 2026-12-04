import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  resolve: { tsconfigPaths: true },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    // next-intl imports `next/navigation` without an extension, which only resolves once inlined.
    server: { deps: { inline: ['next-intl'] } },
  },
});
