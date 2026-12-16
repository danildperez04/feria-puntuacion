import { fileURLToPath } from 'node:url';
import type { Hono } from 'hono';
import { pgliteDb, type ClosableDb } from '../server/pglite.ts';
import { migrate } from '../server/migrate.ts';
import { seed } from '../server/seed.ts';
import { createApp } from '../server/app.ts';

/** Sample participants for tests; the real list (db/participants.json) can change any time. */
export const PARTICIPANTS_FIXTURE = fileURLToPath(
  new URL('./fixtures/participants.json', import.meta.url),
);

export const ADMIN_PASSWORD = 'test-admin-password-123';
export const COOKIE_SECRET = 'test-cookie-secret-0123456789abcdef';
export const ORIGIN = 'http://localhost';

export async function setup(): Promise<{ db: ClosableDb; app: Hono }> {
  const db = await pgliteDb();
  await migrate(db);
  await seed(db, PARTICIPANTS_FIXTURE);
  const app = createApp({
    db,
    adminPassword: ADMIN_PASSWORD,
    cookieSecret: COOKIE_SECRET,
    secureCookies: false,
  });
  return { db, app };
}

/** Collects Set-Cookie values into a Cookie header, like a browser would. */
export function cookieJar() {
  const jar = new Map<string, string>();
  return {
    store(res: Response): void {
      for (const line of res.headers.getSetCookie()) {
        const [pair = ''] = line.split(';');
        const i = pair.indexOf('=');
        const name = pair.slice(0, i);
        const value = pair.slice(i + 1);
        if (/max-age=0/i.test(line) || value === '') jar.delete(name);
        else jar.set(name, value);
      }
    },
    header(): string {
      return [...jar].map(([k, v]) => `${k}=${v}`).join('; ');
    },
  };
}

export type Client = ReturnType<typeof client>;

/** Reads a JSON body with the type the test expects. */
export async function json<T>(res: Response): Promise<T> {
  return (await res.json()) as T;
}

export function client(app: Hono) {
  const jar = cookieJar();
  async function call(
    method: 'GET' | 'POST',
    path: string,
    body?: unknown,
    extraHeaders: Record<string, string> = {},
  ): Promise<Response> {
    const headers: Record<string, string> = { cookie: jar.header(), ...extraHeaders };
    if (method !== 'GET') {
      headers.origin ??= ORIGIN;
      headers['content-type'] ??= 'application/json';
    }
    const res = await app.request(path, {
      method,
      headers,
      body: method === 'GET' ? undefined : body === undefined ? '{}' : JSON.stringify(body),
    });
    jar.store(res);
    return res;
  }
  return {
    jar,
    get: (path: string, headers?: Record<string, string>) => call('GET', path, undefined, headers),
    post: (path: string, body?: unknown, headers?: Record<string, string>) =>
      call('POST', path, body, headers),
  };
}

export async function loginAdmin(app: Hono): Promise<Client> {
  const admin = client(app);
  const res = await admin.post('/api/admin/login', { password: ADMIN_PASSWORD });
  if (res.status !== 204) throw new Error(`login failed: ${res.status}`);
  return admin;
}
