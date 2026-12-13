import { defineConfig } from 'orval';

export default defineConfig({
  area: {
    input: { target: './openapi.json' },
    output: {
      mode: 'tags-split',
      target: './src/generated/endpoints',
      schemas: './src/generated/models',
      client: 'fetch',
      clean: true,
      formatter: 'biome',
      override: {
        mutator: { path: './src/api-fetch.ts', name: 'apiFetch' },
      },
    },
  },
});
