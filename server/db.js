// Database adapters. The app only depends on this small interface:
//   query(text, params) -> Promise<rows[]>
//   exec(text)          -> Promise<void>   (multi-statement SQL, used by migrations)
import { neon, Client } from '@neondatabase/serverless';

/** Neon over HTTP for queries; a WebSocket client for multi-statement migrations. */
export function neonDb(connectionString) {
  if (!connectionString) throw new Error('DATABASE_URL is required');
  const sql = neon(connectionString);
  return {
    query: (text, params = []) => sql.query(text, params),
    async exec(text) {
      const client = new Client(connectionString);
      await client.connect();
      try {
        await client.query(text);
      } finally {
        await client.end();
      }
    },
  };
}

/** Embedded Postgres (PGlite) for tests and local development. */
export async function pgliteDb(dataDir) {
  const { PGlite } = await import('@electric-sql/pglite');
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
