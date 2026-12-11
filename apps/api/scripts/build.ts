import { rm } from 'node:fs/promises';
import packageJson from '@package.json' with { type: 'json' };

await rm('./dist', { recursive: true, force: true });

const result = await Bun.build({
  entrypoints: ['./src/main.ts', './src/worker.ts', './src/worker-probe.ts'],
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
