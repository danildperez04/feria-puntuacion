// Neon adapter. The app only depends on this small interface (see also pglite.js):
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
