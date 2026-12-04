import { rm } from 'node:fs/promises';
import packageJson from '../package.json' with { type: 'json' };

// Bundles the API (src/main.ts) and the worker (src/worker.ts) into dist/ for
// the Bun runtime. Dependencies stay
// external: the image installs them next to the bundle.
await rm('./dist', { recursive: true, force: true });

const result = await Bun.build({
  entrypoints: ['./src/main.ts', './src/worker.ts'],
  outdir: './dist',
  target: 'bun',
  sourcemap: 'external',
  external: Object.keys(packageJson.dependencies),
});

if (!result.success) {
  for (const log of result.logs) console.error(log);
  process.exit(1);
}

for (const output of result.outputs) {
  console.log(`${output.path} ${(output.size / 1024).toFixed(1)} kB`);
}
