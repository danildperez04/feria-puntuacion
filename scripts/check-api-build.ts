// Compiles the code the way the Vercel Function receives it (one .js per .ts, import
// paths as emitted by tsc) and imports the entry point, so an import that only resolves
// in TypeScript fails here instead of in the deploy (ADR-0011).
//   pnpm check:api-build
import { spawnSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { join } from 'node:path';

// Inside node_modules so the emitted files resolve packages and inherit "type": "module".
const OUT = join('node_modules', '.cache', 'api-build');

rmSync(OUT, { recursive: true, force: true });
const tsc = spawnSync(
  'pnpm',
  ['exec', 'tsc', '-p', 'tsconfig.json', '--noEmit', 'false', '--outDir', OUT, '--rootDir', '.'],
  { stdio: 'inherit' },
);
if (tsc.status !== 0) {
  console.error('API build check: tsc failed to emit.');
  process.exit(1);
}

// Placeholder values that only satisfy createApp's checks: nothing connects to a database
// while importing the module.
const probe = `
const mod = await import('./${OUT}/api/index.js');
if (typeof mod.GET !== 'function' || typeof mod.POST !== 'function') {
  throw new Error('api/index must export GET and POST handlers');
}`;
const run = spawnSync(process.execPath, ['--input-type=module', '-e', probe], {
  stdio: 'inherit',
  env: {
    PATH: process.env.PATH,
    DATABASE_URL: 'postgres://check:check@localhost/check',
    ADMIN_PASSWORD: 'api-build-check-password',
    COOKIE_SECRET: 'api-build-check-cookie-secret-0123456789',
  },
});
if (run.status !== 0) {
  console.error('API build check: the compiled function does not load.');
  process.exit(1);
}
console.log('API build check passed: the compiled function loads and exports GET and POST.');
