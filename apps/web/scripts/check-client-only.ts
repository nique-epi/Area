import { Glob } from 'bun';

// The web app is a pure client of the API: no route handler, no server action.
const SERVER_DIRECTIVE = /^\s*["']use server["']/m;
const violations: string[] = [];

for await (const path of new Glob('src/app/**/route.{ts,tsx,js,jsx}').scan()) {
  violations.push(`${path}: route handlers are forbidden`);
}

for await (const path of new Glob('src/**/*.{ts,tsx,js,jsx}').scan()) {
  if (SERVER_DIRECTIVE.test(await Bun.file(path).text())) {
    violations.push(`${path}: "use server" is forbidden`);
  }
}

if (violations.length > 0) {
  console.error(violations.join('\n'));
  process.exit(1);
}
