// Neon adapter. The app only depends on the Db interface (see also pglite.ts).
import { neon, Client } from '@neondatabase/serverless';

export interface Db {
  /** Runs one parameterised statement and returns its rows. */
  query<T = Record<string, unknown>>(text: string, params?: unknown[]): Promise<T[]>;
  /** Runs multi-statement SQL without parameters (migrations). */
  exec(text: string): Promise<void>;
}

/** Neon over HTTP for queries; a WebSocket client for multi-statement migrations. */
export function neonDb(connectionString: string | undefined): Db {
  if (!connectionString) throw new Error('DATABASE_URL is required');
  const sql = neon(connectionString);
  return {
    async query<T>(text: string, params: unknown[] = []) {
      return (await sql.query(text, params)) as T[];
    },
    async exec(text: string) {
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
