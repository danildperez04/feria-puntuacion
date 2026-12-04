// Local development: API on Node with an embedded PGlite database in .data/,
// and Vite serving the pages with /api proxied to it.
//   pnpm dev            -> http://localhost:5173
//   pnpm dev --host     -> also reachable from the local network
import { randomBytes } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { serve } from '@hono/node-server';
import { createServer } from 'vite';
import { pgliteDb } from '../server/pglite.ts';
import { migrate } from '../server/migrate.ts';
import { seed } from '../server/seed.ts';
import { createApp } from '../server/app.ts';

const API_PORT = 8787;

let adminPassword = process.env.ADMIN_PASSWORD;
if (!adminPassword) {
  adminPassword = randomBytes(12).toString('base64url');
  console.log(
    `\n  ADMIN_PASSWORD not set: using a temporary one for this run -> ${adminPassword}\n`,
  );
}
const cookieSecret = process.env.COOKIE_SECRET || randomBytes(32).toString('base64url');

mkdirSync('.data', { recursive: true });
const db = await pgliteDb('.data/pglite');
const applied = await migrate(db);
if (applied.length) console.log(`  migrations applied: ${applied.join(', ')}`);
console.log(`  participants loaded: ${await seed(db)}`);

const app = createApp({
  db,
  adminPassword,
  cookieSecret,
  secureCookies: false,
  timeZone: process.env.APP_TIMEZONE || 'UTC',
});
serve({ fetch: app.fetch, port: API_PORT, hostname: '127.0.0.1' });

const vite = await createServer({ server: { host: process.argv.includes('--host') } });
await vite.listen();
vite.printUrls();
console.log('  admin panel: /admin.html\n');
