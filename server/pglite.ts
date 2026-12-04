// Embedded Postgres (PGlite) for tests and local development only.
// Kept apart from db.ts so the Vercel function never bundles it.
import { PGlite } from '@electric-sql/pglite';
import type { Db } from './db.ts';

export interface ClosableDb extends Db {
  close(): Promise<void>;
}

export async function pgliteDb(dataDir?: string): Promise<ClosableDb> {
  const pg = dataDir ? new PGlite(dataDir) : new PGlite();
  await pg.waitReady;
  return {
    async query<T>(text: string, params: unknown[] = []) {
      return (await pg.query<T>(text, params)).rows;
    },
    async exec(text: string) {
      await pg.exec(text);
    },
    close: () => pg.close(),
  };
}
