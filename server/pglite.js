// Embedded Postgres (PGlite) for tests and local development only.
// Kept apart from db.js so the Vercel function never bundles it.
import { PGlite } from '@electric-sql/pglite';

/** Same interface as neonDb: query(text, params) -> rows, exec(text). */
export async function pgliteDb(dataDir) {
  const pg = dataDir ? new PGlite(dataDir) : new PGlite();
  await pg.waitReady;
  return {
    query: async (text, params = []) => (await pg.query(text, params)).rows,
    exec: async (text) => {
      await pg.exec(text);
    },
    close: () => pg.close(),
  };
}
